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
| Outlook folders (top level, created 28 Dec 2026, n8n execution 3508) | Career, Customer Enquiries, Genuine Leads. Immutable folder IDs end `...ASqSOvzAAA=`, `...ASqSOvyAAA=`, `...ASqSOvxAAA=`; the workflows look them up by name at run time |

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
- `engine.js`: the decision code (website email parser, automatic-reply and bounce detection,
  conditions and completeness from Service_Fields, the last check before sending, references).
  `node test_engine.js` runs 15 offline tests. No AI and no network.

## Findings so far

- Website emails: an HTML table of `<tr><td>Label</td><td>Value</td></tr>` rows (Name, Email,
  Phone, Service, message). The Service row can be absent. "View Details" links to
  `https://www.soharshipping.com/admin` on every sample seen.
- Graph accepts `Prefer: IdType="ImmutableId"` through n8n's HTTP Request node with the Outlook
  credential (`preference-applied` came back). The standard Outlook node is not used for moves.
- Graph returns messages oldest first unless `$orderby=receivedDateTime desc` is given, and the
  ordered property must also come first in `$filter`.
- Reading an execution with `includeData` returns every HTTP response body in full. Write
  evidence to the sheet and read it from there instead.
- Sheet protections are warning-only: a hard lock would also lock out the account n8n writes with.
