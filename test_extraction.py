"""Tests direct extraction and HTTP route in one process (optional OCR/office dependencies)."""
import json
import threading
import unittest
import urllib.request
import urllib.error
from pathlib import Path
import server

class Extraction(unittest.TestCase):
    root=Path(__file__).resolve().parent/"contoh_uji"
    def test_docx(self):
        self.assertIn("teknologi",server.extract("DOCX",(self.root/"02_dokumen.docx").read_bytes())["text"])
    @unittest.skipUnless(server.status()["pdf"],"install PyMuPDF")
    def test_pdf(self):
        self.assertIn("teknologi",server.extract("PDF",(self.root/"03_teks.pdf").read_bytes())["text"])
    @unittest.skipUnless(server.status()["pdf"] and set(server.langs())&{"eng","ind"},"install PyMuPDF + OCR language")
    def test_ocr(self):
        result=server.extract("PDF",(self.root/"04_scan.pdf").read_bytes())
        self.assertIn("teknologi",result["text"].lower())
        self.assertIn("OCR",result["reader"])
    @unittest.skipUnless(server.office_path(),"install LibreOffice")
    def test_binary_doc(self):
        data=(self.root/"05_word_lama.doc").read_bytes()
        self.assertTrue(data.startswith(bytes.fromhex("D0CF11E0A1B11AE1")))
        self.assertIn("teknologi",server.extract("DOC",data)["text"])
    def test_reject_bad_file(self):
        with self.assertRaises(ValueError):server.extract("DOC",b"invalid")
        with self.assertRaises(ValueError):server.extract("PDF",b"invalid")
    def test_http(self):
        httpd=server.ThreadingHTTPServer(("127.0.0.1",0),server.Handler)
        t=threading.Thread(target=httpd.serve_forever,daemon=True);t.start()
        base=f"http://127.0.0.1:{httpd.server_port}"
        try:
            with urllib.request.urlopen(base+"/api/status") as response:self.assertTrue(json.load(response)["server"])
            data=(self.root/"02_dokumen.docx").read_bytes()
            request=urllib.request.Request(base+"/api/extract?format=DOCX",data=data,headers={"Content-Type":"application/octet-stream","Origin":base})
            with urllib.request.urlopen(request) as response:self.assertIn("teknologi",json.load(response)["text"])
            invalid=urllib.request.Request(base+"/api/extract?format=DOCX",data=data,headers={"Content-Type":"application/octet-stream","Origin":"https://example.org"})
            with self.assertRaises(urllib.error.HTTPError) as e:urllib.request.urlopen(invalid)
            self.assertEqual(e.exception.code,403)
        finally:httpd.shutdown();httpd.server_close();t.join()
if __name__=="__main__":unittest.main(verbosity=2)
