// Mechanical checks for a Duit Je Bro thread (Job 1). Pure functions, no network.
// These run BEFORE the reviewer so the reviewer only judges what needs judgment
// (hooks, emotion, compliance). Rules come from knowledge/review-sheet.md.

const MAX_BYTES = 500;

// [pattern, what is wrong + what to write instead]
const BANNED = [
  [/\b(kitorang|kitaorang|kami)\b/i, 'writer says "saya", never kitorang/kami'],
  [/\bcontoh\b/i, '"contoh" (use Bayangkan / kalau / lebih kurang)'],
  [/info umum|angka bayangan|bukan angka rasmi|terma penuh|dokumen polisi|bukan nasihat/i, "disclaimer line"],
  [/\bpremium\b/i, '"premium" (use caruman)'],
  [/\b(dilaporkan|bermula|sekitar)\b/i, 'stiff news word (use "news ada cakap", "start", "lebih kurang")'],
  // Baku words (Arman, 22 Nov): say it the way people talk.
  [/\bsifar\b/i, 'baku "sifar" (say "tak bayar langsung", "free", "kosong")'],
  [/\bpercuma\b/i, 'baku "percuma" (say "free")'],
  [/\bansuran\b/i, 'baku "ansuran" (say "monthly", e.g. "monthly kereta RM1,100")'],
  [/\btidak\b/i, 'baku "tidak" (say "tak")'],
  [/\b(adalah|sekiranya|oleh itu|manakala|tersebut|walau bagaimanapun|bagaimanapun|justeru)\b/i, "baku word (say it like you talk at the mamak)"],
  [/\bpay\s?later\b/, '"Pay Later" is two words with capitals'],
  [/\bPayLater\b/i, '"Pay Later" is two words'],
];

// Threads never name an operator, brand or plan.
const BRANDS = [
  /\betiqa\b/i, /\bAIA\b/, /\bprudential\b/i, /\bpru\s?bsn\b/i, /\bgreat eastern\b/i, /\ballianz\b/i,
  /\bzurich\b/i, /\btakaful ikhlas\b/i, /\bsyarikat takaful\b/i, /\bmanulife\b/i, /\btokio marine\b/i,
  /\bammetlife\b/i, /\bFWD\b/, /\bsun life\b/i, /\bgenerali\b/i, /\bMSIG\b/, /\bAXA\b/, /\btune protect\b/i,
];

// Finance jargon a makcik at the pasar would not understand, with the plain way to say it.
const JARGON = [
  [/\bco-?(takaful|payment|insurance|insurans)\b/i, "bahagian bil yang you kena bayar sendiri"],
  [/\bdeductible\b/i, "bahagian bil yang you kena bayar sendiri"],
  [/\bsum (covered|assured|insured)\b/i, "jumlah duit yang family dapat"],
  [/\bnominee\b/i, "orang yang you namakan untuk terima duit"],
  [/\b(beneficiary|benefisiari)\b/i, "orang yang terima duit"],
  [/\b(mortality|morbidity|underwriting|liquidity|kecairan|portfolio|annuity|anuiti)\b/i, "say it in everyday words"],
  [/\binvestment[- ]linked\b/i, "plan yang ada simpanan sekali"],
  [/\brider\b/i, "tambahan pada plan"],
  [/\b(waiting period|tempoh menunggu)\b/i, "kena tunggu beberapa bulan dulu baru boleh claim"],
  [/\b(exclusions?|pengecualian)\b/i, "ada benda yang dia tak tanggung"],
  [/\bpre-?existing\b/i, "penyakit yang dah ada sebelum ambil plan"],
  [/\b(surrender value|cash value|nilai tunai)\b/i, "duit yang dapat balik kalau berhenti awal"],
  [/\b(tabarru'?|wakalah|mudharabah)\b/i, "say it in everyday words"],
  [/\bitemi[sz]ed\b/i, "bil yang ada senarai satu-satu"],
  [/\bmark-?up\b/i, "harga dinaikkan"],
  [/\b(ILP|TPD|PAC|MHIT|CI)\b/, "no acronyms: say it in plain words"],
  [/\bBNPL\b/, "Pay Later"],
];

const LABEL = /^\s*(hook|relatable|agitate|empathy|tips?|reframe|cta|step\s*\d+|post\s*\d+)\s*[:：-]/i;

// Money amounts, percentages and big counts. Small everyday counts ("3 anak", "6 bulan") are not figures.
const FIGURE = /\bRM\s?\d[\d.,]*(?:\s?(?:k|ribu|juta|bilion|billion)\b)?|\d[\d.,]*\s?(?:%|peratus\b)|\d[\d.,]*\s?(?:ribu|juta|bilion|billion)\b|\b\d{1,3}(?:,\d{3})+\b/gi;

export const postLength = (text) => Buffer.byteLength(text, "utf8");

export function figures(posts) {
  const found = new Set();
  for (const t of posts) {
    for (const m of t.match(FIGURE) || []) found.add(m.toLowerCase().replace(/\s+/g, "").replace(/[.,]+$/, ""));
  }
  return [...found];
}

export function emojiCount(text) {
  const seg = new Intl.Segmenter("en", { granularity: "grapheme" });
  let n = 0;
  for (const { segment } of seg.segment(text)) if (/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u.test(segment)) n++;
  return n;
}

// Per-post word and format rules shared by story threads and casual posts.
function postProblems(t, i, say, { maxBytes = MAX_BYTES, maxEmojis = 3, ctaLink, allowRider = false } = {}) {
  if (!t || !t.trim()) return say(i, "is empty");
  if (postLength(t) > maxBytes) say(i, `is ${postLength(t)} bytes (max ${maxBytes})`);
  for (const [re, why] of BANNED) if (re.test(t)) say(i, `"${t.match(re)[0]}" - ${why}`);
  for (const re of BRANDS) if (re.test(t)) say(i, `"${t.match(re)[0]}" - threads never name an operator, brand or plan`);
  for (const [re, plain] of JARGON) if (re.test(t) && !(allowRider && /rider/.test(re.source))) say(i, `jargon "${t.match(re)[0]}" - say: ${plain}`);
  const lines = t.split("\n");
  for (const line of lines) if (LABEL.test(line)) say(i, `section label "${line.trim().slice(0, 30)}" - no labels, one flowing story`);
  const first = lines.find((l) => l.trim()) || "";
  if (/^\s*nanti\b/i.test(first) && !/\bkalau\b/i.test(first)) say(i, 'opener "Nanti ..." needs "kalau" (never a worst case as certain)');
  const emojis = emojiCount(t);
  if (emojis > maxEmojis) say(i, maxEmojis ? `has ${emojis} emojis (max ${maxEmojis})` : `has ${emojis} emojis: remove them, no emoji in any post`);
  if (ctaLink) for (const m of t.match(/duitjebro\.(?:com\.my|netlify\.app)\S*/gi) || []) {
    if (m !== ctaLink) say(i, `link "${m}" must be exactly ${ctaLink}`);
  }
}

// Lines the bot leaned on until they went stale (Arman, 22 Dec 2026). List lives in config thread.wornLines.
function wornProblems(posts, wornLines = [], say) {
  const norm = (s) => s.toLowerCase().replace(/[.\u2026]+/g, ".").replace(/\s+/g, " ");
  posts.forEach((t, i) => {
    for (const w of wornLines) if (norm(t || "").includes(norm(w))) say(i, `worn line "${w}" - write a fresh one`);
  });
}

// One voice per thread (Arman, 17 Nov 2026): saya + you/korang, or aku + kau/korang. Never mixed.
function voiceProblem(posts) {
  const all = posts.join("\n");
  const akuKau = all.match(/\b(aku|kau)\b/i);
  const sayaYou = all.match(/\b(saya|sy|you)\b/i);
  if (akuKau && sayaYou) return `voice: mixes "${akuKau[0]}" with "${sayaYou[0]}" (one voice per thread: saya/sy + you/korang, or aku + kau/korang)`;
  return null;
}

// Casual post (Arman, 21 Dec: 9 of 15 a day since 24 Dec). One short post that sounds like a real person on
// Threads, spoken as the agent who knows, ending with a short question to the crowd. No follow line,
// no keyword line, no link, no sign-off: the keyword invite goes in the bot's own reply under it.
// Funny casual posts (3 a day since 24 Dec): shorter, no product word, "rider" is the delivery guy,
// and in a punchline slot the post may end on the joke instead of a question.
// Friend voice posts (style test, Arman 25 Dec): his own way of writing, warm and flowing, see knowledge/friend-voice.md.
function friendProblems(t) {
  const out = [];
  if (/\bpun\b/i.test(t)) out.push('friend voice: "pun" - write "pon"');
  if (/\bla\b/i.test(t)) out.push('friend voice: "la" - write "lah"');
  if (/\b(aku|kau)\b/i.test(t)) out.push("friend voice: writer saya/sy, reader you/korang (no aku/kau)");
  if (/\b(bodoh|bangang|tamak|pengecut|muka tebal|pandai betul|bijak betul|hebat betul)\b/i.test(t)) out.push(`friend voice: "${t.match(/\b(bodoh|bangang|tamak|pengecut|muka tebal|pandai betul|bijak betul|hebat betul)\b/i)[0]}" - no scolding or mocking`);
  // One short opening line is fine; a stack of clipped lines is the slogan style he rejected.
  const short = t.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter((s) => s && s.split(/\s+/).length <= 5);
  if (short.length > 1) out.push(`friend voice: ${short.length} clipped lines (${short.slice(0, 3).join(" | ")}) - join them into one flowing sentence`);
  return out;
}

export function checkCasual(posts, thread = {}, { funny = false, punchline = false, friend = false } = {}) {
  const { maxFigures = 2, signOff = "Duit Je Bro", casual = {} } = thread;
  const { maxEmojis = 2 } = casual;
  const maxBytes = (funny && thread.funny?.maxBytes) || (friend && thread.friend?.maxBytes) || casual.maxBytes || 350;
  const problems = [];
  const say = (i, msg) => problems.push(`post ${i + 1}: ${msg}`);
  if (posts.length !== 1) problems.push(`a casual post is ONE post (got ${posts.length})`);
  posts.forEach((t, i) => postProblems(t, i, say, { maxBytes, maxEmojis, allowRider: funny }));
  wornProblems(posts, thread.wornLines, say);
  const v = voiceProblem(posts); if (v) problems.push(v);
  const figs = figures(posts);
  if (figs.length > maxFigures) problems.push(`post has ${figs.length} money/percent figures (${figs.join(", ")}); max ${maxFigures}`);
  const t = posts[0] || "";
  const lines = t.split("\n").map((l) => l.trim()).filter(Boolean);
  const last = lines[lines.length - 1] || "";
  if (friend) problems.push(...friendProblems(t));
  if (funny && /\b(takaful|insurans?|insurance|medical card|hibah|sakit kritikal)\b/i.test(t)) problems.push("funny post is just a money joke: no takaful or product word");
  if (!(funny && punchline) && !/\?\s*(\p{Extended_Pictographic}\uFE0F?\s*)*$/u.test(last)) problems.push("casual post ends with a short question to the crowd (e.g. \"Macam mana korang survive eh?\")");
  if (lines.some((l) => l === signOff)) problems.push(`casual post has no sign-off ("${signOff}" is for story threads)`);
  if (/\bfollow\s+(saya|sy|aku)\b/i.test(t)) problems.push("casual post has no follow line");
  const words = Object.keys(thread.ctaKeywords || { MEDICAL: 1, HIBAH: 1, KRITIKAL: 1, DUIT: 1 });
  if (new RegExp(`\\bcomment\\s+["“']?(${words.join("|")})\\b`, "i").test(t)) problems.push("casual post has no keyword line: it goes in the bot's own reply under the post");
  if (/duitjebro\.(?:com\.my|netlify\.app)|https?:\/\//i.test(t)) problems.push("casual post has no link");
  if (/\bdm\b/i.test(t)) problems.push('casual post has no "dm" line');
  return problems;
}

// Targeted post (Arman, 1 Jan 2027, knowledge/target-posts.md): line 1 names one audience, a blank line
// after every line, "klik link kat bawah" and the link as the last line. Slot counts, closing days and booking counts are
// blocked because the bot cannot know them.
const MADE_UP = /\b(?:tinggal|lagi|untuk|dah)\s+\d+\s*(?:slot|orang)\b|\b\d+\s*(?:slot|orang)\s+(?:je|sahaja|lagi|book)|\b(?:booking|slot)\b[^.!?\n]*\btutup\b|\btutup\s+(?:isnin|selasa|rabu|khamis|jumaat|sabtu|ahad)\b|\blast (?:chance|day)\b|\bpeluang terakhir\b/i;
export function checkTarget(posts, thread = {}, { offer = false, product } = {}) {
  const { maxFigures = 2, signOff = "Duit Je Bro", casual = {}, target = {}, ctaLink = "duitjebro.com.my/?src=threads" } = thread;
  const problems = [];
  const say = (i, msg) => problems.push(`post ${i + 1}: ${msg}`);
  if (posts.length !== 1) problems.push(`a targeted post is ONE post (got ${posts.length})`);
  posts.forEach((t, i) => postProblems(t, i, say, { maxBytes: target.maxBytes || 490, maxEmojis: casual.maxEmojis ?? 0, ctaLink }));
  wornProblems(posts, thread.wornLines, say);
  const t = (posts[0] || "").trim();
  const lines = t.split(/\n\s*\n/).map((l) => l.trim());
  const first = lines[0] || "";
  if (/[^\n]\n(?!\s*\n)[^\n]/.test(t)) problems.push("put a blank line after every line (two lines are stuck together)");
  if (lines.length < 6 || lines.length > 12) problems.push(`targeted post has ${lines.length} lines (needs 6-12, each with a blank line after it)`);
  for (const l of lines) if (l.length > 120) problems.push(`line too thick (${l.length} characters, max 120): "${l.slice(0, 40)}..."`);
  if (!/^untuk semua\b.*:$|^.+ to .+:$|this one['\u2019]s for you\s*!?$/i.test(first)) problems.push('line 1 names the audience ("Untuk semua ... kat sini:", "Suami to Suami:", "Selangor peeps, this one\'s for you!")');
  if (/\bsemua orang\b|\bumur\b|\b\d0-?an\b/i.test(first)) problems.push("line 1 is an age or everyone: name who they are instead");
  if (/\bpun\b/i.test(t)) problems.push('"pun" - write "pon"');
  if (/\bla\b/i.test(t)) problems.push('"la" - write "lah"');
  if (/\b(aku|kau)\b/i.test(t)) problems.push("targeted post: writer saya, reader korang (no aku/kau)");
  // CTA = Arman's link (1 Jan 2027), in place of "dm HIBAH" and "comment HIBAH".
  if (!/\bklik link\b[^\n]*\bbawah\b/i.test(t)) problems.push('needs a line with "klik link kat bawah"');
  if (lines[lines.length - 1] !== ctaLink) problems.push(`the last line is the link on its own: ${ctaLink}`);
  if (/\bdm\b/i.test(t)) problems.push('no "dm": the CTA is the link');
  const word = { HIBAH: /\bhibah\b/i, MEDICAL: /\bmedical card\b/i }[product];
  if (word && !word.test(t)) problems.push(`this slot is ${product}: name it in the post`);
  if (MADE_UP.test(t)) problems.push(`"${t.match(MADE_UP)[0]}" - no slot number, closing day or booking count: the bot cannot know it`);
  if (offer && !/\bfree consultation\b/i.test(t)) problems.push('a free consultation post says "FREE consultation"');
  if (!offer && /\bfree consultation\b/i.test(t)) problems.push("free consultation only in an offer slot");
  if (lines.some((l) => l === signOff)) problems.push("targeted post has no sign-off");
  if (/\bfollow\s+saya\b/i.test(t)) problems.push("targeted post has no follow line");
  if (/\b(?:comment|komen)\s+["\u201C']?[A-Z]{3,}\b/.test(t)) problems.push("no comment keyword: the CTA is the link");
  const figs = figures(posts);
  if (figs.length > maxFigures) problems.push(`post has ${figs.length} money/percent figures; max ${maxFigures}`);
  return problems;
}

export function checkThread(posts, thread = {}, { style, funny, punchline, friend, target, offer, product } = {}) {
  if (target) return checkTarget(posts, thread, { offer, product });
  if (style === "casual") return checkCasual(posts, thread, { funny, punchline, friend });
  const {
    minPostsPerThread = 4, maxPostsPerThread = 5, maxFigures = 2, maxEmojisPerPost = 3,
    ctaLink = "duitjebro.com.my/?src=threads", signOff = "Duit Je Bro",
    ctaMode = "link", ctaKeywords = {},
  } = thread;
  const problems = [];
  const say = (i, msg) => problems.push(`post ${i + 1}: ${msg}`);

  // Story threads are 4-5 posts. A single post is allowed only outside the casual split (old setting).
  if (posts.length !== 1 && (posts.length < minPostsPerThread || posts.length > maxPostsPerThread)) {
    problems.push(`thread has ${posts.length} posts (needs 1, or ${minPostsPerThread}-${maxPostsPerThread})`);
  }
  if (style === "story" && posts.length === 1) problems.push(`a story thread has ${minPostsPerThread}-${maxPostsPerThread} posts`);

  // Story threads are kept tight (Arman, 22 Dec): limits in config thread.story.
  const limits = style === "story" ? thread.story || {} : {};
  posts.forEach((t, i) => postProblems(t, i, say, {
    maxEmojis: maxEmojisPerPost, ctaLink,
    maxBytes: (i === 0 ? limits.maxFirstPostBytes : limits.maxPostBytes) || MAX_BYTES,
  }));
  if (style === "story") {
    wornProblems(posts, thread.wornLines, say);
    const total = posts.reduce((n, t) => n + postLength(t || ""), 0);
    if (limits.maxThreadBytes && total > limits.maxThreadBytes) problems.push(`story is ${total} bytes in total (max ${limits.maxThreadBytes}): cut a line that repeats the point`);
  }
  const v = voiceProblem(posts); if (v) problems.push(v);

  const figs = figures(posts);
  if (figs.length > maxFigures) {
    problems.push(`thread has ${figs.length} different money/percent figures (${figs.join(", ")}); max ${maxFigures}: 20% facts, 80% emotion`);
  }

  const last = posts[posts.length - 1] || "";
  const lastLines = last.split("\n").map((l) => l.trim()).filter(Boolean);
  if (ctaMode === "dm") {
    // DM CTA (Arman, 21 Dec): "Kalau nak tips2 duit boleh follow saya. Nak <product> dm je klik link kat bio."
    if (!/\bfollow\s+(saya|sy|aku)\b/i.test(last)) problems.push('last post needs the follow line ("Kalau nak tips2 duit boleh follow saya.")');
    if (!(/\bdm\b/i.test(last) && /\bbio\b/i.test(last))) problems.push('last post needs the dm line ("Nak hibah dm je klik link kat bio.")');
    if (/duitjebro\.(?:com\.my|netlify\.app)|https?:\/\//i.test(posts.join("\n"))) problems.push("dm CTA: no link in the thread (the link is in the bio)");
  } else if (ctaMode === "keyword") {
    // Keyword CTA (Arman, 7 Dec): "Comment MEDICAL ..." in the last post, no link anywhere in the thread.
    const words = Object.keys(ctaKeywords);
    const kw = new RegExp(`\\bcomment\\s+["“']?(${words.join("|")})\\b`, "i");
    if (!words.length || !lastLines.some((l) => kw.test(l))) problems.push(`last post needs a keyword CTA line like "Comment ${words[0] || "MEDICAL"} kat bawah..." (keywords: ${words.join(", ")})`);
    if (/duitjebro\.(?:com\.my|netlify\.app)/i.test(posts.join("\n"))) problems.push("keyword CTA mode: no form link in the thread (the link goes in the reply to the keyword comment and in the bio)");
  } else if (!lastLines.includes(ctaLink)) problems.push(`last post needs the line "${ctaLink}" on its own`);
  if (lastLines[lastLines.length - 1] !== signOff) problems.push(`last post must end with exactly "${signOff}"`);

  return problems;
}
