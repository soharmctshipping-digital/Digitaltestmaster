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

INSET = 1.5

def _r(x0, y0, x1, y1):
    return (x0 + INSET, y0 + INSET, x1 - INSET, y1 - INSET)

EN_FIELDS = {
    "date_of_expiry":          {"rect": _r(12.0, 134.8, 176.4, 149.8), "pt": (18.0, 143.0), "sz": 8},
    "date_of_issue":           {"rect": _r(176.4, 134.8, 352.0, 149.8), "pt": (182.0, 143.0), "sz": 8},
    "permit_number":           {"rect": _r(352.0, 134.8, 582.7, 149.8), "pt": (357.0, 143.0), "sz": 8},
    "email":                   {"rect": _r(12.0, 164.8, 152.0, 189.3), "pt": (18.0, 174.0), "sz": 8},
    "tel_no":                  {"rect": _r(152.0, 164.8, 262.0, 189.3), "pt": (158.0, 174.0), "sz": 8},
    "fax_no":                  {"rect": _r(262.0, 164.8, 362.0, 189.3), "pt": (268.0, 174.0), "sz": 8},
    "importer_name":           {"rect": _r(362.0, 164.8, 582.7, 189.3), "pt": (368.0, 174.0), "sz": 8},
    "importer_address":        {"rect": _r(12.0, 207.0, 582.7, 226.0), "pt": (18.0, 219.0), "sz": 8},
    "item_sl_no":              {"rect": _r(12.0, 240.0, 297.0, 258.0), "pt": (18.0, 249.0), "sz": 8},
    "chassis_number":          {"rect": _r(297.0, 242.0, 582.7, 258.0), "pt": (302.0, 252.0), "sz": 8},
    "country_of_origin":       {"rect": _r(12.0, 275.0, 297.0, 294.0), "pt": (18.0, 286.0), "sz": 8},
    "country_of_destination":  {"rect": _r(297.0, 275.0, 582.7, 294.0), "pt": (302.0, 286.0), "sz": 8},
    "country_of_registration": {"rect": _r(12.0, 311.0, 297.0, 330.0), "pt": (18.0, 322.0), "sz": 8},
    "truck_plate_details":     {"rect": _r(297.0, 311.0, 582.7, 330.0), "pt": (302.0, 320.0), "sz": 8},
    "number_of_axles":         {"rect": _r(297.0, 383.0, 582.7, 402.0), "pt": (302.0, 392.0), "sz": 8},
    "signatory_name":          {"rect": _r(12.0, 437.0, 297.0, 454.0), "pt": (18.0, 447.0), "sz": 10},
    "department":              {"rect": _r(12.0, 454.0, 297.0, 474.0), "pt": (18.0, 468.0), "sz": 12, "bold": True},
}

AR_FIELDS = {
    "type_of_truck":    {"rect": _r(12.0, 347.0, 297.0, 366.0), "sz": 8},
    "type_of_goods":    {"rect": _r(297.0, 347.0, 582.7, 366.0), "sz": 8},
    "place_of_loading": {"rect": _r(12.0, 383.0, 297.0, 402.0), "sz": 8},
    "signatory_name_ar": {"rect": _r(297.0, 437.0, 582.7, 454.0), "sz": 10},
    "department_ar":    {"rect": _r(297.0, 454.0, 582.7, 474.0), "sz": 12, "bold": True},
}


def has_arabic(text):
    return any("\u0600" <= ch <= "\u06FF" or "\uFE70" <= ch <= "\uFEFF" for ch in text)


def generate_permit(data, template_path, output_path):
    doc = pymupdf.open(template_path)
    page = doc[0]

    all_fields = {}
    all_fields.update({k: ("en", v) for k, v in EN_FIELDS.items()})
    all_fields.update({k: ("ar", v) for k, v in AR_FIELDS.items()})

    for key, (_, f) in all_fields.items():
        if key in data and data[key]:
            page.add_redact_annot(pymupdf.Rect(f["rect"]), fill=(1, 1, 1))

    page.apply_redactions(
        images=pymupdf.PDF_REDACT_IMAGE_NONE,
        graphics=pymupdf.PDF_REDACT_LINE_ART_NONE,
    )

    for key, (ftype, f) in all_fields.items():
        val = data.get(key, "")
        if not val:
            continue
        val = str(val)

        is_ar = has_arabic(val) or ftype == "ar"

        if is_ar:
            if has_arabic(val):
                reshaped = arabic_reshaper.reshape(val)
                display = get_display(reshaped)
            else:
                display = val
            r = pymupdf.Rect(f["rect"])
            text_rect = pymupdf.Rect(r.x0 + 2, r.y0 + 1, r.x1 - 2, r.y1 - 1)
            fp = FONT_BOLD_PATH if f.get("bold") else FONT_PATH
            align = pymupdf.TEXT_ALIGN_RIGHT if has_arabic(val) else pymupdf.TEXT_ALIGN_LEFT
            page.insert_textbox(text_rect, display, fontsize=f["sz"],
                                fontfile=fp, fontname="F-AR", color=(0, 0, 0),
                                align=align)
        else:
            fn = "hebo" if f.get("bold") else "helv"
            page.insert_text(pymupdf.Point(f["pt"][0], f["pt"][1]), val,
                             fontsize=f["sz"], fontname=fn, color=(0, 0, 0))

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
