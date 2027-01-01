// Posting-slot decisions for the thread job, made in code from Threads itself
// (not from the Topic Ledger or Bot Log). Pure functions, no network.
//
// Every thread the scheduled bot publishes gets an invisible marker at the end of
// its first post, so we can tell the bot's posts from Arman's own posts:
//   U+2063 (invisible separator)            = bot thread
//   + U+2064 (invisible plus)               = provocative hook
//   + U+2062 (invisible times)              = single post
//   + U+2061 (function application)         = friend voice (style test)
// Readers see nothing; the API returns the characters in the post text.

export const MARK = "⁣";
const PROV = "⁤";
const SINGLE = "⁢";

const FRIEND = "\u2061";

export const markFor = ({ provocative = false, single = false, friend = false } = {}) =>
  MARK + (provocative ? PROV : "") + (single ? SINGLE : "") + (friend ? FRIEND : "");

export function readMark(text = "") {
  const i = text.lastIndexOf(MARK);
  if (i < 0) return null;
  const tail = text.slice(i + 1);
  return { provocative: tail.includes(PROV), single: tail.includes(SINGLE), ...(tail.includes(FRIEND) ? { friend: true } : {}) };
}

const MYT_MS = 8 * 3600e3;
export function myt(date = new Date()) {
  const d = new Date(date.getTime() + MYT_MS).toISOString();
  return { date: d.slice(0, 10), time: d.slice(11, 16), stamp: `${d.slice(0, 10)} ${d.slice(11, 16)} MYT` };
}
const minutes = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/**
 * Style test (Arman, 25 Dec 2026): between thread.styleTest.from and .to (Malaysia dates, both included)
 * the settings in styleTest.set replace the normal ones.
 * Daily mix (Arman, 1 Jan 2027): from thread.dailyMix.from on, with no end date, dailyMix.set does the same.
 */
export function withStyleTest(thread = {}, date) {
  const m = thread.dailyMix;
  if (m?.from && date >= m.from) return { ...thread, ...m.set };
  const t = thread.styleTest;
  return t?.from && t?.to && date >= t.from && date <= t.to ? { ...thread, ...t.set } : thread;
}

// Jokes Arman approved (28 Dec 2026, knowledge/approved-jokes.json) that are not on Threads yet, in order.
const plain = (s = "") => s.replace(/[\u2061-\u2064]/g, "").replace(/\s+/g, " ").trim().toLowerCase();
export function unusedJokes(jokes = [], posts = []) {
  const seen = new Set(posts.map((p) => plain(p.text)));
  return jokes.filter((j) => !seen.has(plain(j.text)));
}
// A joke stands alone (Arman, 28 Dec 2026): no keyword reply or CTA under it.
export const isApprovedJoke = (jokes = [], text) => jokes.some((j) => plain(j.text) === plain(text));

/**
 * Decide whether this run posts.
 * posts: root posts of @duit.jebro [{id, text, timestamp}] (newest first or any order)
 * jokes: approved jokes not posted yet. When given, a funny slot posts the first one, or is not funny when none is left.
 * legacyIds: ids of bot posts published before markers existed (counted as bot, normal, multi)
 */
export function decide({ posts, now = new Date(), thread = {}, legacyIds = [], jokes }) {
  const today = myt(now);
  const {
    postingSlots = ["08:00", "12:30", "20:30"], threadsPerDay = 3, minMinutesBetweenThreads = 120,
    provocativeWindows = [], singlePostEvery = 2, viralSlot, storySlots, funnySlots = [], punchlineSlots = [],
    protectionSlots, funnyRetryMinutes, viralSlots = viralSlot ? [viralSlot] : [], friendSlots = [],
    targetSlots = [], offerSlots = [],
  } = withStyleTest(thread, today.date);
  const nowMin = minutes(today.time);
  const mine = posts
    .filter((p) => p.timestamp && myt(new Date(p.timestamp)).date === today.date)
    .map((p) => ({ ...p, mark: legacyIds.includes(p.id) ? { provocative: false, single: false } : readMark(p.text) }))
    .filter((p) => p.mark)
    .sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  const count = mine.length;
  const last = mine[count - 1];
  const sinceLast = last ? Math.round((now.getTime() - Date.parse(last.timestamp)) / 60000) : null;
  const due = postingSlots.filter((s) => minutes(s) <= nowMin).length;
  const base = { now: today.stamp, postedToday: count, slotsDue: due, minutesSinceLast: sinceLast,
    todaysBotPosts: mine.map((p) => ({ time: myt(new Date(p.timestamp)).time, ...p.mark })) };

  if (count >= threadsPerDay) return { ...base, post: false, reason: `${count} posted today (max ${threadsPerDay})` };
  if (count >= due) {
    const next = postingSlots[count];
    return { ...base, post: false, reason: next ? `next slot ${next} MYT` : "no slot left today" };
  }
  if (sinceLast !== null && sinceLast < minMinutesBetweenThreads) {
    return { ...base, post: false, reason: `last bot thread ${sinceLast} min ago (min ${minMinutesBetweenThreads})` };
  }
  const slot = postingSlots[count];
  // Story vs casual (Arman, 21 Dec): slots in storySlots get a 4-5 post story thread, all others one casual post.
  if (Array.isArray(storySlots)) {
    const style = storySlots.includes(slot) ? "story" : "casual";
    // Funny casual posts: punchline = may end on the joke, no question needed.
    // A funny slot gets one funny try (Arman, 24 Dec): once funnyRetryMinutes have passed it becomes a
    // normal casual post, so a joke that fails review never holds up the posts behind it.
    const funnySlot = style === "casual" && funnySlots.includes(slot);
    // Approved jokes need no review, so they have no retry limit: only an empty list turns the slot.
    const joke = funnySlot && jokes ? jokes[0] : undefined;
    const funny = jokes ? Boolean(joke) : funnySlot && !(funnyRetryMinutes && nowMin - minutes(slot) >= funnyRetryMinutes);
    // Friend voice (style test). While friend slots exist, a funny slot whose joke failed also becomes one.
    const friend = style === "casual" && !funny && (friendSlots.includes(slot) || (funnySlot && friendSlots.length > 0));
    // Targeted post (Arman, 1 Jan 2027): speaks to one audience. hibah and medical card take turns.
    const target = style === "casual" && !funny && !friend && targetSlots.includes(slot);
    return {
      ...base, post: true, slot, style, ...(friend ? { friend } : {}),
      ...(target ? { target, offer: offerSlots.includes(slot), product: targetSlots.indexOf(slot) % 2 ? "MEDICAL" : "HIBAH" } : {}), funny, punchline: funny && (Boolean(joke) || punchlineSlots.includes(slot)),
      ...(joke ? { joke: joke.id } : {}), ...(jokes ? { jokesLeft: jokes.length } : {}),
      provocative: style === "story" && provocativeWindows.includes(slot),
      viral: style === "story" && viralSlots.includes(slot),
      single: style === "casual",
      ...(Array.isArray(protectionSlots) ? { pillar: protectionSlots.includes(slot) ? "protection" : "money" } : {}),
      late: nowMin - minutes(slot) > 45,
    };
  }
  return {
    ...base, post: true, slot,
    provocative: provocativeWindows.includes(slot),
    viral: slot === (viralSlot ?? (postingSlots.length >= 2 ? postingSlots[1] : null)),
    single: singlePostEvery > 1 && count % singlePostEvery === 1,
    late: nowMin - minutes(slot) > 45,
  };
}
