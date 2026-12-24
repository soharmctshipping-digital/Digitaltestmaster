#!/usr/bin/env python3
"""
Generate a transport permit PDF by using an original document as a template
and replacing only the variable data fields at their exact positions.

Usage:
    python3 generate_motc_permit.py --template template.pdf --file input.json
    python3 generate_motc_permit.py --template template.pdf --json '{"permit_number": "..."}'
    python3 generate_motc_permit.py --template template.pdf --file input.json -o output.pdf

Fields not present in the JSON are left unchanged from the template.
"""

import argparse
import json
import os
import sys

import pymupdf
import arabic_reshaper
from bidi.algorithm import get_display

FONT_PATH = "/usr/share/fonts/truetype/freefont/FreeSerif.ttf"
FONT_BOLD_PATH = "/usr/share/fonts/truetype/freefont/FreeSerifBold.ttf"

EN_FIELDS = {
    "date_of_expiry":          {"rect": (12.5, 134.0, 176.4, 149.8), "pt": (18.0, 143.4), "sz": 8},
    "date_of_issue":           {"rect": (176.9, 134.0, 351.5, 149.8), "pt": (182.0, 143.4), "sz": 8},
    "permit_number":           {"rect": (352.0, 134.0, 582.7, 149.8), "pt": (357.0, 143.4), "sz": 8},
    "email":                   {"rect": (12.5, 164.8, 151.5, 189.3), "pt": (18.0, 175.8), "sz": 8},
    "tel_no":                  {"rect": (152.0, 164.8, 261.5, 189.3), "pt": (158.0, 175.8), "sz": 8},
    "fax_no":                  {"rect": (262.0, 164.8, 361.5, 189.3), "pt": (268.0, 175.8), "sz": 8},
    "importer_name":           {"rect": (362.0, 164.8, 582.7, 189.3), "pt": (368.0, 175.8), "sz": 8},
    "importer_address":        {"rect": (12.5, 208.1, 582.7, 225.3), "pt": (18.0, 218.0), "sz": 8},
    "item_sl_no":              {"rect": (12.5, 241.3, 296.5, 256.3), "pt": (18.0, 251.0), "sz": 8},
    "chassis_number":          {"rect": (297.0, 243.2, 582.7, 256.3), "pt": (302.0, 253.8), "sz": 8},
    "country_of_origin":       {"rect": (12.5, 277.0, 297.0, 292.8), "pt": (18.0, 287.8), "sz": 8},
    "country_of_destination":  {"rect": (297.5, 277.0, 582.7, 292.8), "pt": (302.0, 287.8), "sz": 8},
    "country_of_registration": {"rect": (12.5, 313.0, 296.5, 328.8), "pt": (18.0, 323.8), "sz": 8},
    "truck_plate_details":     {"rect": (297.5, 311.1, 582.7, 328.3), "pt": (302.0, 321.8), "sz": 8},
    "number_of_axles":         {"rect": (297.0, 383.1, 582.7, 400.3), "pt": (302.0, 393.8), "sz": 8},
    "signatory_name":          {"rect": (12.5, 437.3, 297.0, 454.3), "pt": (18.0, 448.0), "sz": 10},
    "department":              {"rect": (12.5, 454.3, 297.0, 471.3), "pt": (18.0, 465.0), "sz": 10, "bold": True},
}

AR_FIELDS = {
    "type_of_truck":    {"rect": (12.5, 347.1, 296.5, 364.3), "sz": 8},
    "type_of_goods":    {"rect": (297.0, 349.0, 582.7, 364.3), "sz": 8},
    "place_of_loading": {"rect": (12.5, 383.1, 296.5, 400.3), "sz": 8},
    "signatory_name_ar": {"rect": (297.0, 437.3, 582.7, 454.3), "sz": 10},
    "department_ar":    {"rect": (297.0, 454.3, 582.7, 471.3), "sz": 10, "bold": True},
}


def has_arabic(text):
    return any("\u0600" <= ch <= "\u06FF" or "\uFE70" <= ch <= "\uFEFF" for ch in text)


def generate_permit(data, template_path, output_path):
    doc = pymupdf.open(template_path)
    page = doc[0]

    for key, f in EN_FIELDS.items():
        if key in data:
            page.add_redact_annot(pymupdf.Rect(f["rect"]), fill=(1, 1, 1))

    for key, f in AR_FIELDS.items():
        if key in data:
            page.add_redact_annot(pymupdf.Rect(f["rect"]), fill=(1, 1, 1))

    page.apply_redactions()

    for key, f in EN_FIELDS.items():
        val = data.get(key, "")
        if not val:
            continue
        val = str(val)
        if has_arabic(val):
            reshaped = arabic_reshaper.reshape(val)
            display = get_display(reshaped)
            r = pymupdf.Rect(f["rect"])
            text_rect = pymupdf.Rect(r.x0 + 3, r.y0 + 2, r.x1 - 3, r.y1 - 2)
            fp = FONT_BOLD_PATH if f.get("bold") else FONT_PATH
            page.insert_textbox(text_rect, display, fontsize=f["sz"],
                                fontfile=fp, fontname="F-AR", color=(0, 0, 0),
                                align=pymupdf.TEXT_ALIGN_RIGHT)
        else:
            fn = "hebo" if f.get("bold") else "helv"
            page.insert_text(pymupdf.Point(f["pt"][0], f["pt"][1]), val,
                             fontsize=f["sz"], fontname=fn, color=(0, 0, 0))

    for key, f in AR_FIELDS.items():
        val = data.get(key, "")
        if not val:
            continue
        val = str(val)
        if has_arabic(val):
            reshaped = arabic_reshaper.reshape(val)
            display = get_display(reshaped)
        else:
            display = val
        r = pymupdf.Rect(f["rect"])
        text_rect = pymupdf.Rect(r.x0 + 3, r.y0 + 2, r.x1 - 3, r.y1 - 2)
        fp = FONT_BOLD_PATH if f.get("bold") else FONT_PATH
        align = pymupdf.TEXT_ALIGN_RIGHT if has_arabic(val) else pymupdf.TEXT_ALIGN_LEFT
        page.insert_textbox(text_rect, display, fontsize=f["sz"],
                            fontfile=fp, fontname="F-AR", color=(0, 0, 0),
                            align=align)

    doc.save(output_path)
    doc.close()
    return output_path


def main():
    parser = argparse.ArgumentParser(description="Generate permit PDF from template")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--json", help="JSON string with field data")
    group.add_argument("--file", help="Path to JSON file with field data")
    parser.add_argument("--template", "-t", required=True, help="Path to template PDF")
    parser.add_argument("--output", "-o", default="motc_permit.pdf", help="Output PDF path")
    args = parser.parse_args()

    if args.json:
        data = json.loads(args.json)
    else:
        with open(args.file, "r") as f:
            data = json.load(f)

    output = generate_permit(data, args.template, args.output)
    print(f"Generated: {output}")


if __name__ == "__main__":
    main()
