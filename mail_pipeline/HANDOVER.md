# Sohar Shipping email enquiry pipeline: hand-over

State on 28 December 2026, 14:00 Oman time: **sorting only is on.** New website emails are read, filed
into Career or Customer Enquiries in Outlook and recorded in the sheet. **No email goes to a customer**:
`sending_enabled` is FALSE and `go_live_time` is blank. Full go-live (automatic customer emails) happens
only when the owner writes "GO LIVE".

Sorting-only mode in short:

- SST MAIL 1, 2, 3, 4, 5, 7 and 8 are published (6 already was). `intake_enabled` is TRUE, `test_mode`
  is FALSE.
- A new enquiry is filed in Customer Enquiries with the status "No email sent" (or "Needs review"). No
  email or draft is written. Nothing is promoted to Genuine Leads automatically in this mode; staff
  promote from the dashboard.
- Job applications are recorded and filed under Career.
- Enquiries that arrive in this mode are never emailed automatically later, because nobody whose enquiry
  arrived before `go_live_time` is emailed.
- **Older emails, part filed (28 December 2026).** The owner asked for the last 30 days to be filed and
  then stopped it part-way. Filed, with no email sent to anyone: 48 enquiries (SST-E-00001 to 00020 and
  00031 to 00058) and 65 job applications (SST-J-00001 to 00065), covering 28 November to about
  3 December and 18 to 28 December. About 217 website emails from roughly 3 to 25 December are still in
  the Inbox, unread by the system. The live sorter only looks back `lookback_days` (3), so it leaves
  them alone. To file them later, publish `SST MAIL 10 – Bulk filing (temporary)` (`a3tbq0AMXz8mjNY5`,
  now unpublished) after changing its date, with `intake_enabled` FALSE while it runs.
- **Five-minute limit.** n8n stops any run at five minutes on this plan. One early bulk batch of 28 was
  cut off that way; the 8 emails it had not started were released in the Ledger (rows marked
  `released`) and picked up again by a later batch. Keep any batch to about 15 emails.
  The hourly check is limited to 4 enquiries, 6 job applications and 4 replies per run for the same reason.
- First run (execution 3789/3790): one real enquiry filed in Customer Enquiries as "Needs review" and one
  real job application filed under Career. The Outlook trigger itself is active but had not yet fired at
  the time of writing; the hourly check picks up anything it misses.
- To switch sorting off again: set `intake_enabled` to FALSE.

## Links

- Dashboard (private Claude artifact): https://claude.ai/artifact/5d7HifMh1SECWX7tbM3tao
- Google Sheet "email enquiry pipeline": https://docs.google.com/spreadsheets/d/12JpWvMrjVQKE-tmddY5QttStSFkTTvkeK8IO4RB8ocw
- n8n workflows (all named `SST MAIL …`): https://sstcwa.app.n8n.cloud — IDs are in `README.md`.

## One-page staff guide

**What happens on its own**

1. A website contact request arrives. It is recorded in the sheet and moved to the Outlook folder
   **Customer Enquiries**. A job application is recorded and moved to **Career**; applicants get no email.
2. The customer gets one email. If details are missing it asks only for those. If nothing is missing it
   thanks them, and the enquiry goes straight to **Genuine Leads**.
3. When the customer replies with anything, the enquiry moves to **Genuine Leads**, is marked High
   importance with the red category `Genuine Lead` and a flag, and the customer gets one thank-you.
   After that the system never writes to them again. Later replies are filed and shown on the dashboard.

**What staff do**

- Open the dashboard ("Email Dashboard"). The left-hand menu has **Overview**, **Career**,
  **Customer Enquiries** and **Genuine Leads**. Overview is the home page: totals, the split between the
  three categories, emails per day, services, statuses, replies, and what needs attention.
- **Genuine Leads** is your work list: open an item to see what the customer gave,
  what is still missing, and every email. Contact the customer yourself from Outlook.
- Check **Needs review** in Customer Enquiries each day. These got no email: sales pitches, complaints,
  questions about an existing shipment, unclear messages, and anything suspicious.
- To promote or demote an enquiry, drag its card (or use the button on the card), type your name and
  confirm. You can also move the email by hand in Outlook; the sheet catches up within the hour.
- "Handled by staff" means a colleague had already written to the customer, so the system stayed silent.
- "Email failed" means our email bounced. Check the address and phone the customer.

**What the system never does**: quote prices or transit times, promise anything, score or rank job
applicants, save CVs, send reminders, or delete anything.

## Pause all sending with one setting

Sheet → `Settings` tab → `sending_enabled` → `FALSE`. From the next email on, nothing is sent to any
customer; enquiries are still recorded and filed, and show as "Email not sent".
To stop reading the Inbox as well, set `intake_enabled` to `FALSE`.

## Change the questions

Sheet → `Service_Fields` tab. One row per question. Edit `label` to reword it, `required` (`R` required,
`O` optional, `D` document), `condition` (when it applies), `choices`, and `not_sure_allowed`. Changes
apply to the next enquiry. Do not change `field_id` of an existing row; add a new row instead.

## Change the job roles or the website service names

Sheet → `Settings` tab → `role_list` (roles separated by semicolons) and `service_mapping`
(`Website value=service code`).

## Other settings

- `confidence_limit` (0.75): below this the enquiry is marked needs_review and nothing is sent.
- `duplicate_days` (7), `office_hours`, `signature`, `claude_model`.
- `template_thanks`, `template_understand`, `template_valued`, `template_regards`: the fixed wording of the
  customer email (see "The customer email" below).
- `direct_emails`: `OFF` (default), `DRY` (only logs what it would do) or `ON`. Controls enquiries sent
  straight to the mailbox rather than through the website. Start with `DRY` for a week.
- `file_backlog_batch`: after go-live, how many older recorded emails are filed into their folders each
  hour (0 = none, maximum 12). No email is ever sent for these.
- `retention_period`: not set. Nothing is deleted automatically. **Please decide how long personal
  details are kept.**

## Monthly cost estimate

- Claude: measured at about US$0.02 to 0.05 per enquiry and about US$0.01 to 0.02 per job application
  (model `claude-sonnet-5-6`). At the current volume of roughly 170 website emails a month this is about
  US$5 a month, and should stay under US$10.
- n8n executions: about 170 trigger runs plus about 220 hourly checks, so about 400 a month for this
  pipeline, on top of roughly 600 a month plus chats for the WhatsApp bot. This assumes sub-workflow runs
  are not counted, which is n8n's stated rule but could not be confirmed on this plan. If they are
  counted, allow about 1,200 a month for the pipeline. Check the allowance in n8n → Settings → Usage and plan.

## Go-live steps (done by Claude when "GO LIVE" is written)

1. Record `go_live_time` (Oman time). Nobody whose enquiry arrived before it is ever emailed.
2. Set `sending_enabled` TRUE (`test_mode` is already FALSE and `intake_enabled` already TRUE).
3. The workflows are already published (done for sorting only on 28 December 2026).
4. Watch the first live enquiry end to end and report.
5. Backlog: file older emails in small batches with `file_backlog_batch`; they stay in Customer
   Enquiries marked `backlog`, with no email.

## Known limits

- Two runs writing to the sheet at the same moment (for example a bulk run of older emails while the live
  sorter handles a new one) could overwrite each other's new row. For any bulk run, set `intake_enabled`
  to FALSE first and back to TRUE afterwards, as was done on 28 December 2026.
- The Outlook trigger of SST MAIL 1 is active but had not fired when sorting was switched on (no new
  email had arrived yet).
  The hourly check (SST MAIL 5) picks up anything the trigger misses, using a path that is tested.
- The dashboard's layout was checked, and the move workflow was tested directly in both directions, but
  the page's own calls to Google Sheets and n8n can only run in the owner's browser. Open it once and
  allow both connectors.
- Each person who uses the dashboard needs the Google Sheets connector in their own Claude account and
  access to the sheet. Moves also need the n8n connector with access to this n8n project; without it the
  page queues the move in the `Commands` tab (needs edit access to the sheet), and it is carried out at
  the next hourly check in office hours.
- Outside office hours only the trigger runs. A hand move in Outlook, or a queued move, is picked up at
  the next hourly check (Sunday to Thursday, 08:05 to 17:05).
- Once a customer has an enquiry, a later email from the same address is matched to it and filed with it,
  even if it is about something new. If that person has several open enquiries it is marked needs_review.
- A reply from a different address without the reference in the subject cannot be matched.
- The website sends form emails from `soharmct@`. If the website's email layout changes, Claude fills
  the gaps and the row is marked so it can be checked.
- The detail panel reads the whole `Enquiry_Fields`, `Messages` and `Events` tabs. After a year or so
  these may become too large for the page; archive old rows to another tab when that happens.
- Test data: enquiries SST-E-00021 to 00030 are self-sent tests (names "Test Customer …"). They can stay
  for trying the dashboard, and should be deleted from the sheet and Outlook before go-live.

## The customer email

Every automatic email follows one fixed template. Code puts it together; Claude supplies only the
greeting, the sentence that restates the request, and the list of missing details.

```
Dear <first name>,

Thank you for contacting Sohar Shipping.

As we understand, you would like <their requirement>.

<Request email: the numbered list of missing details, the optional questions, and "you can simply
reply to this email". Thank-you email: one sentence confirming we have the details.>

You are a valued customer, and a member of our team will be in touch with you shortly.

Reference: SST-E-00042
Our office hours are Sunday to Thursday, 08:30 to 17:30, Oman time.

Kind regards,
Sohar Shipping Team
```

- To change the wording, edit `template_thanks`, `template_understand`, `template_valued`,
  `template_regards`, `office_hours` or `signature` in the `Settings` tab. No workflow change is needed.
- A customer who writes in another language gets the same template translated (Arabic was tested).
- The safety checks are unchanged: one recipient that matches the stored address, no prices, no links,
  office hours and signature present, and for a request email the numbered list must be there. If any
  check fails, nothing is sent and the enquiry is marked for review.
- Moves on the dashboard always open a confirmation pop-up first (from the button, from the detail
  panel, or after dragging an item onto a menu entry). Nothing changes until you confirm.
- **Search.** The search box works from any page and looks through every category at once: name, email
  address (whole or part), company, reference, phone and the message text.
- **Assigning leads.** Open a genuine lead and press **Assign to**, pick a name and confirm. The **Team**
  page in the left-hand menu shows every team member and the leads assigned to them, with unassigned
  leads at the bottom. To change the list of names, edit `team_members` in the `Settings` tab. Each
  assignment is recorded in the `Assignments` tab with the time and who made it (needs edit access to
  the sheet). Assigning does not email anyone and changes nothing in Outlook.
- The dashboard's pictures are drawn in the page itself. To use photographs, supply image files you
  have the rights to and they can be added as files of the artifact.
