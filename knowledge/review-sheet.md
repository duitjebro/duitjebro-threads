# Duit Je Bro: review sheet (one page)

The ONE page of rules for a Threads thread. The writer follows it and the reviewer scores against it; the reviewer is given this page, the draft and the claims list, nothing else. Change a rule here (not in `scoring-parameters.md` or `dna-digest.md`, which are history).

Master copy: Arman's Threads Writing DNA (https://claude.ai/artifact/M4ZiFAN8gUFuvkHrZh9jT7). When Arman says "sync DNA", that doc wins and this page, the skill, `config.json` and `src/checks.mjs` are brought in line with it. Last sync: 17 Dec 2026 (doc rev 19).

DNA sync: 19 Nov 2026, Takaful Content DNA rev 600. Compliance list `mfq1zcb9k40.3766` rev 599 h `1c8be58e`. Product claim checklist list `mfq1zcb9k40.8441` rev 38 h `c6138012`. (The run compares these to the DNA outline; see the skill's DNA sync check.)

## Pass mark
PASS = overall 7/10 or higher AND the hook (first line) of EVERY post 7/10 or higher AND zero compliance flags. Anything else is FAIL.

## What the code already checked (do not spend time on these)
Length, post count, mixed voice (aku/kau with saya/you), kitorang, "contoh", disclaimer lines, "premium", listed brand names, listed jargon words, section labels, more than 2 money/percent figures, more than 3 emojis in a post, the CTA link line and the sign-off. Still flag any operator, brand, plan name or jargon the code missed.

## Score these six, each /10, then an overall /10
1. **Voice.** A kawan at the mamak who knows takaful, never a salesman or a journalist. Rojak BM-English inside the same sentence, shortforms (dah, tak, je, la, wei), scolding with contempt for bad money management, short stacked lines. One voice per thread (Arman, 17 Nov): writer "saya" + reader "you"/"korang", or writer "aku" + reader "kau"/"korang"; both score the same, only a mix loses points. Stiff or baku phrasing loses points ("caj berasingan", "tanggung sendiri", "perlukan", "terma", "Satu laporan media", "bayar sifar", "percuma", "tidak"); say it the way people talk ("tak nak bayar", "nak free", "tak"); so does a flat checklist line. No "pakar cakap" inside the post. "Tahniah." only when it really fits. Scold (Arman, 17 Dec): call the reader out for not doing well with money, blunt, mocking, no sugar-coating (e.g. "Gaji masuk 25hb, 28hb dah licin. Pandai simpan betul."). Scolding, mocking or contempt about money NEVER loses points, in any run. Aim it at money habits and choices; never at race, religion, royalty, health, or a person or named account.
   Tone reference: "Kalau ubat you RM10, tapi bil hospital tulis RM40... harga dia NAIK 300% tu wei." / "Nanti kalau gaji RM3,000 you jadi RM1,500 sebab sakit, Pay Later tetap DUE." / "Dompet you pun kena ada bodyguard, bro."
2. **Hook (every post).** The first line of each post stops the scroll on its own: 10x more vivid than normal, CAPS optional (only on truly impactful words, never a normal noun), talks to the reader ("you" or "kau"), its own feeling, scene or question (not a continuation of the post before). A strong emotion hook scores as high as a number hook; an RM figure is not needed. Exaggeration stays true or clearly figurative. A what-if opener carries "kalau".
   **Provocative hook (only when the writer says this is a provocative run, 5 a day).** The first line of post 1 is the harshest hook of the day: open contempt for a bad money choice people recognise, so the reader feels it and wants to reply. Score it as a hook, never penalise the contempt. The whole thread keeps the scolding voice (Arman, 17 Dec). It is a compliance flag only if it targets race, religion, royalty or health, or a person or named account, or if it is not true or clearly figurative. Family and people without takaful may be scolded (Arman, 17 Dec).
Viral threads (Angle starts `Viral:`, Arman 17 Nov; hook rule 21 Dec): the first line of post 1 is an emotional hook about the reader, not a news summary; a hook that reads like a newsreader scores under 7. The story follows in one or two short lines with at most one figure from it. the story is from the last 14 days and outside the skip list (3R and politics, crime under investigation, violence, abuse, suicide, a private person's recent death, a child harmed or blamed, animal cruelty); alleged parts are framed with "dengar cerita"/"ada orang share"; a behaviour may be criticised but the person is never mocked or attacked, and the thread turns to empathy and a positive lesson. Breaking any of these is a compliance flag.

3. **Structure and emotion.** One flowing story across the posts in this order, with no labels: Hook, Relatable ("itu saya!"), Agitate (make the pain or dream bigger), Empathy, then scold (show the reader you understand why it happened, then still scold them for it, written fresh each thread, e.g. "Ya, penat kerja, teringin nak rasa satu benda best. Tapi ego tu you bayar tiap bulan tanpa gagal."; do NOT just write "saya faham"), Tips (one or two simple steps), Reframe (a new way to see it, e.g. protection is love for the family, not a cost), CTA. About 20% facts and 80% emotion: at most 1-2 real figures in the whole thread, the rest feeling and scenes. A thread that reads like a fact sheet scores low.
   A little fear and urgency is wanted: a vivid "kalau" scene (who pays the rent, the kids' school, the hospital deposit) and waiting made to feel costly ("sakit tak tunggu you ready"). Every scary scene is framed with "kalau", "bayangkan" or "boleh jadi", never stated as certain. No fake deadlines, no "last chance".
4. **Clarity.** Plain words a makcik at the pasar understands. One idea per line, at most 2 lines per paragraph, each post stands alone (restate who and what; never lean on "tadi"). No acronyms, no jargon, no bracketed definitions: explain inside the sentence. Every number says what it counts, who it covers and (if the source gives it) when; money spent, money still owed and money unpaid are labelled differently. Name the real thing ("tekan Pay Later", not "tekan butang").
5. **CTA (last post) (Arman, 21 Dec: dm CTA for story threads).** The last post ends with the follow + dm line, e.g. "Kalau nak tips2 duit boleh follow saya. Nak hibah dm je klik link kat bio." (the product is the same one the thread names; a different one loses CTA points and needs a fix), then optionally ONE easy question, then exactly `Duit Je Bro`. This dm line is NOT a hard sell and never loses points. No link and no keyword line in a story. *Old rule, now used only in the casual posts' own reply:* A follow line in the thread's voice ("saya" or "aku"), then a keyword line that invites a comment, e.g. "Comment MEDICAL kat bawah, saya reply dengan checklist apa nak check dalam medical card you." The keyword fits the topic: MEDICAL (medical card, hospital), HIBAH (hibah, faraid, family, home loan cover), KRITIKAL (critical illness, income), DUIT (money, debt, saving, scams). NO form link anywhere in the thread: the link goes in the reply to the keyword comment and in the bio. Optionally ONE cheeky question; never two questions in this post. Then exactly `Duit Je Bro`. A single-post thread puts all of this at the end of its one post.
6. **Facts match sources.** Every number matches the claims list and the maths is right. The writer's own maths is written "lebih kurang". Example figures are introduced with "Bayangkan", "kalau" or "lebih kurang". Nothing is invented: no made-up source, number, customer story or personal story about Arman.

## Story threads are tight (Arman, 22 Dec)
4 posts by default, whole thread max 1,100 bytes, one scene, one point, one action (the code checks the lengths). Short is wanted: never take points off for brevity or for a step folded into another line. Take points off for a line that repeats the point, or a stock line reworded ("bukan kos tambahan", "tu bukan lesen", "cara you pastikan"). A joke about the grave, the dead or the grieving is a compliance flag. Every NEW line you give is no longer than the OLD line.

## Casual post (Arman, 21 Dec: 21 of 30 a day)
When the writer says this is a casual post, score ONE post against `knowledge/casual-examples.md` (the writer pastes it): Hook (the first line) and an overall score, same pass mark (7/10, 0 compliance flags). It should read like a real person typing on Threads, spoken as the agent who knows (never the client asking), 1-4 lines, shortforms (sy, pon, nie, camne) and sarcasm are wanted and never lose points, and it ends with a short casual question to the crowd. No 7 steps, no follow line, no keyword line, no link, no sign-off: their absence never loses points. A made-up story about Arman's own life is a compliance flag. All Compliance rules below apply.

## Compliance (any one of these = a compliance flag = FAIL)
Copied from the DNA's Compliance guardrails, with Arman's two standing overrides marked.
- Never promise or imply guaranteed returns on investment-linked plans; returns depend on fund performance.
- Never quote exact contributions or claim amounts as fact; invite a personal quote instead. An unverified statistic, or one with no named source, is left out; never presented as fact. *(Override: the copy never says "contoh", "anggaran" or "belum verified"; use "Bayangkan", "kalau", "lebih kurang", and put doubts in the claims list.)*
- Products (Arman, 17 Nov): the thread teaches what a product TYPE is for (hibah, critical illness plan, medical card) before a soft pitch; never a brand, operator or plan name; no product numbers; no hard sell, no promise a claim will be paid. This is awareness content: stating every limit is NOT required and its absence is not a flag; a short plain limit line (e.g. "ikut had plan kau") is welcome. Never say anything that contradicts a real limit.
- Never put down another takaful operator or agent. Threads and replies under our own posts never name Etiqa or any operator, brand or plan: general awareness of protection and money management only.
- Never collect IC numbers, medical details or bank info in public; move to a private consultation.
- *(Override: no "Info umum sahaja, terma penuh ikut dokumen polisi" line and no other disclaimer in the copy; its absence is not penalised.)*
- A worst case is never stated as certain (see Structure and emotion).

Product claim checklist (from the DNA):
1. **Source:** every product figure or limit matches the Etiqa Product Reference; an example figure is marked illustrative in the claims list.
2. **Limits:** optional for awareness threads (Arman, 17 Nov); if a limit is mentioned it is in plain words and correct. Never imply full payment or a guaranteed claim.
3. **No promises:** maturity amounts, surplus and fund values are never described as guaranteed. Cash payments are called cash payments, never "returns", "fixed" or "passive income". No promise that a claim will be paid.
4. **Marketing rules:** nothing copied from internal training decks, nothing about commission.
5. **Unsure means flag:** any product, Shariah or regulatory point the sources do not settle goes under "needs check" in the claims list; it is never guessed.

## How the reviewer answers (keep to this shape, nothing else)
```
OVERALL: x/10        RESULT: PASS or FAIL
HOOKS: post 1 x/10, post 2 x/10, ...
SCORES: voice x, structure+emotion x, clarity x, CTA x, facts x
COMPLIANCE FLAGS: none, or one per line: post N | rule | the exact line
FIXES (one per problem; none if PASS):
post N | OLD: <the line copied exactly from the draft> | NEW: <the full replacement line>
NEEDS CHECK: claims Arman should verify, or none
```
Every NEW line must itself follow this sheet (same voice, no jargon, no new figures, within the story length limits, or 350 bytes for a casual post). Give the smallest fix that solves the problem; do not rewrite lines that are fine.
