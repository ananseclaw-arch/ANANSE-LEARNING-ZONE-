# Job 1120-0918-941a - progress sync: workbook / flashcards / times tables

Branch `progress-sync-1120` (commit 2d3c607) off origin/main 3d61e61, worktree `~/staging/lz-progress-sync-1120`. Nothing pushed, deployed or sent. sw.js NOT bumped (still v116).

## What changed
1. **index.html** - new `lzPracticeForSync(profile, decks)` and `payload.practice` in `syncProgress()`. Small summaries only (no question text, no drawings):
   - `workbook`: best score per lesson (`P.workbook.best`), per-lesson title / answered / right / last date (from `P.workbook.log`), newest 40 answers.
   - `flash`: per deck (`P.flash[deckId]`) title, card count, plays, last, best, date. Titles come from `DB.flash.decks`.
   - `tt`: from `P.tt` (times-table facts + rounds): facts seen, mastered count, 8 trickiest facts, newest 30 rounds (date, right, of, table, duration; no answer lists).
   - All three live inside the profile (not DB). Worst case the block is ~10 KB (server limit 600 KB; Prince's file is 191 KB today).
   - Old profiles with no / junk fields give an empty block, never an error. The profile is never modified.
2. **Mac /progress handler** (`~/AnanseHermes/ananse-server.py` `_progress`): it already stores the whole JSON verbatim, so **no server change, no data file touched**. New fields are saved automatically.
3. **Report card** = `~/.hermes/scripts/learning_report_card.py` (daily Telegram message). Updated copy is `tools/learning_report_card.py` in the branch (live script NOT touched; backup copy of live one saved to `~/.hermes/scripts/` at publish). New "Extra practice" section: Workbook (lesson, questions right, best round score, last date), Homework flashcards (knew X of N first time, best, plays, date), Times tables (rounds, right of total, minutes, mastered facts, tricky facts). Only shows activity inside the card window. A snapshot without `practice` gives a byte-identical card (checked on a copy of Prince's real file with --days 30). Practice-only days now also produce a card.
4. Privacy: first name only, no school names/notes added.

## Calls I made
- **Times tables are not on main.** They live on the unmerged `times-tables` branch (`P.tt = {facts, sessions}`). I coded to that exact shape, defensively: until that branch ships, `tt` is `{}` and the card simply omits the section. Verified with seeded data matching the branch shape, not with the real game.
- Sent summaries (not the 2000-entry workbook log) to keep the upload small and keep question text private.
- Server left unchanged; report-card edit kept in the repo (`tools/`) because I may only work in staging.

## Tests (all run from the worktree)
- `python3 check.py` -> ALL CHECKS PASSED
- `node test_wb_node.js` -> TOTAL FAILS: 0; `test_progress_migration.js` ALL PASS; `test_unit4_sequential.js` passed
- `node test_rebound_rescue.js`: 1 failure ("guest preview is isolated") - **pre-existing**: needs `rebound-rescue-guest.html`, which is not in git on origin/main. Unrelated.
- NEW `node test_progress_practice.js` -> 15 PASS (full profile gives workbook+flash+tt, sliced/bounded, no question text, old/null/junk profiles ok, profile unchanged)
- NEW `python3 tools/test_report_card.py` -> 9 PASS (section content, old snapshot unchanged, empty block same, junk safe)
- **Real browser** (headless Chrome 390x844, muted, speech stubbed; capture server in place of the Mac): app loaded, real `syncProgress('finish')` run for a full profile and an old-style profile -> both POSTs arrived, full one carried workbook/flash/tt, old one carried the empty block. Then the report-card script ran on those captured files.

## Preview (Tailscale only, verified HTTP 200)
- Report card before/after: http://100.67.118.60:8981/preview/report_card.html (screens: `preview/report_card_phone.png` 390x844, `preview/report_card_desktop.png`)
- App build: http://100.67.118.60:8981/index.html
(simple `python3 -m http.server 8981 --bind 100.67.118.60` from the worktree; stop with `pkill -f "http.server 8981"`)
The report card is a Telegram text message, so the "shots" are that message rendered in a chat-style page.

## Publish steps (for Ananse, after the human says yes)
1. `cd "/Users/ananseclaw/Documents/LIFE COACH/ANANSE-LEARNING-ZONE-" && git fetch origin && git merge --ff-only progress-sync-1120` (branch is local in the shared repo; if main moved, rebase the branch first and re-run the tests).
2. Bump `sw.js` CACHE `learning-zone-v116` -> `v117` (or next free) in the same repo, run `python3 check.py`, commit, push main.
3. Report card (Mac): `cp ~/.hermes/scripts/learning_report_card.py ~/.hermes/scripts/learning_report_card.py.bak-20261120-practice && cp tools/learning_report_card.py ~/.hermes/scripts/learning_report_card.py`, then dry-run `python3 ~/.hermes/scripts/learning_report_card.py --no-nicky --days 7` (always `--no-nicky`, otherwise it messages Nicky).
4. No server restart needed. The new section appears after Prince's iPad loads the new version and syncs (on open and after each finish).
Rollback: restore the .bak script; the extra `practice` field is ignored by the old card.
