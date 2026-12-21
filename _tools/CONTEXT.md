# Check local links and contract inputs

## Inputs

- Reference — `links.py`.
- Working — workspace Markdown starting at `../AGENTS.md`.

## Process

From the workspace root run `python3 -I _tools/links.py --skip upgrade-handoff --skip private --skip out --skip data --skip ll3nn.app`. Inspect the exit status and reported paths. This checks working project documents and local targets, excluding the unmodified third-party kit internals, private archive, application bundle and generated outputs. The supplied T3 kit has known missing indexed paths, recorded in the original execution plan. The visual report is checked separately. A person reviews the meaning of edits.

## Outputs

Record the latest result in `check.md` beside this tool. Use `pass` on line one for success or `fail: reason` for failure. Include the command and counts below it.

## Check

Stop on any failure. Repair the target or its reference and rerun. Confirm the [recorded verdict](check.md) matches the final run.
