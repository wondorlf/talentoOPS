#!/usr/bin/env python3
"""
Convierte el HTML de respuestas del reto a un documento Word (.docx) editable.

Uso:
    python tools/html_to_docx.py pdf/respuestas.html word/Respuestas_Reto_IA_TalentoOPS.docx

Requiere: python-docx y beautifulsoup4.
"""
import sys
from bs4 import BeautifulSoup, NavigableString
from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

AZUL = RGBColor(0x0D, 0x3B, 0x66)
AZUL2 = RGBColor(0x1B, 0x6C, 0xA8)
VERDE = RGBColor(0x1B, 0x99, 0x8B)
GRIS = "EEF3F8"
GRIS_HEAD = "0D3B66"


def shade(element, fill):
    """Aplica sombreado a un pPr o tcPr ya creado."""
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), fill)
    element.append(shd)


def shade_paragraph(par, fill):
    shade(par._p.get_or_add_pPr(), fill)


def shade_cell(cell, fill):
    shade(cell._tc.get_or_add_tcPr(), fill)


def add_runs(par, node, base_bold=False, base_italic=False, color=None):
    """Agrega al párrafo los runs del nodo respetando negrita, cursiva y código."""
    for child in node.children:
        if isinstance(child, NavigableString):
            text = str(child)
            if text.strip() == "" and "\n" in text:
                continue
            run = par.add_run(text)
            run.bold = base_bold
            run.italic = base_italic
            if color:
                run.font.color.rgb = color
        elif child.name == "br":
            par.add_run().add_break()
        elif child.name in ("b", "strong"):
            add_runs(par, child, True, base_italic, color)
        elif child.name in ("i", "em"):
            add_runs(par, child, base_bold, True, color)
        elif child.name == "code":
            run = par.add_run(child.get_text())
            run.font.name = "Consolas"
            run.font.size = Pt(9)
        elif child.name == "small":
            run = par.add_run(child.get_text())
            run.font.size = Pt(8.5)
            run.font.color.rgb = RGBColor(0x5A, 0x6B, 0x7C)
        else:  # span, a, u, etc.
            add_runs(par, child, base_bold, base_italic, color)


def add_bullets(items, ordered=False):
    style = "List Number" if ordered else "List Bullet"
    for li in items:
        par = doc.add_paragraph(style=style)
        add_runs(par, li)


def add_table(tbl):
    rows = tbl.find_all("tr")
    if not rows:
        return
    cols = max(len(r.find_all(["td", "th"])) for r in rows)
    table = doc.add_table(rows=0, cols=cols)
    table.style = "Table Grid"
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    for r in rows:
        cells = r.find_all(["td", "th"])
        row = table.add_row()
        is_header = bool(r.find("th"))
        for i, cell_src in enumerate(cells):
            if i >= cols:
                break
            cell = row.cells[i]
            cell.text = ""
            par = cell.paragraphs[0]
            par.paragraph_format.space_after = Pt(2)
            add_runs(par, cell_src, base_bold=is_header, color=RGBColor(0xFF, 0xFF, 0xFF) if is_header else None)
            if is_header:
                shade_cell(cell, GRIS_HEAD)
            for run in par.runs:
                run.font.size = Pt(9 if not is_header else 9.5)
    doc.add_paragraph()


def add_pre(pre):
    par = doc.add_paragraph()
    pf = par.paragraph_format
    pf.space_before = Pt(4)
    pf.space_after = Pt(8)
    pf.line_spacing = 1.0
    lines = pre.get_text().strip("\n").split("\n")
    for i, line in enumerate(lines):
        if i > 0:
            par.add_run().add_break()
        run = par.add_run(line)
        run.font.name = "Consolas"
        run.font.size = Pt(7)
    shade_paragraph(par, "0D2233")
    for run in par.runs:
        run.font.color.rgb = RGBColor(0xDB, 0xE9, 0xF5)


def add_box(box):
    par = doc.add_paragraph()
    par.paragraph_format.space_before = Pt(4)
    par.paragraph_format.space_after = Pt(8)
    add_runs(par, box)
    shade_paragraph(par, "EAF7F4")


def render(container):
    for el in container.find_all(recursive=False):
        name = el.name
        classes = el.get("class") or []
        if name == "h1":
            par = doc.add_paragraph(style="Title")
            add_runs(par, el, color=AZUL)
        elif name == "h2":
            par = doc.add_paragraph()
            par.paragraph_format.space_before = Pt(12)
            add_runs(par, el, base_bold=True, color=AZUL)
            for run in par.runs:
                run.font.size = Pt(14)
            shade_paragraph(par, GRIS)
        elif name == "h3":
            par = doc.add_paragraph()
            add_runs(par, el, base_bold=True, color=AZUL2)
            for run in par.runs:
                run.font.size = Pt(11.5)
        elif name == "p":
            par = doc.add_paragraph()
            add_runs(par, el)
        elif name in ("ul", "ol"):
            add_bullets(el.find_all("li", recursive=False), ordered=(name == "ol"))
        elif name == "table":
            add_table(el)
        elif name == "pre":
            add_pre(el)
        elif name == "div" and "box" in classes:
            add_box(el)
        elif name == "div":
            par = doc.add_paragraph()
            add_runs(par, el)
        elif name == "footer":
            par = doc.add_paragraph()
            add_runs(par, el)
            for run in par.runs:
                run.font.size = Pt(8.5)
        elif name in ("section",):
            render(el)


def main():
    src, out = sys.argv[1], sys.argv[2]
    html = open(src, encoding="utf-8").read()
    soup = BeautifulSoup(html, "html.parser")

    global doc
    doc = Document()
    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(11)
    for section in doc.sections:
        section.top_margin = Inches(0.8)
        section.bottom_margin = Inches(0.8)
        section.left_margin = Inches(0.9)
        section.right_margin = Inches(0.9)

    body = soup.body
    cover = body.find("section", class_="cover")
    if cover:
        render(cover)
    page = body.find("div", class_="page")
    if page:
        render(page)

    doc.save(out)
    print("DOCX generado:", out)


if __name__ == "__main__":
    main()
