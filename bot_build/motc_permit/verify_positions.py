#!/usr/bin/env python3
"""
Verify that the field redaction rectangles in generate_motc_permit.py
align correctly with the actual text positions in the template PDF.

Usage:
    python3 verify_positions.py --template path/to/template.pdf

Prints each field's target rect vs the actual text bbox found in the PDF.
"""

import argparse
import pymupdf

FIELD_VALUES = {
    "permit_number": "550326125154",
    "date_of_issue": "18/06/2026",
    "date_of_expiry": "19/06/2026",
    "email": "hr.muscat@gac.com",
    "tel_no": "96824477999",
    "importer_name": "MUTRAH SHIPPING TRADING AGENCY",
    "item_sl_no": "1",
    "chassis_number": "JL6ERG6N48K031315",
    "country_of_origin": "SWEDEN",
    "country_of_destination": "OMAN",
    "country_of_registration": "UNITED ARAB EMIRATES",
    "truck_plate_details": "20038 DXB",
    "number_of_axles": "6",
    "signatory_name": "said",
    "department": "Land transport department",
}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--template", "-t", required=True)
    args = parser.parse_args()

    doc = pymupdf.open(args.template)
    page = doc[0]
    d = page.get_text("dict")

    spans = []
    for block in d["blocks"]:
        if "lines" not in block:
            continue
        for line in block["lines"]:
            for span in line["spans"]:
                spans.append(span)

    print(f"Page size: {page.rect.width:.1f} x {page.rect.height:.1f}")
    print()
    print("All text spans with font info:")
    print("-" * 100)
    for s in spans:
        x0, y0, x1, y1 = [round(v, 1) for v in s["bbox"]]
        flags = s["flags"]
        bold = "B" if flags & 16 else " "
        italic = "I" if flags & 2 else " "
        print(f"  {s['font']:25s} sz={s['size']:5.1f} {bold}{italic} "
              f"({x0:6.1f},{y0:6.1f},{x1:6.1f},{y1:6.1f}) "
              f"|{s['text'][:55]}|")

    print()
    print("Field value positions found in PDF:")
    print("-" * 80)
    for field, value in FIELD_VALUES.items():
        found = False
        for s in spans:
            if value in s["text"]:
                x0, y0, x1, y1 = [round(v, 1) for v in s["bbox"]]
                print(f"  {field:25s} -> ({x0:6.1f},{y0:6.1f},{x1:6.1f},{y1:6.1f}) "
                      f"font={s['font']} sz={s['size']}")
                found = True
        if not found:
            print(f"  {field:25s} -> NOT FOUND")

    print()
    print("Drawing paths (borders):")
    print("-" * 80)
    drawings = page.get_drawings()
    h_lines = []
    v_lines = []
    for d in drawings:
        for item in d["items"]:
            if item[0] == "l":
                p1, p2 = item[1], item[2]
                if abs(p1.y - p2.y) < 1:
                    h_lines.append((round(p1.x,1), round(p1.y,1),
                                   round(p2.x,1), round(p2.y,1)))
                elif abs(p1.x - p2.x) < 1:
                    v_lines.append((round(p1.x,1), round(p1.y,1),
                                   round(p2.x,1), round(p2.y,1)))

    h_lines.sort(key=lambda l: (l[1], l[0]))
    v_lines.sort(key=lambda l: (l[0], l[1]))

    print("  Horizontal lines (table rows):")
    for l in h_lines:
        if l[2] - l[0] > 50:
            print(f"    y={l[1]:6.1f}  x={l[0]:6.1f} to {l[2]:6.1f}")

    print("  Vertical lines (table columns):")
    for l in v_lines:
        if l[3] - l[1] > 10:
            print(f"    x={l[0]:6.1f}  y={l[1]:6.1f} to {l[3]:6.1f}")

    doc.close()

if __name__ == "__main__":
    main()
