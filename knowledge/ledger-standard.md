# Topic Ledger standard (Arman, 4 Dec 2026)

Every row of the `Topic Ledger` tab follows this exactly. Every job writes rows this way, and the Haiku ledger keeper (see the skill) checks and repairs them.

## One row = 9 cells, in this order

| Col | Name | Allowed values |
|---|---|---|
| A | Date | `YYYY-MM-DD`, Malaysia date of posting (or the intended posting day for a draft). Never a time, never "MYT". |
| B | Platform | Exactly one of `Threads`, `TikTok`, `Instagram`, `Facebook`. No post counts or lengths here ("Threads (4-post thread)" becomes `Threads`). |
| C | Pillar | One of: `Medical and hospital`, `Critical illness and income`, `Hibah, faraid and family`, `Myth vs fact`, `Money basics`, `Debt and loans`, `Retirement and EPF`, `Investing and scams`, `Life stages`, `Real-life scenarios`, `Product explainers`, `Behind the scenes`. |
| D | Topic | The topic in a few words, then the source tag in brackets: `(topic-bank #NN)`, `(topic-bank #NN, recycled)`, `(Pain Points row NN)`, `(viral: <story>)`, `(Arman request)` or `(TikTok series: <name>)`. No process notes ("scene-led, tiada sumber") here: they go in the Bot Log. |
| E | Angle | Prefixes in this order when they apply: `Provocative: `, `Viral: `, `Single: ` (old rows) or `Casual: ` (since 21 Dec; a funny post is `Casual: Funny: ` and a friend voice post is `Casual: Friend: `, a targeted post is `Casual: Target: ` or `Casual: Target: Offer: `, all followed by the plain angle with no format), then the format (`Story: `, `Myth: `, `Number: `, `Choice: `, `News: `, `Client question: `, `Checklist: `), then the plain angle. Never empty. |
| F | Hook | The first line of post 1, copied exactly. Never empty, never a status word. |
| G | Status | Exactly one of `Posted`, `Drafted`, `Checked`, `Past post (Content DNA)`. |
| H | Link | The root permalink `https://www.threads.com/@duit.jebro/post/<code>` when Status is `Posted`; empty otherwise. |
| I | Notes | Process notes only: slot, keyword, review rounds and scores, "normal hook", "Arman request", anything else. May be empty. Nothing in Topic or Angle that belongs here. |

- Write all 9 cells every time, in order. A cell with nothing in it is sent as an empty string `""`, never skipped, so the cells after it do not shift left.
- **Reading:** Google Sheets drops empty cells at the END of a row, so a row may come back with 7 or 8 cells. That is normal, not an error: treat the missing cells as empty. Only a value sitting in the wrong column is an error.
- Append with `append_values` to `'Topic Ledger'!A1`. Never write to a fixed row number.
- No blank rows inside the table. New rows go straight under the last row.
- Rows stay in date order (oldest at the top).

## What the keeper flags and fixes

| Problem | Fix |
|---|---|
| A value in the wrong column (a status in Hook, a link in Status) | Put each value back in its column |
| Hook empty | Copy the first line of post 1 from Threads (`node bin/threads.mjs post <rootId>`; the root id is in the Bot Log row with the same link) |
| Status not one of the 4 values | Set it from the evidence: a link means `Posted` |
| Platform with extra words | Cut to the plain platform name |
| Date not `YYYY-MM-DD` | Rewrite it as `YYYY-MM-DD` |
| Blank rows inside the table, or a row far below the rest | Move the stray row up into the first blank row, then clear its old place |
| `Posted` without a link, or a link that is not a @duit.jebro permalink | Find the link in the Bot Log; if none, flag it for Arman (do not guess) |

Each real fix gets one `Bot Log` row: type `ledger-fix`, Target id = the ledger row number, Notes = what was wrong and what was changed. Anything the keeper cannot fix safely gets ONE `ledger-flag` row, for Arman, and is never flagged again for the same row within 7 days.

## Posting times do not come from this sheet
When to post is decided by `node bin/threads.mjs slot-check` from Threads itself (15 Dec). This sheet is the topic history only.
