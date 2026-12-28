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

## Build state (updated 28 Dec 2026)

All workflows are in the n8n personal project, named with the prefix `SST MAIL`. None of the existing
"SST" bot workflows was touched.

| Workflow | ID | State |
|---|---|---|
| SST MAIL 0 – Setup and probes | `od3djpewE2cDfGTk` | ran once. Do not run again (it would append Service_Fields twice). |
| SST MAIL 1 – Intake | `wUlou8jX43n4Fkgl` | built and tested through the test bench (enquiries, job applications, replies, moves). Published on 28 December 2026 for sorting only (no customer emails). |
| SST MAIL 2 – Enquiry | `fGwT37jeSeXW2OmV` | built and tested: reading, deciding, test drafts, moves and marks. Sending a draft (`/send`) is not yet tested. |
| SST MAIL 3 – Customer reply | `HbaEDUEm7KqiA6L3` | built and tested with self-sent replies (person, automatic reply). |
| SST MAIL 4 – Move lead | `ApWF4oItsBqlnFvI` | built and tested both directions. Private chat trigger `Move request`; input `{"reference":"SST-E-00021","direction":"to_leads"\|"to_enquiries","user":"Name"}`. Updates the sheet first, then Outlook. |
| SST MAIL 5 – Reconcile | `sSY0pFvVdnTXhuL2` | built. Hourly in office hours (Sun to Thu, 08:05 to 17:05 Oman time) once published. Runs intake for missed emails, syncs hand moves, flags stuck sends, runs the `Commands` tab, optional direct emails. |
| SST MAIL 6 – Errors | `6q3l1jCydV77ZkqX` | published. Test alert sent and logged. Set as error workflow on 1, 2, 3, 4, 5, 7, 8. |
| SST MAIL 7 – Sheet writer | `44amxzYM5RoEBlUr` | used by all others. Rows carry `_tab`; upsert on `reference` (Enquiries, Job_Applications) or `internet_message_id` (Ledger). |
| SST MAIL 8 – Job application | `Sm0luT3Ga8LE4TLL` | built and tested. Execution history is off, so a CV is never stored. |
| SST MAIL 9 – Test run | `R1b2LD0srDjvM7HN` | private chat trigger, never published. |
| SST MAIL 10 – Bulk filing (temporary) | `a3tbq0AMXz8mjNY5` | temporary. Filed the last 30 days of website emails on 28 December 2026 in batches of 13 every 6 minutes (cron limited to that day). No email is sent. Unpublish when done. |

### Test bench (SST MAIL 9)

Run with the n8n `execute_workflow` tool, `executionMode: manual`, `triggerNodeName: "Test request"`,
`inputs.chatInput` = a JSON string:

- `{"action":"intake","opts":{"only":"contact","limit_contact":6,"limit_job":0,"fetch":100,"since_days":6}}`
  runs SST MAIL 1 with `test:true, move:false, backlog:true, preview:true, replies:false` unless overridden.
  Other options: `newest_first`, `limit_reply`, `replies`, `move`, and `test_only` (only self-sent emails
  with `SST TEST` in the subject; use it with a small `since_days` such as `0.01` when `replies` and `move`
  are on, so no real mail is matched).
- `{"action":"send","subject":"SST TEST ...","html":"..."}` sends a test email to the mailbox itself only.
- `{"action":"models"}` lists the Claude models on the n8n Anthropic credential.
- `{"action":"enquiry","payload":{...}}` calls SST MAIL 2 directly.

Read the result from node `Reply` only (`get_workflow_execution` with `nodeNames: ["Reply"]`); check
status without data first. Six enquiries take about one minute; 19 job applications about 2.5 minutes.

### Settings keys the workflows read

`sending_enabled`, `test_mode`, `test_address`, `go_live_time`, `confidence_limit`, `duplicate_days`,
`office_hours`, `signature`, `sender`, `role_list`, `service_mapping`, `alert_email`, `claude_model`,
`website_sender`, `own_domain`, `lookback_days`, `folder_career`, `folder_enquiries`, `folder_leads`,
`intake_enabled` (master switch for reading the Inbox), `read_cv_for_role`, `direct_emails` (OFF, DRY or
ON), `direct_lookback_hours`, `file_backlog_batch`, and optionally `triage_model`.
Customer email template: `template_thanks`, `template_understand`, `template_valued`, `template_regards`.
The Decide node asks Claude for `greeting`, `requirement`, `details` and (for other languages) the
translated fixed `lines`; the Final email node assembles the body and runs the checks.

### How sending is gated (SST MAIL 2, node "Final email")

- Preview run (`opts.preview`): the email text is stored in Events, nothing is created in Outlook.
- `test_mode` TRUE: a draft is created addressed to `test_address` (or the mailbox itself when blank) with
  the subject prefix `[TEST for <customer>]`. It is sent only when `sending_enabled` is TRUE and a test
  address is set.
- `test_mode` FALSE: nothing is created unless `sending_enabled` is TRUE, and an enquiry received before
  `go_live_time` (or when it is blank) is marked `backlog` and never emailed.
- Before the send call the Ledger row is written with `send_state = about_to_send`.

### Stages and statuses

Customer Enquiries: `awaiting_customer`, `needs_review`, `handled_by_staff`, `duplicate`, `backlog`,
`closed`, `email_failed`, `email_pending`, `moved_back`. Genuine Leads: `complete`, `details_missing`.
Career: `job_seeker` (job seekers who used the contact form; they also get a Job_Applications row).

### Findings from the first runs

- The website email wraps the form in outer layout tables. The first parser version lost the Name row
  (fixed, test added). Claude's fallback had filled the gap, so no row was wrong.
- Claude model list on the credential includes `claude-sonnet-5-6` (used) and `claude-haiku-5-5`.
- Measured use per enquiry: reading about 10,500 prompt tokens (cached for 5 minutes) plus 150 to 800
  new input and 200 to 1,400 output tokens; writing about 1,700 input and 550 output tokens.
- An error workflow can only be set once that workflow is published.
- The Google Sheets Trigger needs its own credential type, so the Commands tab is swept by Reconcile.
- Microsoft Graph refuses a `$batch` that holds two separate `dependsOn` chains. All move and mark
  requests are sent as one sequence, with the importance changes last.
- Outlook allows importance to be changed on a received message. Move, category `Genuine Lead`, flag and
  importance High were all confirmed on test emails, and an immutable ID stays the same after a move.

### Dashboard

`dashboard/index.html` (with `dashboard/logo.png`) is the page behind the private Claude artifact "Email
Dashboard": a left-hand menu (Overview, Career, Customer Enquiries, Genuine Leads), an Overview home page
with totals, splits and charts (each chart has a table view), and one list page per category. Every move
opens a confirmation pop-up first. It reads
the sheet with the viewer's Google Sheets connector (`get_values`, refreshed every 60 seconds), and moves
an enquiry by running SST MAIL 4 through the viewer's n8n connector (`execute_workflow`). If n8n is not
available to the viewer, it appends a row to the `Commands` tab (`append_values`), which SST MAIL 5 carries
out at its next hourly run. The page holds no customer data and no keys.

`Commands` columns: `command_id, time, reference, direction, user, status, result, done_at`.

**Team and assignments.** The "Assign to" button in a genuine lead's detail panel appends a row to the
`Assignments` tab (`append_values`; columns `time, reference, assigned_to, assigned_by`). The tab is a log:
the last row for a reference is the current owner, and an empty `assigned_to` means not assigned. The
names come from the Settings key `team_members` (separated by semicolons). The Team page lists every
member with their genuine leads. No workflow reads this tab, and nothing changes in Outlook.

### Trigger and Reconcile never overlap on one email

A trigger run of SST MAIL 1 handles only emails up to 15 minutes old; a Reconcile run only emails at
least 20 minutes old (`opts.max_age_min`, `opts.min_age_min` override this). Test-bench runs have no age limit.

See `HANDOVER.md` for the staff guide, settings, costs, go-live steps and known limits.
