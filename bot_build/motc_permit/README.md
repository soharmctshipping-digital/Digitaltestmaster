# MOTC Exceptional Load Permit - PDF Generator

Internal workflow tool for Sohar Shipping to generate transport permit PDFs
matching the format issued by the Oman Ministry of Transport, Communications
& Information Technology for exceptional/heavy loads.

## Usage

### From command line

```bash
python3 -I bot_build/motc_permit/generate_motc_permit.py \
  --file bot_build/motc_permit/sample_input.json \
  --output MOTC_PERMIT_550326125154.pdf
```

### From inline JSON

```bash
python3 -I bot_build/motc_permit/generate_motc_permit.py \
  --json '{"permit_number":"550326125154","date_of_issue":"18/06/2026"}' \
  --output MOTC_PERMIT_550326125154.pdf
```

### As a Python module

```python
from generate_motc_permit import generate_permit

data = {
    "permit_number": "550326125154",
    "date_of_issue": "18/06/2026",
    "date_of_expiry": "19/06/2026",
    "importer_name": "MUTRAH SHIPPING TRADING AGENCY LLC",
    # ... other fields
}
generate_permit(data, "output.pdf")
```

## Input Fields

All fields are optional (defaults to blank when omitted).

| Field | JSON key | Example |
|-------|----------|---------|
| Permit/License Number | `permit_number` | `550326125154` |
| Date of Issue | `date_of_issue` | `18/06/2026` |
| Date of Expiry | `date_of_expiry` | `19/06/2026` |
| Importer Name | `importer_name` | `MUTRAH SHIPPING TRADING AGENCY LLC` |
| Importer Address | `importer_address` | |
| Email | `email` | `hr.muscat@gac.com` |
| Telephone | `tel_no` | `96824477999` |
| Fax | `fax_no` | |
| Item Serial Number | `item_sl_no` | `1` |
| Chassis Number | `chassis_number` | `JL6ERG6N48K031315` |
| Country of Origin | `country_of_origin` | `SWEDEN` |
| Country of Destination | `country_of_destination` | `OMAN` |
| Country of Registration | `country_of_registration` | `UNITED ARAB EMIRATES` |
| Truck/Plate Details | `truck_plate_details` | `20038 DXB` |
| Type of Truck | `type_of_truck` | `قاطرة و مقطورة` |
| Type of Goods | `type_of_goods` | |
| Place of Loading | `place_of_loading` | |
| Number of Axles | `number_of_axles` | `6` |
| Signatory Name | `signatory_name` | `said` |
| Signatory Name (Arabic) | `signatory_name_ar` | `سعيد` |
| Department | `department` | `Land transport department` |
| Department (Arabic) | `department_ar` | `دائرة تسجيل السفن وشؤون البحارة` |
| Application Ref | `application_ref` | `PP55031706261961722` |
| Page Current | `page_current` | `1` |
| Page Total | `page_total` | `1` |

## Dependencies

- `reportlab` (PDF generation)
- `arabic-reshaper` (Arabic text shaping)
- `python-bidi` (bidirectional text)

Install: `pip install reportlab arabic-reshaper python-bidi`

## Notes

- Emblem and QR code positions are placeholders; the actual government seal
  and Bayan QR code should be supplied as image files for production use.
- Supports Arabic text in any field (auto-detected and reshaped).
- The generator can be called from n8n via an Execute Command node or
  integrated into any Python-based workflow.
