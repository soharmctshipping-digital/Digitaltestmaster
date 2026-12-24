# MOTC Exceptional Load Permit - PDF Generator

Internal workflow tool for Sohar Shipping to generate transport permit PDFs.
Uses the original document as a template and replaces only the variable data
fields at their exact positions, keeping all logos, QR codes, borders, and
static labels identical to the original.

## Usage

### From command line

```bash
python3 -I bot_build/motc_permit/generate_motc_permit.py \
  --template path/to/template.pdf \
  --file bot_build/motc_permit/sample_input.json \
  --output MOTC_PERMIT_550326125154.pdf
```

### From inline JSON

```bash
python3 -I bot_build/motc_permit/generate_motc_permit.py \
  --template path/to/template.pdf \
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
generate_permit(data, "path/to/template.pdf", "output.pdf")
```

### Template

The `--template` argument points to the original PDF document. The generator
opens it, whites out the value areas for fields present in the JSON, and
inserts the new values at the exact same coordinates. Fields not in the JSON
stay unchanged from the template.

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

- `PyMuPDF` (PDF template manipulation)
- `arabic-reshaper` (Arabic text shaping)
- `python-bidi` (bidirectional text)
- `FreeSerif` font (for Arabic value text; pre-installed on most Linux)

Install: `pip install PyMuPDF arabic-reshaper python-bidi`

## Notes

- Template-based: uses the original PDF so all logos, QR codes, borders,
  labels, and static text are pixel-identical to the original.
- Only the variable data fields are replaced; omitting a field from JSON
  leaves the original value in place.
- Arabic text in value fields is auto-detected, reshaped, and right-aligned.
- The generator can be called from n8n via an Execute Command node or
  integrated into any Python-based workflow.
