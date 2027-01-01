// Runs against a fake Threads server; never touches the real account.
import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

const calls = [];
let n = 0;
const server = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    const url = new URL(req.url, "http://x");
    const params = Object.fromEntries(new URLSearchParams(body || url.search));
    calls.push({ method: req.method, path: url.pathname, params, auth: req.headers.authorization });
    res.setHeader("content-type", "application/json");
    if (url.pathname.endsWith("/me/threads") && req.method === "POST") return res.end(JSON.stringify({ id: `c${++n}` }));
    if (url.pathname.endsWith("/threads_publish")) return res.end(JSON.stringify({ id: `m${params.creation_id.slice(1)}` }));
    if (url.pathname.match(/\/v1\.0\/m\d+$/)) {
      const id = url.pathname.split("/").pop();
      return res.end(JSON.stringify({ id, permalink: `https://threads.com/p/${id}` }));
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ error: { message: "nope" } }));
  });
});
await new Promise((r) => server.listen(0, r));
process.env.THREADS_HOST = `http://127.0.0.1:${server.address().port}`;
process.env.THREADS_PUBLISH_WAIT_MS = "0";
process.env.THREADS_TOKEN = "test-token";
process.env.THREADS_DIRECT = "1"; // the fake server is local: never go through a proxy
const T = await import("../src/threads.mjs");

test("publishThread chains each post as a reply to the previous one", async () => {
  const r = await T.publishThread(["one", "two", "three"], { replyControl: "everyone" });
  assert.equal(r.posts.length, 3);
  const creates = calls.filter((c) => c.path.endsWith("/me/threads"));
  assert.equal(creates[0].params.reply_to_id, undefined);
  assert.equal(creates[0].params.reply_control, "everyone");
  assert.equal(creates[1].params.reply_to_id, r.posts[0].id);
  assert.equal(creates[2].params.reply_to_id, r.posts[1].id);
  assert.equal(creates[1].params.reply_control, undefined);
  assert.ok(calls.every((c) => c.auth === "Bearer test-token"));
});

test("checkPosts rejects posts over 500 bytes, counting emoji as bytes", () => {
  assert.deepEqual(T.checkPosts(["ok"]), []);
  assert.equal(T.checkPosts(["a".repeat(501)]).length, 1);
  assert.equal(T.checkPosts(["😳".repeat(126)]).length, 1); // 126 x 4 bytes = 504
  assert.equal(T.checkPosts([""]).length, 1);
});

test("API errors surface Meta's message", async () => {
  await assert.rejects(() => T.insights("zzz"), /404: nope/);
});

const { checkThread, figures, emojiCount } = await import("../src/checks.mjs");
const good = [
  "Kalau you TAKDE esok, siapa bayar sewa rumah? 😬\n\nGaji masuk, bil keluar. Itu rutin you tiap bulan kan?",
  "Bayangkan anak you tanya kenapa kena pindah rumah.\n\nBukan sebab you tak sayang. Sebab takde siapa ganti gaji you.",
  "Saya faham, bulan-bulan pun dah ketat.\n\nMula dengan satu benda je: tulis semua bil tetap you.",
  "Protection ni bukan kos.\n\nIni cara you cakap sayang kat family, walaupun you dah takde.",
  "Follow saya untuk tip duit macam ni.\n\nduitjebro.com.my/?src=threads\n\nFamily you tahu tak nak buat apa kalau jadi apa-apa? 😅\n\nDuit Je Bro",
];

test("checkThread passes a clean thread", () => {
  assert.deepEqual(checkThread(good), []);
});

test("checkThread catches voice, brand, jargon, labels and stiff words", () => {
  const bad = (text) => checkThread([text, ...good.slice(1)]).join(" | ");
  assert.match(bad("Kitorang faham."), /saya/);
  assert.match(bad("Aku dah cakap."), /voice: mixes/);
  assert.deepEqual(checkThread(["Kau dah cakap. Aku pun.", "Gaji kau habis?", "Korang pernah?", "Follow aku.\n\nduitjebro.com.my/?src=threads\n\nDuit Je Bro"]), []);
  assert.match(bad("Etiqa ada plan."), /never name/);
  assert.match(bad("Plan AIA pun sama."), /never name/);
  assert.match(bad("Ada deductible RM500."), /jargon/);
  assert.match(bad("Check waiting period dulu."), /jargon/);
  assert.match(bad("Hook: Gaji you habis?"), /section label/);
  assert.match(bad("Nanti gaji you jadi separuh."), /kalau/);
  assert.match(bad("Sekitar 3 bulan je."), /stiff/);
  assert.match(bad("Info umum sahaja."), /disclaimer/);
  assert.match(bad("Nak bayar sifar bila masuk wad."), /baku/);
  assert.match(bad("Ini tidak adil."), /baku/);
  assert.match(bad("Ansuran kereta kau RM1,100."), /monthly/);
  assert.equal(checkThread(["Nanti kalau gaji you jadi separuh, macam mana?", ...good.slice(1)]).length, 0);
});

test("checkThread caps figures at 2 and emojis at 3 per post", () => {
  assert.deepEqual(figures(["Gaji RM3,000, sewa RM800.", "Gaji RM3,000 tu 48% je. 3 anak, 6 bulan."]), ["rm3,000", "rm800", "48%"]);
  assert.match(checkThread(["Gaji RM3,000, sewa RM800, 48% orang.", ...good.slice(1)]).join(), /3 different money\/percent figures/);
  assert.deepEqual(figures(["Isi form 30 saat je."]), []); // "form 30" is not RM30
  assert.equal(emojiCount("👉🏻 ok 😬😅"), 3);
  assert.match(checkThread(["Wei 😬😅💀🔥", ...good.slice(1)]).join(), /4 emojis/);
  assert.equal(emojiCount("RM80 je, 3 hari 1 minggu"), 0); assert.equal(emojiCount("🇲🇾 1️⃣"), 2);
});

test("no emoji in any post (Arman, 24 Dec)", () => {
  const cfg = JSON.parse(readFileSync(new URL("../config.json", import.meta.url), "utf8")).thread;
  const q = "Gaji masuk 25hb, 28hb dah tinggal RM80. Macam mana korang survive eh?";
  for (const o of [{ style: "casual" }, { style: "casual", funny: true }]) {
    assert.deepEqual(checkThread([q], cfg, o), []);
    assert.match(checkThread([q + " 😅"], cfg, o).join(), /no emoji/);
  }
  assert.match(checkThread(["Hebat 🤡", "a", "b", "c"], cfg, { style: "story" }).join(), /post 1: has 1 emojis: remove them/);
  assert.equal(emojiCount(cfg.casual.keywordReply + cfg.dmLine), 0);
});

test("checkThread enforces post count, CTA link line and sign-off", () => {
  assert.match(checkThread(good.slice(0, 3)).join(), /needs 1, or 4-5/);
  const noTag = [...good.slice(0, 4), good[4].replace("/?src=threads", "")];
  assert.match(checkThread(noTag).join(" | "), /must be exactly/);
  const noSign = [...good.slice(0, 4), good[4].replace("\n\nDuit Je Bro", "")];
  assert.match(checkThread(noSign).join(), /must end with exactly/);
});

test("checkThread allows a single post and enforces the keyword CTA", () => {
  const cfg = { ctaMode: "keyword", ctaKeywords: { MEDICAL: "", HIBAH: "" } };
  const single = "Medical card you cover sampai BERAPA sebenarnya? 😬\n\nRamai tak pernah check had setahun dia.\n\nFollow saya untuk tip duit macam ni.\nComment MEDICAL kat bawah, saya reply dengan checklist.\n\nDuit Je Bro";
  assert.deepEqual(checkThread([single], cfg), []);
  assert.match(checkThread([single.replace("Comment MEDICAL", "Tulis apa-apa")], cfg).join(), /keyword CTA/);
  assert.match(checkThread([single + "\nduitjebro.com.my/?src=threads"], cfg).join(" | "), /no form link/);
  assert.match(checkThread(["a", "b"], cfg).join(), /needs 1, or 4-5/);
});

const S = await import("../src/slots.mjs");
test("slot markers are invisible and readable", () => {
  const m = S.markFor({ provocative: true, single: true });
  assert.deepEqual(S.readMark("Hook line" + m), { provocative: true, single: true });
  assert.equal(S.readMark("Arman's own post"), null);
});

test("decide follows the slots from Threads posts", () => {
  const thread = { postingSlots: ["08:00", "12:30", "20:30"], threadsPerDay: 3, minMinutesBetweenThreads: 120, provocativeWindows: ["08:00", "20:30"], singlePostEvery: 2 };
  const at = (myt) => new Date(Date.parse(myt.replace(" ", "T") + ":00+08:00"));
  const bot = (myt, o) => ({ id: myt, timestamp: at(myt).toISOString(), text: "x" + S.markFor(o) });
  // 07:45: nothing due yet
  assert.equal(S.decide({ posts: [], now: at("2026-12-16 07:45"), thread }).post, false);
  // 08:15: first slot, provocative, multi
  let d = S.decide({ posts: [{ id: "a", timestamp: at("2026-12-16 07:50").toISOString(), text: "Arman's own post" }], now: at("2026-12-16 08:15"), thread });
  assert.equal(d.post, true); assert.equal(d.slot, "08:00"); assert.equal(d.provocative, true); assert.equal(d.single, false);
  // 12:15: first done, noon slot not due yet
  d = S.decide({ posts: [bot("2026-12-16 08:16", { provocative: true })], now: at("2026-12-16 12:15"), thread });
  assert.equal(d.post, false); assert.match(d.reason, /12:30/);
  // 12:35: noon slot, viral, single, not provocative
  d = S.decide({ posts: [bot("2026-12-16 08:16", { provocative: true })], now: at("2026-12-16 12:35"), thread });
  assert.equal(d.post, true); assert.equal(d.viral, true); assert.equal(d.single, true); assert.equal(d.provocative, false);
  // 20:16: two done, evening slot not due -> no post (the 12 Dec bug)
  d = S.decide({ posts: [bot("2026-12-16 08:16", {}), bot("2026-12-16 12:36", { single: true })], now: at("2026-12-16 20:16"), thread });
  assert.equal(d.post, false);
  // yesterday's posts never count
  d = S.decide({ posts: [bot("2026-12-15 20:36", {})], now: at("2026-12-16 08:10"), thread });
  assert.equal(d.post, true); assert.equal(d.postedToday, 0);
  // legacy (unmarked) bot post counted by id
  d = S.decide({ posts: [{ id: "L1", timestamp: at("2026-12-16 08:16").toISOString(), text: "old" }], now: at("2026-12-16 09:00"), thread, legacyIds: ["L1"] });
  assert.equal(d.post, false); assert.equal(d.postedToday, 1);
});

test("slot-check: 15 a day from config, one per hour, :30 run is only a back-up", async () => {
  const S = await import("../src/slots.mjs");
  const { thread } = JSON.parse(readFileSync(new URL("../config.json", import.meta.url), "utf8"));
  const at = (t) => new Date(Date.parse(`2026-12-20T${t}:00+08:00`)); // before the style test and the 2027 daily mix
  const bots = (n) => thread.postingSlots.slice(0, n).map((t) => ({ id: t, timestamp: new Date(at(t).getTime() + 12 * 60000).toISOString(), text: "x" + S.markFor({}) }));
  const run = (n, t) => S.decide({ posts: bots(n), now: at(t), thread });
  assert.equal(thread.postingSlots.length, 15); assert.equal(thread.threadsPerDay, 15);
  const seen = thread.postingSlots.map((slot, n) => run(n, slot.replace(":00", ":08")));
  assert.ok(seen.every((d, n) => d.post && d.slot === thread.postingSlots[n]));
  const stories = seen.filter((d) => d.style === "story");
  assert.equal(stories.length, 6); assert.equal(seen.filter((d) => d.funny).length, 3);
  assert.equal(stories.filter((d) => d.provocative).length, 5);
  assert.deepEqual(seen.filter((d) => d.viral).map((d) => d.slot), ["12:00"]);
  // protection and money are even, funny posts aside
  const rest = seen.filter((d) => !d.funny);
  assert.equal(rest.filter((d) => d.pillar === "protection").length, 6);
  assert.equal(rest.filter((d) => d.pillar === "money").length, 6);
  // the :30 run skips when the hour is filled, and nothing goes out after the 15th
  assert.equal(run(1, "07:33").post, false); assert.equal(run(15, "21:33").post, false);
  // a slot missed at :00 is picked up at :30
  assert.equal(run(1, "08:33").slot, "08:00");
  // a failed joke becomes a normal casual post at :30 and never blocks the next slot
  assert.equal(run(2, "09:08").funny, true);
  const retry = run(2, "09:33");
  assert.equal(retry.post, true); assert.equal(retry.slot, "09:00"); assert.equal(retry.style, "casual");
  assert.equal(retry.funny, false); assert.equal(retry.punchline, false);
  assert.equal(run(3, "10:08").slot, "10:00");
});

test("casual posts: one short post ending in a question, no CTA or sign-off", () => {
  const cfg = JSON.parse(readFileSync(new URL("../config.json", import.meta.url), "utf8")).thread;
  const ok = "Gaji masuk 25hb, 28hb dah tinggal RM80. Takpe, Pay Later kan ada\nMacam mana korang survive eh?";
  assert.deepEqual(checkThread([ok], cfg, { style: "casual" }), []);
  const ex = readFileSync(new URL("../knowledge/casual-examples.md", import.meta.url), "utf8")
    .split("\n").filter((l) => /^\d+\. \*[^*]+\*: /.test(l)).map((l) => l.replace(/^\d+\. \*[^*]+\*: /, "").replace(/ \/ /g, "\n"));
  assert.equal(ex.length, 14);
  for (const t of ex) assert.deepEqual(checkThread([t], cfg, { style: "casual" }), [], t);
  assert.match(checkThread([ok + "\nDuit Je Bro"], cfg, { style: "casual" }).join(), /no sign-off|question/);
  assert.match(checkThread([ok.replace(" eh?", ".")], cfg, { style: "casual" }).join(), /question/);
  assert.match(checkThread([ok + " Comment DUIT kat bawah?"], cfg, { style: "casual" }).join(), /keyword/);
  assert.match(checkThread([ok, ok], cfg, { style: "casual" }).join(), /ONE post/);
});

test("funny casual posts: 3 of 9, product-free, may end on the joke only in a punchline slot", async () => {
  const S = await import("../src/slots.mjs");
  const cfg = JSON.parse(readFileSync(new URL("../config.json", import.meta.url), "utf8")).thread;
  const casual = cfg.postingSlots.filter((s) => !cfg.storySlots.includes(s));
  assert.equal(cfg.funnySlots.length, 3); assert.ok(cfg.funnySlots.every((s) => casual.includes(s)));
  assert.equal(cfg.punchlineSlots.length, 1); assert.ok(cfg.punchlineSlots.every((s) => cfg.funnySlots.includes(s)));
  const at = (t) => new Date(Date.parse(`2026-12-23T${t}:00+08:00`));
  const seen = cfg.postingSlots.map((slot, n) => {
    const posts = cfg.postingSlots.slice(0, n).map((t) => ({ id: t, timestamp: at(t).toISOString(), text: "x" + S.markFor({}) }));
    return S.decide({ posts, now: at(slot), thread: cfg });
  });
  assert.deepEqual(seen.filter((d) => d.funny).map((d) => d.slot), cfg.funnySlots);
  assert.deepEqual(seen.filter((d) => d.punchline).map((d) => d.slot), cfg.punchlineSlots);
  const chk = (t, o) => checkThread([t], cfg, { style: "casual", funny: true, ...o }).join(" | ");
  const ex = readFileSync(new URL("../knowledge/casual-examples.md", import.meta.url), "utf8")
    .split("\n").filter((l) => /^F\d+\. /.test(l)).map((l) => l.replace(/^F\d+\. /, "").replace(/ \/ /g, "\n"));
  assert.equal(ex.length, 3);
  assert.equal(chk(ex[0]), ""); assert.equal(chk(ex[1]), ""); assert.equal(chk(ex[2], { punchline: true }), "");
  assert.match(chk(ex[2]), /question/);
  assert.match(chk("Medical card pon sy bayar guna Pay Later. Korang?"), /no takaful/);
  assert.equal(chk("Rider berhenti rehat pon sy tahu. Korang refresh berapa kali?"), "");
});

test("story threads end with the dm CTA and sign-off", () => {
  const cfg = JSON.parse(readFileSync(new URL("../config.json", import.meta.url), "utf8")).thread;
  const stories = JSON.parse(readFileSync(new URL("./fixtures/stories.json", import.meta.url), "utf8"));
  for (const s of stories) assert.deepEqual(checkThread(s, cfg, { style: "story" }), [], s[0]);
  const story = stories[1];
  const noDm = [...story.slice(0, 3), story[3].replace("Nak hibah dm je klik link kat bio.", "")];
  assert.match(checkThread(noDm, cfg, { style: "story" }).join(), /dm line/);
  assert.match(checkThread([story[0]], cfg, { style: "story" }).join(), /story thread has/);
});

test("story threads stay tight and worn lines are blocked", () => {
  const cfg = JSON.parse(readFileSync(new URL("../config.json", import.meta.url), "utf8")).thread;
  const story = JSON.parse(readFileSync(new URL("./fixtures/stories.json", import.meta.url), "utf8"))[0];
  const chk = (s) => checkThread(s, cfg, { style: "story" }).join(" | ");
  assert.match(chk([story[0] + " la".repeat(60), ...story.slice(1)]), /post 1: is \d+ bytes \(max 240\)/);
  assert.match(chk([story[0], story[1] + " la".repeat(40), ...story.slice(2)]), /max 320.*in total \(max 1100\)/);
  assert.match(chk([story[0], "Tapi tu bukan lesen, bro.", ...story.slice(2)]), /worn line "bukan lesen"/);
  assert.match(chk(["Kunci dah dapat. Memang best... tapi", ...story.slice(1)]), /worn line/);
  assert.match(checkThread(["Hebat sangat la tu\nKorang ok ke?"], cfg, { style: "casual" }).join(), /worn line/);
});

test("nothing goes under an approved joke", async () => {
  const { isApprovedJoke, markFor } = await import("../src/slots.mjs");
  const { jokes } = JSON.parse(readFileSync(new URL("../knowledge/approved-jokes.json", import.meta.url), "utf8"));
  for (const j of jokes) assert.equal(isApprovedJoke(jokes, j.text + markFor({ single: true })), true, j.id);
  assert.equal(isApprovedJoke(jokes, "Gaji masuk 25hb, 28hb dah tinggal RM80. Korang camne eh?"), false);
});

test("topic tag goes on the root post only", async () => {
  calls.length = 0;
  await T.publishThread(["root", "two"], { topicTag: "Takaful" });
  const creates = calls.filter((c) => c.path.endsWith("/me/threads"));
  assert.equal(creates[0].params.topic_tag, "Takaful");
  assert.equal(creates[1].params.topic_tag, undefined);
});

test("automatic replies: only comments under our own posts, within the limits (Arman, 24 Dec)", async () => {
  const { ownReplyProblems, repliesToOthersToday } = await import("../src/own-replies.mjs");
  const now = new Date("2026-12-24T12:00:00Z");
  const engage = { mode: "own-posts", maxOwnRepliesPerDay: 10, maxRepliesPerPersonPerDay: 2, maxCommentAgeHours: 48 };
  const comment = { username: "ali", text: "Betul tu, aku pon sama", timestamp: "2026-12-24T10:00:00Z", root_post: { id: "R1" } };
  const base = { comment, text: "Sama la kita, berapa lama dah camtu?", rootIds: ["R1"], sentToday: 0, account: "duit.jebro", engage, now };
  const bad = (o) => ownReplyProblems({ ...base, ...o }).join("; ");
  assert.equal(bad({}), "");
  assert.match(bad({ engage: { ...engage, mode: "draft" } }), /are off/);
  assert.match(bad({ comment: { ...comment, root_post: { id: "X" } } }), /own recent posts/);
  assert.match(bad({ comment: { ...comment, root_post: undefined } }), /own recent posts/);
  assert.match(bad({ comment: { ...comment, username: "duit.jebro" } }), /our own post/);
  assert.match(bad({ comment: { ...comment, text: "Pinjaman berlesen: https://nimb.my/x ad" } }), /ad/);
  assert.match(bad({ comment: { ...comment, timestamp: "2026-12-21T10:00:00Z" } }), /older/);
  assert.match(bad({ children: [{ username: "duit.jebro" }] }), /already answered/);
  assert.match(bad({ sentToday: 10 }), /max 10/);
  assert.match(bad({ sentToPerson: 2 }), /max 2/);
  assert.match(bad({ text: "Terima kasih 🙏" }), /emoji/);
  // Chains and keyword replies answer ourselves; yesterday and strangers' threads do not count either.
  const r = (id, to, root, timestamp = "2026-12-24T09:00:00Z") => ({ id, timestamp, replied_to: { id: to }, root_post: { id: root } });
  const mine = [r("a", "R1", "R1"), r("b", "a", "R1"), r("c", "C1", "R1"), r("d", "C2", "OTHER"), r("e", "C3", "R1", "2026-12-23T09:00:00Z")];
  assert.deepEqual(repliesToOthersToday({ mine, rootIds: ["R1"], now }).map((x) => x.id), ["c"]);
});

test("replies on other people's posts: off by default, few, no link, never repeated (Arman, 24 Dec)", async () => {
  const { repliesOnOthers, strangerReplyProblems } = await import("../src/stranger-replies.mjs");
  const cfg = JSON.parse(readFileSync(new URL("../config.json", import.meta.url), "utf8")).engage;
  assert.ok(cfg.maxStrangerRepliesPerDay <= 5);
  const now = new Date("2026-12-24T06:00:00Z"); // 2pm Malaysia
  const engage = { ...cfg, joinOthersPosts: true };
  const post = { id: "P1", username: "siti", timestamp: "2026-12-24T04:00:00Z" };
  const base = { post, text: "Check dulu had setahun dia. Saya agent Etiqa, so tu pandangan saya. Dah ada card company?", account: "duit.jebro", engage, now };
  const bad = (o) => strangerReplyProblems({ ...base, ...o }).join("; ");
  const r = (id, minutes, text = "", root = `X${id}`) => ({ id, text, timestamp: new Date(now - minutes * 6e4).toISOString(), root_post: { id: root }, replied_to: { id: root } });
  assert.equal(bad({}), "");
  assert.match(bad({ engage: { ...engage, joinOthersPosts: false } }), /switched off/);
  assert.match(bad({ engage: {} }), /switched off/);
  assert.match(bad({ post: { ...post, username: "duit.jebro" } }), /our own post/);
  assert.match(bad({ post: { ...post, username: undefined } }), /who wrote/);
  assert.match(bad({ post: { ...post, timestamp: "2026-12-23T04:00:00Z" } }), /older/);
  assert.match(bad({ post: { ...post, timestamp: undefined } }), /older/);
  assert.match(bad({ now: new Date("2026-12-24T15:00:00Z") }), /outside/);
  assert.match(bad({ onOthers: [1, 2, 3, 4, 5].map((i) => r(`${i}`, i * 70)) }), /max 5/);
  assert.match(bad({ onOthers: [r("a", 20), r("b", 40)] }), /last hour/);
  assert.match(bad({ onOthers: [r("a", 2)] }), /less than 5 minutes/);
  assert.match(bad({ onOthers: [r("a", 3000, "", "P1")] }), /already replied on this post/);
  assert.match(bad({ repliedToUsers: ["siti"] }), /this person/);
  assert.match(bad({ text: "Isi form ni duitjebro.com.my/?src=threads" }), /no link/);
  assert.match(bad({ text: "Boleh check dulu bro 🙏" }), /emoji/);
  assert.match(bad({ text: "Medical card ada had setahun, check dulu." }), /does not say/);
  assert.match(bad({ onOthers: [r("a", 3000, "Betul. Check dulu had setahun dia!")] }), /repeats a line/);
  const mine = [r("a", 5, "", "R1"), r("b", 5, "", "OTHER"), { ...r("c", 5, "", "OTHER"), replied_to: { id: "b" } }];
  assert.deepEqual(repliesOnOthers({ mine, rootIds: ["R1"] }).map((x) => x.id), ["b"]);
});

test.after(() => server.close());
