#!/usr/bin/env python3
"""
Generate an Oman Ministry of Transport, Communications & Information Technology
permit PDF for transporting exceptional/heavy loads.

Usage:
    python3 generate_motc_permit.py --json '{"permit_number": "550326125154", ...}'
    python3 generate_motc_permit.py --file input.json
    python3 generate_motc_permit.py --file input.json --output /path/to/output.pdf

The JSON input accepts these fields (all optional, defaults to blanks):

    permit_number         Permit/License number
    date_of_issue         e.g. "18/06/2026"
    date_of_expiry        e.g. "19/06/2026"
    importer_name         e.g. "MUTRAH SHIPPING TRADING AGENCY LLC"
    importer_address      Importer address
    email                 Contact email
    tel_no                Telephone number
    fax_no                Fax number
    item_sl_no            Item serial number (default "1")
    chassis_number        Chassis number
    country_of_origin     e.g. "SWEDEN"
    country_of_destination e.g. "OMAN"
    country_of_registration e.g. "UNITED ARAB EMIRATES"
    truck_plate_details   e.g. "20038 DXB"
    type_of_truck         e.g. "قاطرة و مقطورة"
    type_of_goods         Type of goods to be transported
    place_of_loading      Place of loading of goods
    number_of_axles       e.g. "6"
    signatory_name        e.g. "said"
    signatory_name_ar     e.g. "سعيد"
    department            e.g. "Land transport department"
    department_ar         e.g. "دائرة تسجيل السفن وشؤون البحارة"
    application_ref       e.g. "PP55031706261961722"
    page_current          e.g. "1"
    page_total            e.g. "1"
"""

import argparse
import json
import os
import sys

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm, cm
from reportlab.lib.colors import black, white, HexColor
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.enums import TA_LEFT, TA_RIGHT, TA_CENTER
import arabic_reshaper
from bidi.algorithm import get_display

FONT_DIR = "/usr/share/fonts/truetype/freefont"
pdfmetrics.registerFont(TTFont("FreeSerif", os.path.join(FONT_DIR, "FreeSerif.ttf")))
pdfmetrics.registerFont(TTFont("FreeSerif-Bold", os.path.join(FONT_DIR, "FreeSerifBold.ttf")))

GREY_BG = HexColor("#F5F5F5")
BORDER_COLOR = HexColor("#CCCCCC")
HEADER_BG = HexColor("#E8E8E8")

PAGE_W, PAGE_H = A4
LEFT_MARGIN = 20 * mm
RIGHT_MARGIN = 20 * mm
CONTENT_W = PAGE_W - LEFT_MARGIN - RIGHT_MARGIN


def ar(text):
    if not text:
        return ""
    reshaped = arabic_reshaper.reshape(text)
    return get_display(reshaped)


def has_arabic(text):
    if not text:
        return False
    return any("\u0600" <= ch <= "\u06FF" or "\uFE70" <= ch <= "\uFEFF" for ch in text)


def draw_cell(c, x, y, w, h, text_en="", text_ar="", font_size=8,
              bold=False, bg=None, align="left", border=True, padding=3):
    if bg:
        c.setFillColor(bg)
        c.rect(x, y, w, h, fill=1, stroke=0)
    if border:
        c.setStrokeColor(BORDER_COLOR)
        c.setLineWidth(0.5)
        c.rect(x, y, w, h, fill=0, stroke=1)
    c.setFillColor(black)
    font_name = "FreeSerif-Bold" if bold else "FreeSerif"
    c.setFont(font_name, font_size)
    text_y = y + h / 2 - font_size / 3
    if text_en and text_ar:
        c.setFont(font_name, font_size)
        c.drawString(x + padding, text_y, text_en)
        c.drawRightString(x + w - padding, text_y, ar(text_ar))
    elif text_en:
        display = ar(text_en) if has_arabic(text_en) else text_en
        if align == "left":
            if has_arabic(text_en):
                c.drawRightString(x + w - padding, text_y, display)
            else:
                c.drawString(x + padding, text_y, display)
        elif align == "right":
            c.drawRightString(x + w - padding, text_y, display)
        elif align == "center":
            c.drawCentredString(x + w / 2, text_y, display)
    elif text_ar:
        c.drawRightString(x + w - padding, text_y, ar(text_ar))


def draw_bilingual_label_value(c, x, y, w, h, label_en, label_ar, value,
                               font_size=8, label_bold=True):
    label_h = h * 0.45
    value_h = h * 0.55
    draw_cell(c, x, y + value_h, w, label_h,
              text_en=label_en, text_ar=label_ar,
              font_size=font_size - 1, bold=label_bold, bg=HEADER_BG)
    draw_cell(c, x, y, w, value_h, text_en=value, font_size=font_size)


def generate_permit(data, output_path):
    d = data
    c = canvas.Canvas(output_path, pagesize=A4)
    c.setTitle("MOTC Permit - " + d.get("permit_number", ""))

    y = PAGE_H - 25 * mm

    # --- Header: Sultanate of Oman + Ministry ---
    c.setFont("FreeSerif-Bold", 14)
    c.drawString(LEFT_MARGIN, y, "Sultanate of Oman")
    c.setFont("FreeSerif-Bold", 14)
    c.drawRightString(PAGE_W - RIGHT_MARGIN, y, ar("سلطنة عمان"))

    y -= 7 * mm
    c.setFont("FreeSerif-Bold", 11)
    c.drawString(LEFT_MARGIN, y, "Ministry of Transport,")
    y -= 5 * mm
    c.drawString(LEFT_MARGIN, y, "Communications & Information")
    y -= 5 * mm
    c.drawString(LEFT_MARGIN, y, "Technology")

    y_ministry_ar = y + 10 * mm
    c.setFont("FreeSerif-Bold", 11)
    c.drawRightString(PAGE_W - RIGHT_MARGIN, y_ministry_ar,
                      ar("وزارة النقل والإتصالات وتقنية المعلومات"))

    # Emblem placeholder (centered circle with text)
    emblem_x = PAGE_W / 2
    emblem_y = PAGE_H - 42 * mm
    emblem_r = 12 * mm
    c.setStrokeColor(HexColor("#8B0000"))
    c.setLineWidth(1.5)
    c.circle(emblem_x, emblem_y, emblem_r, fill=0, stroke=1)
    c.setFont("FreeSerif", 6)
    c.setFillColor(HexColor("#8B0000"))
    c.drawCentredString(emblem_x, emblem_y + 2 * mm, "OMAN")
    c.drawCentredString(emblem_x, emblem_y - 3 * mm, "EMBLEM")
    c.setFillColor(black)

    # --- Title ---
    y -= 12 * mm
    c.setFont("FreeSerif", 9)
    c.drawCentredString(PAGE_W / 2, y,
                        ar("تصريح نقل الحمولات الاستثنائية القادمة من خارج السلطنة"))
    y -= 6 * mm
    c.setFont("FreeSerif-Bold", 10)
    c.drawCentredString(PAGE_W / 2, y,
                        "PERMIT TO TRANSPORT EXCEPTIONAL LOAD (HEAVY)")

    # --- Row 1: Dates + Permit Number ---
    y -= 10 * mm
    row_h = 14 * mm
    col_widths = [CONTENT_W * 0.22, CONTENT_W * 0.22, CONTENT_W * 0.56]

    draw_bilingual_label_value(c, LEFT_MARGIN, y - row_h,
                               col_widths[0], row_h,
                               "DATE OF EXPIRY", "تاريخ انتهاء",
                               d.get("date_of_expiry", ""))
    draw_bilingual_label_value(c, LEFT_MARGIN + col_widths[0], y - row_h,
                               col_widths[1], row_h,
                               "DATE OF ISSUE", "تاريخ الإصدار",
                               d.get("date_of_issue", ""))
    draw_bilingual_label_value(c, LEFT_MARGIN + col_widths[0] + col_widths[1],
                               y - row_h,
                               col_widths[2], row_h,
                               "PERMIT/LICENSE NUMBER",
                               "رقم (التصريح/الترخيص)",
                               d.get("permit_number", ""))

    y -= row_h

    # --- Row 2: Email, Tel, Fax, Importer Name ---
    row_h = 14 * mm
    col_w2 = [CONTENT_W * 0.18, CONTENT_W * 0.16, CONTENT_W * 0.10, CONTENT_W * 0.56]

    draw_bilingual_label_value(c, LEFT_MARGIN, y - row_h,
                               col_w2[0], row_h,
                               "EMAIL", "البريد الالكتروني",
                               d.get("email", ""))
    draw_bilingual_label_value(c, LEFT_MARGIN + col_w2[0], y - row_h,
                               col_w2[1], row_h,
                               "TEL NO", "رقم الهاتف",
                               d.get("tel_no", ""))
    draw_bilingual_label_value(c, LEFT_MARGIN + col_w2[0] + col_w2[1],
                               y - row_h,
                               col_w2[2], row_h,
                               "FAX NO", "رقم",
                               d.get("fax_no", ""))
    draw_bilingual_label_value(c, LEFT_MARGIN + col_w2[0] + col_w2[1] + col_w2[2],
                               y - row_h,
                               col_w2[3], row_h,
                               "IMPORTER NAME", "اسم المستورد",
                               d.get("importer_name", ""))

    y -= row_h

    # --- Row 3: Importer Address ---
    row_h = 10 * mm
    draw_cell(c, LEFT_MARGIN, y - row_h, CONTENT_W * 0.5, row_h,
              text_en="IMPORTER ADDRESS", font_size=8, bold=True, bg=HEADER_BG)
    draw_cell(c, LEFT_MARGIN + CONTENT_W * 0.5, y - row_h, CONTENT_W * 0.5, row_h,
              text_ar="عنوان المستورد", font_size=8, bold=True, bg=HEADER_BG)
    y -= row_h
    row_h = 8 * mm
    draw_cell(c, LEFT_MARGIN, y - row_h, CONTENT_W, row_h,
              text_en=d.get("importer_address", ""), font_size=8)
    y -= row_h

    # --- Main Details Table ---
    y -= 3 * mm
    table_x = LEFT_MARGIN
    col_left = CONTENT_W * 0.5
    col_right = CONTENT_W * 0.5
    row_h = 12 * mm

    rows = [
        ("ITEM SL NO", "رقم تسلسلي:", d.get("item_sl_no", "1"),
         "Chassis number", "رقم الشاصي", d.get("chassis_number", "")),
        ("Country Of Origin", "بلد المنشأ", d.get("country_of_origin", ""),
         "Country Of Destination", "بلد المقصد", d.get("country_of_destination", "")),
        ("Country Of Registration", "مدينة التسجيل", d.get("country_of_registration", ""),
         "Details of truck/plate no.", "تفاصيل الشاحنة / رقم اللوحة", d.get("truck_plate_details", "")),
        ("Type Of Truck", "نوع الشاحنة", d.get("type_of_truck", ""),
         "Type of goods to be transported", "نوع البضاعة المطلوب نقلها", d.get("type_of_goods", "")),
        ("Place of loading of goods", "مكان تحميل البضاعة", d.get("place_of_loading", ""),
         "Number of axles", "عدد المحاور", d.get("number_of_axles", "")),
    ]

    for label_l_en, label_l_ar, val_l, label_r_en, label_r_ar, val_r in rows:
        draw_bilingual_label_value(c, table_x, y - row_h,
                                   col_left, row_h,
                                   label_l_en, label_l_ar, val_l)
        draw_bilingual_label_value(c, table_x + col_left, y - row_h,
                                   col_right, row_h,
                                   label_r_en, label_r_ar, val_r)
        y -= row_h

    # --- Terms & Conditions ---
    y -= 3 * mm
    row_h = 10 * mm
    draw_cell(c, LEFT_MARGIN, y - row_h, CONTENT_W * 0.5, row_h,
              text_en="TERMS & CONDITIONS:", font_size=9, bold=True, bg=HEADER_BG)
    draw_cell(c, LEFT_MARGIN + CONTENT_W * 0.5, y - row_h, CONTENT_W * 0.5, row_h,
              text_ar="الاحكام والشروط:", font_size=9, bold=True, bg=HEADER_BG)
    y -= row_h

    row_h = 8 * mm
    draw_cell(c, LEFT_MARGIN, y - row_h, CONTENT_W * 0.5, row_h,
              text_en="Any unauthorized alteration will render this permit invalid.",
              font_size=7)
    draw_cell(c, LEFT_MARGIN + CONTENT_W * 0.5, y - row_h, CONTENT_W * 0.5, row_h,
              text_ar="فإن أي تغيير غير مصرح به تقديم هذا التصريح غير صالحة",
              font_size=7)
    y -= row_h

    # --- Signatory ---
    y -= 5 * mm
    c.setFont("FreeSerif", 9)
    c.drawString(LEFT_MARGIN, y, d.get("signatory_name", ""))
    c.drawRightString(PAGE_W - RIGHT_MARGIN, y, ar(d.get("signatory_name_ar", "")))
    y -= 6 * mm
    c.setFont("FreeSerif-Bold", 9)
    c.drawString(LEFT_MARGIN, y, d.get("department", ""))
    c.drawRightString(PAGE_W - RIGHT_MARGIN, y, ar(d.get("department_ar", "")))

    # --- QR Code placeholder ---
    y -= 25 * mm
    qr_size = 20 * mm
    c.setStrokeColor(BORDER_COLOR)
    c.setLineWidth(0.5)
    c.rect(LEFT_MARGIN, y - qr_size, qr_size, qr_size, fill=0, stroke=1)
    c.setFont("FreeSerif", 6)
    c.setFillColor(HexColor("#999999"))
    c.drawCentredString(LEFT_MARGIN + qr_size / 2, y - qr_size / 2, "QR CODE")
    c.setFillColor(black)

    # Emblem placeholder (bottom right)
    emblem_bottom_x = PAGE_W - RIGHT_MARGIN - 15 * mm
    emblem_bottom_y = y - qr_size / 2
    c.setStrokeColor(HexColor("#8B0000"))
    c.setLineWidth(1)
    c.circle(emblem_bottom_x, emblem_bottom_y, 10 * mm, fill=0, stroke=1)
    c.setFont("FreeSerif", 5)
    c.setFillColor(HexColor("#8B0000"))
    c.drawCentredString(emblem_bottom_x, emblem_bottom_y + 1 * mm, "OMAN")
    c.drawCentredString(emblem_bottom_x, emblem_bottom_y - 3 * mm, "EMBLEM")
    c.setFillColor(black)

    # Verification text
    verify_y = y - qr_size - 5 * mm
    c.setFont("FreeSerif", 7)
    c.drawCentredString(PAGE_W / 2, verify_y,
                        ar("للتحقق من الوثيقة يجب مسح رمز الاستجابة السريع للاطلاع على الوثيقة الاصلية من نظام بيان"))
    verify_y -= 4 * mm
    c.drawCentredString(PAGE_W / 2, verify_y,
                        "For verifying this document, please scan the QR code to view Original Document on Bayan system.")

    # --- Footer ---
    footer_y = 18 * mm
    c.setStrokeColor(BORDER_COLOR)
    c.setLineWidth(0.5)
    c.line(LEFT_MARGIN, footer_y + 5 * mm, PAGE_W - RIGHT_MARGIN, footer_y + 5 * mm)

    page_cur = d.get("page_current", "1")
    page_tot = d.get("page_total", "1")
    app_ref = d.get("application_ref", "")

    c.setFont("FreeSerif", 7)
    c.drawString(LEFT_MARGIN, footer_y,
                 f"Page {page_cur} of {page_tot}")
    c.drawCentredString(PAGE_W / 2, footer_y,
                        f"Application Ref    {app_ref}")
    c.drawRightString(PAGE_W - RIGHT_MARGIN, footer_y,
                      ar(f"صفحة {page_cur} من {page_tot}"))

    footer_y -= 4 * mm
    c.setFont("FreeSerif", 6)
    c.setFillColor(HexColor("#666666"))
    c.drawCentredString(PAGE_W / 2, footer_y,
                        "http://www.rop.gov.om/english/dg_cid.asp")
    c.setFillColor(black)

    c.save()
    return output_path


def main():
    parser = argparse.ArgumentParser(
        description="Generate MOTC Exceptional Load Permit PDF")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--json", help="JSON string with permit data")
    group.add_argument("--file", help="Path to JSON file with permit data")
    parser.add_argument("--output", "-o", help="Output PDF path",
                        default="motc_permit.pdf")
    args = parser.parse_args()

    if args.json:
        data = json.loads(args.json)
    else:
        with open(args.file, "r") as f:
            data = json.load(f)

    output = generate_permit(data, args.output)
    print(f"Generated: {output}")


if __name__ == "__main__":
    main()
