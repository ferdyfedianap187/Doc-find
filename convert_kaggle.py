import csv
import json
import os
import re
from docx import Document
from fpdf import FPDF

# Konfigurasi
CSV_FILE = "final_merge_dataset.csv"
OUTPUT_DIR = "dataset_450_dokumen"
JS_OUTPUT_FILE = "corpusData.js"  # Pindahkan nanti ke docfind-html/js/data/

TARGET_PER_FORMAT = 150
TOTAL_TARGET = TARGET_PER_FORMAT * 3  # 450 dokumen

# Pastikan folder output tersedia
os.makedirs(os.path.join(OUTPUT_DIR, "txt"), exist_ok=True)
os.makedirs(os.path.join(OUTPUT_DIR, "docx"), exist_ok=True)
os.makedirs(os.path.join(OUTPUT_DIR, "pdf"), exist_ok=True)

def bersihkan_nama_file(teks):
    teks = re.sub(r'[^a-zA-Z0-9\s]', '', teks).strip().lower()
    kata = teks.split()[:5]
    return "_".join(kata) if kata else "dokumen"

def bersihkan_teks_pdf(teks):
    # FPDF standar memakai encoding latin-1, bersihkan karakter non-latin
    return teks.encode('latin-1', 'replace').decode('latin-1')

corpus_js = []
count = 0

with open(CSV_FILE, mode="r", encoding="utf-8", errors="replace") as f:
    reader = csv.DictReader(f)
    for row in reader:
        if count >= TOTAL_TARGET:
            break

        judul = (row.get("Judul") or "").strip()
        content = (row.get("Content") or "").strip()

        # Lewati baris kosong atau artikel yang terlalu pendek
        if not judul or len(content) < 50:
            continue

        count += 1
        teks_lengkap = f"{judul}\n\n{content}"
        slug = bersihkan_nama_file(judul)

        # Pembagian format: 1-150 TXT, 151-300 DOCX, 301-450 PDF
        if count <= TARGET_PER_FORMAT:
            ext = "TXT"
            filename = f"{count:03d}_{slug}.txt"
            filepath = os.path.join(OUTPUT_DIR, "txt", filename)
            with open(filepath, "w", encoding="utf-8") as out:
                out.write(teks_lengkap)

        elif count <= TARGET_PER_FORMAT * 2:
            ext = "DOCX"
            filename = f"{count:03d}_{slug}.docx"
            filepath = os.path.join(OUTPUT_DIR, "docx", filename)
            doc = Document()
            doc.add_heading(judul, level=1)
            doc.add_paragraph(content)
            doc.save(filepath)

        else:
            ext = "PDF"
            filename = f"{count:03d}_{slug}.pdf"
            filepath = os.path.join(OUTPUT_DIR, "pdf", filename)
            pdf = FPDF()
            pdf.add_page()
            pdf.set_font("Arial", style="B", size=13)
            pdf.multi_cell(0, 8, bersihkan_teks_pdf(judul))
            pdf.ln(4)
            pdf.set_font("Arial", size=11)
            pdf.multi_cell(0, 6, bersihkan_teks_pdf(content))
            pdf.output(filepath)

        size_bytes = os.path.getsize(filepath)
        corpus_js.append({
            "id": f"corpus-{count:03d}",
            "name": filename,
            "format": ext,
            "sizeBytes": size_bytes,
            "text": teks_lengkap
        })

# Tulis corpusData.js
with open(JS_OUTPUT_FILE, "w", encoding="utf-8") as js_file:
    js_file.write("// Otomatis dihasilkan dari final_merge_dataset.csv (450 dokumen)\n")
    js_file.write("window.DocFindCorpus = ")
    json.dump(corpus_js, js_file, ensure_ascii=False, indent=2)
    js_file.write(";\n")

print(f"Selesai! Berhasil membuat {count} dokumen (150 TXT, 150 DOCX, 150 PDF)")
print(f"Folder file fisik : ./{OUTPUT_DIR}/")
print(f"File auto-load web : ./{JS_OUTPUT_FILE}")