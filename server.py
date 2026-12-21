"""DocFind local-only extraction server. No upload is retained by the server."""
import argparse
import io
import json
import os
import shutil
import subprocess
import tempfile
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = Path(__file__).resolve().parent / "docfind-html"
MAX_BYTES = 30 * 1024 * 1024
MAX_TEXT = 2_000_000
MAX_PAGES = 200
MAX_OCR_PAGES = 40

def executable(name, candidates=()):
    found = shutil.which(name)
    if found:
        return found
    for path in candidates:
        if Path(path).is_file():
            return str(path)
    return None

def office_path():
    return executable("soffice", [
        Path(os.environ.get("ProgramFiles", "C:/Program Files")) / "LibreOffice/program/soffice.exe",
        Path("/Applications/LibreOffice.app/Contents/MacOS/soffice"),
    ])

def ocr_path():
    return executable("tesseract", [Path(os.environ.get("ProgramFiles", "C:/Program Files")) / "Tesseract-OCR/tesseract.exe"])

def langs():
    exe = ocr_path()
    if not exe:
        return []
    try:
        p = subprocess.run([exe, "--list-langs"], capture_output=True, text=True, timeout=10, check=True)
        return p.stdout.splitlines()[1:]
    except Exception:
        return []

def status():
    # pypdf is deliberately not used: PDF renderer is required for OCR.
    try:
        import fitz
        pdf = bool(fitz)
    except ImportError:
        pdf = False
    return {"server": True, "pdf":pdf, "docx":True, "doc":bool(office_path()), "ocr":bool(ocr_path()), "ocrLanguages":langs(), "maxMB":30, "maxPages":MAX_PAGES, "maxOCRPages":MAX_OCR_PAGES}

def docx_text(data):
    ns = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        files = [i for i in z.infolist() if i.filename == "word/document.xml"]
        if len(files) != 1 or files[0].file_size > 25 * 1024 * 1024:
            raise ValueError("DOCX tidak valid atau XML terlalu besar.")
        tree = ET.fromstring(z.read(files[0]))
        return "\n".join("".join(n.text or "" for n in p.iter(ns + "t")) for p in tree.iter(ns + "p"))

def doc_text(data):
    if not (data.startswith(bytes.fromhex("D0CF11E0A1B11AE1")) or data.lstrip().startswith(b"{\\rtf")):
        raise ValueError("File bukan DOC biner/RTF yang valid.")
    exe=office_path()
    if not exe:
        raise ValueError("Install LibreOffice agar DOC lama dapat dibaca; lihat README.")
    with tempfile.TemporaryDirectory(prefix="docfind-") as td:
        base=Path(td)
        source=base / "input.doc"
        source.write_bytes(data)
        profile=(base / "profile").as_uri()
        cmd=[exe, f"-env:UserInstallation={profile}", "--headless", "--convert-to", "docx", "--outdir", td, str(source)]
        p=subprocess.run(cmd,capture_output=True,timeout=90)
        out=base / "input.docx"
        if p.returncode or not out.exists():
            raise ValueError("LibreOffice tidak dapat mengonversi DOC ini (rusak/terkunci).")
        if out.stat().st_size>MAX_BYTES:
            raise ValueError("Dokumen hasil konversi terlalu besar.")
        return docx_text(out.read_bytes())

def pdf_text(data):
    if not data.startswith(b"%PDF"):
        raise ValueError("Header PDF tidak valid.")
    try:
        import fitz
    except ImportError:
        raise ValueError("Pasang PyMuPDF: python -m pip install -r requirements.txt")
    warnings=[]
    ocr_count=0
    ocr_attempts=0
    ocr_lang=None
    texts=[]
    with fitz.open(stream=data,filetype="pdf") as pdf:
        if pdf.needs_pass:
            raise ValueError("PDF terkunci password.")
        if len(pdf)>MAX_PAGES:
            raise ValueError(f"PDF melebihi {MAX_PAGES} halaman.")
        for n,page in enumerate(pdf,1):
            text=page.get_text("text")
            # OCR halaman yang nyaris tidak memiliki lapisan teks.
            if len("".join(text.split()))<20:
                if ocr_attempts>=MAX_OCR_PAGES:
                    raise ValueError(f"Batas OCR {MAX_OCR_PAGES} halaman tercapai; pisahkan dokumen.")
                exe=ocr_path()
                if exe:
                    if ocr_lang is None:
                        available=langs()
                        ocr_lang="ind+eng" if "ind" in available and "eng" in available else "ind" if "ind" in available else "eng" if "eng" in available else ""
                        if ocr_lang=="eng":
                            warnings.append("Model OCR Indonesia belum dipasang; menggunakan eng. Akurasi dapat berkurang.")
                    if ocr_lang:
                        ocr_attempts+=1
                        # Bound raster size for huge pages.
                        scale=min(2.8,3200/max(page.rect.width,page.rect.height,1))
                        png=page.get_pixmap(matrix=fitz.Matrix(scale,scale),alpha=False).tobytes("png")
                        p=subprocess.run([exe,"stdin","stdout","-l",ocr_lang,"--psm","3"],input=png,capture_output=True,timeout=45)
                        if p.returncode==0 and p.stdout.strip():
                            text=p.stdout.decode("utf-8","replace")
                            ocr_count+=1
                        else:
                            warnings.append(f"OCR halaman {n} tidak menghasilkan teks.")
                    else:
                        warnings.append(f"Halaman {n}: model OCR ind/eng belum tersedia.")
                else:
                    warnings.append(f"Halaman {n}: Tesseract belum terpasang; OCR tidak dilakukan.")
            texts.append(text)
            if sum(map(len,texts))>MAX_TEXT:
                raise ValueError("Teks hasil ekstraksi terlalu besar.")
    return "\n".join(texts),ocr_count,warnings

def extract(fmt,data):
    warnings=[]
    if fmt=="DOCX":
        text=docx_text(data); reader="ZIP + XML WordprocessingML"
    elif fmt=="DOC":
        text=doc_text(data); reader="LibreOffice → DOCX → XML"
    elif fmt=="PDF":
        text,ocr_count,warnings=pdf_text(data)
        reader="PyMuPDF" + (f" + Tesseract OCR ({ocr_count} halaman)" if ocr_count else "")
    else:
        raise ValueError("Format tidak didukung oleh server.")
    if not text.strip():
        raise ValueError("Tidak ditemukan teks. " + " ".join(warnings))
    if len(text)>MAX_TEXT:
        raise ValueError("Teks hasil ekstraksi terlalu besar.")
    return {"text":text,"reader":reader,"warnings":warnings}

class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT),**kwargs)
    def end_headers(self):
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Referrer-Policy","no-referrer")
        super().end_headers()
    def json_response(self,code,result):
        data=json.dumps(result,ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type","application/json; charset=utf-8")
        self.send_header("Cache-Control","no-store")
        self.send_header("Content-Length",str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def do_GET(self):
        if urlparse(self.path).path=="/api/status":
            self.json_response(200,status())
        else:
            super().do_GET()
    def do_POST(self):
        origin=self.headers.get("Origin")
        host=self.headers.get("Host","")
        allowed={f"http://127.0.0.1:{self.server.server_port}",f"http://localhost:{self.server.server_port}"}
        if f"http://{host}" not in allowed or (origin and origin not in allowed):
            return self.json_response(403,{"error":"Hanya origin server lokal diizinkan."})
        if urlparse(self.path).path!="/api/extract":
            return self.json_response(404,{"error":"Endpoint tidak ditemukan."})
        if self.headers.get("Content-Type","").split(";")[0]!="application/octet-stream":
            return self.json_response(415,{"error":"Gunakan file biner."})
        try:
            size=int(self.headers.get("Content-Length","0"))
            if not 0<size<=MAX_BYTES:
                return self.json_response(413,{"error":"File kosong atau melebihi 30 MB."})
            self.connection.settimeout(30)
            data=self.rfile.read(size)
            if len(data)!=size:
                raise ValueError("Isi file tidak lengkap.")
            fmt=parse_qs(urlparse(self.path).query).get("format",[""])[0].upper()
            self.json_response(200,extract(fmt,data))
        except (ValueError,zipfile.BadZipFile,ET.ParseError,subprocess.TimeoutExpired,KeyError,RuntimeError) as e:
            self.json_response(422,{"error":str(e)})
        except Exception:
            self.json_response(422,{"error":"Gagal mengekstrak dokumen. Periksa format, ukuran, dan alat lokal."})

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--port",type=int,default=8000)
    args=parser.parse_args()
    server=ThreadingHTTPServer(("127.0.0.1",args.port),Handler)
    print(f"DocFind v2: http://127.0.0.1:{args.port}",flush=True)
    print("Alat ekstraksi:",status(),flush=True)
    print("Ctrl+C untuk menghentikan server.",flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()
if __name__=="__main__": main()
