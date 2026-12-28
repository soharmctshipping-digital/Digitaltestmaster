# SST MAIL: email enquiry pipeline (working notes)

Build record for the Sohar Shipping email enquiry pipeline. No customer data, addresses or
secrets are kept in this folder.

## Where things are

| Thing | Location |
|---|---|
| Google Sheet "email enquiry pipeline" | ID `12JpWvMrjVQKE-tmddY5QttStSFkTTvkeK8IO4RB8ocw` |
| Sheet tabs (sheetId) | Enquiries (0), Enquiry_Fields (101), Job_Applications (102), Messages (103), Events (104), Service_Fields (105), Settings (106), Errors (107), Ledger (108) |
| n8n instance | `sstcwa.app.n8n.cloud`, personal project of the owner |
| n8n credentials used | Microsoft Outlook account (`1CuAXlUh7qkrBFER`), Google Sheets account (`qj04Y3Kx8kNgaMAg`), Anthropic account (`f5CBbghI9eVEUXvA`) |
| Setup workflow | `SST MAIL 0 – Setup and probes` (`od3djpewE2cDfGTk`), manual runs only |
| Outlook category | `Genuine Lead`, red (created 28 Dec 2026) |

## Rules that hold for every session

- Never edit, pause, rename or reuse the state of any workflow, sheet or data table whose
  name starts with "SST" and not "SST MAIL".
- No email to a real customer until the owner writes "GO LIVE". `Settings!sending_enabled`
  is FALSE and `test_mode` is TRUE until then.
- Microsoft Graph calls carry `Prefer: IdType="ImmutableId"`.

## Files

- `service_fields.js`: the question list from "Enquiry details required by service.pdf"
  (28 Dec 2026) as data. `node service_fields.js` prints the row count. The same rows are in
  the `Service_Fields` tab, which is what the workflows read. Checksum of the rows: 52640001
  (184 rows).
