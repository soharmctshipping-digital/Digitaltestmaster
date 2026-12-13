# Service form v25 (13 Dec 2026)

Owner's request:
- "For Transit through Oman – the port of entry is always Sohar Port, or just give other as an option."
- "Anywhere the form mentions not sure, replace it with 'Not sure / Other'."

Changes compared with v24d:
- **Transit, "Entering Oman at":** now just two choices, Sohar Port and Not sure / Other. Choosing Not sure / Other shows an optional "Which port/border?" box.
- **Every "Not sure" option now reads "Not sure / Other".** That covers yes / no / not sure questions, shipping terms, dangerous goods, Oman port of arrival, truck type, container type, storage type and location, "shipped as" and the empty-container return.
- **Customs by road, "Where is it cleared?":** the separate "Not sure" and "Somewhere else" choices are merged into one "Not sure / Other". Its "Which place?" box is now optional.
- **Typed-text hints left unchanged,** for example 'or write "not sure"'. These are instructions for typing, not options.

Files:
- `v25_form_definition.js`: the full source.
- `v25_patch.js`: the step that turns the v24d build into v25. T8 uses it as "Form v25 changes", and it was proved identical to the full source.
- `v25_Read_message.js`: the SST 1 reader. It shows "Not sure / Other" and the typed transit entry or road place, or "Not sure / Other (not named)". It still reads v24 answers.
- `testF25.js`: fills every form path and reads it back.
