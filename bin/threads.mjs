#!/usr/bin/env node
// CLI used by the cloud scheduled tasks. Every command prints JSON.
//   node bin/threads.mjs whoami
//   node bin/threads.mjs diag                         (connection check, prints no secrets)
//   node bin/threads.mjs check-thread thread.json [--story | --casual [--friend | --funny [--punchline]] | --target HIBAH|MEDICAL [--offer]]  (no posting; length, banned words, jargon, figures, emojis, CTA)
//   node bin/threads.mjs publish-thread thread.json [--mark [--provocative] [--friend]] [--topic "Takaful"]   ({"posts":["...", "..."]})
//   node bin/threads.mjs slot-check                    (does this run post now? which slot? from Threads itself)
//   node bin/threads.mjs joke <id>                     (writes that approved joke to work/thread.json; id from slot-check)
//   node bin/threads.mjs now                           (exact Malaysia time for Bot Log timestamps)
//   node bin/threads.mjs my-posts [limit]
//   node bin/threads.mjs my-replies [limit]           (our replies, incl. on other people's threads)
//   node bin/threads.mjs replies <mediaId>            (direct replies to one post or reply)
//   node bin/threads.mjs conversation <mediaId>
//   node bin/threads.mjs mentions [limit]
//   node bin/threads.mjs search "<keyword>" [limit]
//   node bin/threads.mjs author-check <username>      (their posts mentioning takaful/insurance/agent)
//   node bin/threads.mjs reply <id> "<text>"            (only under our own post, e.g. the keyword reply)
//   node bin/threads.mjs reply-own <commentId> "<text>" [--dry]   (answer a comment under our own post, limits checked in code)
//   node bin/threads.mjs reply-stranger <postId> "<text>" [--dry]   (reply on someone else's post, limits checked in code; off unless engage.joinOthersPosts is true)
//   node bin/threads.mjs hide <replyId>
//   node bin/threads.mjs post <mediaId>              (one post: text, permalink, time)
//   node bin/threads.mjs insights <mediaId>
//   node bin/threads.mjs limits
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import * as T from "../src/threads.mjs";
import { checkThread, figures } from "../src/checks.mjs";
import { decide, markFor, myt, unusedJokes, isApprovedJoke } from "../src/slots.mjs";
import { ownReplyProblems, repliesToOthersToday } from "../src/own-replies.mjs";
import { repliesOnOthers, strangerReplyProblems } from "../src/stranger-replies.mjs";

const [cmd, a, b] = process.argv.slice(2);
const out = (x) => console.log(JSON.stringify(x, null, 2));
const readThread = (file) => {
  const data = JSON.parse(readFileSync(file, "utf8"));
  const posts = Array.isArray(data) ? data : data.posts;
  if (!Array.isArray(posts) || !posts.length) throw new Error(`${file} needs {"posts": [...]}`);
  return posts;
};

const readConfig = () => JSON.parse(readFileSync(new URL("../config.json", import.meta.url), "utf8"));

// Thread settings (post count, figure and emoji caps, CTA link) for check-thread.
const threadConfig = () => {
  try { return JSON.parse(readFileSync(new URL("../config.json", import.meta.url), "utf8")).thread || {}; } catch { return {}; }
};

const readJokes = () => JSON.parse(readFileSync(new URL("../knowledge/approved-jokes.json", import.meta.url), "utf8"));
const jokesNotPosted = async () => {
  const { from, jokes } = readJokes();
  return unusedJokes(jokes, await T.myPostsSince(Math.floor(Date.parse(`${from}T00:00:00+08:00`) / 1000)));
};

const commands = {
  whoami: () => T.me(),
  // Connection check that never prints secrets: Node version, proxy vs direct, and whether /me answers.
  diag: async () => {
    const proxyVars = ["HTTPS_PROXY", "https_proxy", "HTTP_PROXY", "http_proxy", "NO_PROXY", "no_proxy", "NODE_EXTRA_CA_CERTS"]
      .filter((k) => process.env[k]);
    let me;
    try { me = { ok: true, username: (await T.me()).username }; } catch (e) { me = { ok: false, error: e.message }; }
    return { node: process.version, connection: T.via(), proxyVarsSet: proxyVars, threadsTokenEnvSet: Boolean(process.env.THREADS_TOKEN), me };
  },
  // No posting. Mechanical rules only (see src/checks.mjs); run it before every review.
  "check-thread": () => {
    const posts = readThread(a);
    const flags = process.argv.slice(4);
    const style = flags.includes("--casual") ? "casual" : flags.includes("--story") ? "story" : undefined;
    const problems = checkThread(posts, threadConfig(), { style, funny: flags.includes("--funny"), punchline: flags.includes("--punchline"), friend: flags.includes("--friend"),
      target: flags.includes("--target"), offer: flags.includes("--offer"), product: flags.find((f) => f === "HIBAH" || f === "MEDICAL") });
    return { ok: problems.length === 0, problems, bytes: posts.map(T.postLength), figures: figures(posts) };
  },
  // Scheduled bot: --mark adds the invisible bot marker (+ --provocative); single post is detected.
  // Posts made by hand for Arman: no --mark, so they never count toward the bot's slots.
  "publish-thread": () => {
    const posts = readThread(a);
    const flags = process.argv.slice(4);
    const mark = flags.includes("--mark") ? markFor({ provocative: flags.includes("--provocative"), single: posts.length === 1, friend: flags.includes("--friend") }) : "";
    const t = flags.indexOf("--topic");
    const topicTag = t >= 0 ? flags[t + 1] : undefined;
    if (t >= 0 && (!topicTag || /[.&]/.test(topicTag) || topicTag.length > 50)) throw new Error('--topic needs a tag of 1-50 characters with no "." or "&"');
    return T.publishThread(posts, { replyControl: "everyone", mark, topicTag });
  },
  // Exact Malaysia time. Every Bot Log timestamp uses .stamp.
  now: () => ({ ...myt(), utc: new Date().toISOString() }),
  // Should this thread run post now? Decided from Threads itself, not from the sheet.
  "slot-check": async () => {
    const cfg = JSON.parse(readFileSync(new URL("../config.json", import.meta.url), "utf8"));
    const r = await T.myPosts({ limit: 50 });
    const roots = (r.data || []).filter((p) => !p.is_reply);
    // If the joke history cannot be read, no joke goes out (never a repeat): the slot gets a normal post.
    const jokes = await jokesNotPosted().catch(() => []);
    return decide({ posts: roots, thread: cfg.thread, legacyIds: cfg.thread.legacyBotPostIds || [], jokes });
  },
  // Writes one approved joke, word for word, to work/thread.json. Refuses a joke that is already posted.
  joke: async () => {
    const j = (await jokesNotPosted()).find((x) => x.id === a);
    if (!j) throw new Error(`"${a}" is not an approved joke that is still unused`);
    mkdirSync("work", { recursive: true });
    writeFileSync("work/thread.json", JSON.stringify({ posts: [j.text] }, null, 2));
    return { file: "work/thread.json", ...j };
  },
  "my-posts": () => T.myPosts({ limit: Number(a) || 25 }),
  "my-replies": () => T.myReplies({ limit: Number(a) || 50 }),
  conversation: () => T.conversation(a),
  replies: () => T.replies(a),
  mentions: () => T.mentions({ limit: Number(a) || 25 }),
  search: () => T.keywordSearch(a, { limit: Number(b) || 25 }),
  // Does this account post about selling takaful/insurance? Runs several searches limited to that author.
  "author-check": async () => {
    const terms = ["takaful", "insurans", "insurance", "ejen", "agent", "medical card", "hibah", "quotation", "asuransi"];
    const hits = [];
    for (const q of terms) {
      const r = await T.keywordSearch(q, { type: "TOP", limit: 5, author: a });
      for (const p of r.data || []) hits.push({ term: q, text: (p.text || "").slice(0, 200), permalink: p.permalink });
    }
    return { username: a, postsMatching: hits.length, samples: hits.slice(0, 8) };
  },
  // Plain reply: only to our own posts. Replies on other people's posts go through reply-stranger.
  reply: async () => {
    const { account } = readConfig();
    const target = await T.getPost(a);
    if (target.username !== account) throw new Error(`Not sent: ${a} is by @${target.username}. Use reply-own for comments under our posts, reply-stranger for other people's posts.`);
    if (isApprovedJoke(readJokes().jokes, target.text)) throw new Error("Not sent: this post is a joke, and nothing goes under a joke (Arman, 28 Dec).");
    return T.reply(a, b);
  },
  "reply-own": async () => {
    const { account, engage } = readConfig();
    const [posts, replies, comment, kids] = await Promise.all([T.myPosts({ limit: 100 }), T.myReplies({ limit: 100 }), T.getReply(a), T.replies(a)]);
    const mine = replies.data || [];
    // If the oldest of 100 is still from today, the day's count is incomplete: do not guess.
    if (mine.length >= 100 && myt(new Date(mine.at(-1).timestamp)).date === myt().date) throw new Error("Not sent: cannot count all of today's replies");
    const rootIds = (posts.data || []).filter((p) => !p.is_reply).map((p) => p.id);
    const sent = repliesToOthersToday({ mine, rootIds });
    // A comment can be deleted after we answered it, so a failed lookup is not an error.
    const names = await Promise.all(sent.map((r) => T.getPost(r.replied_to.id).then((p) => p.username, () => null)));
    const sentToPerson = names.filter((n) => n === comment.username).length;
    const problems = ownReplyProblems({ comment, text: b, children: kids.data || [], rootIds, sentToday: sent.length, sentToPerson, account, engage });
    const info = { to: comment.username, sentToday: sent.length, problems };
    if (problems.length || process.argv.includes("--dry")) return { sent: false, ...info };
    return { sent: true, ...info, ...(await T.reply(a, b)) };
  },
  "reply-stranger": async () => {
    const { account, engage } = readConfig();
    const dry = process.argv.includes("--dry");
    if (engage.joinOthersPosts !== true && !dry) return { sent: false, problems: ["replies on other people's posts are switched off (engage.joinOthersPosts)"] };
    const [posts, replies, post] = await Promise.all([T.myPosts({ limit: 100 }), T.myReplies({ limit: 100 }), T.getPost(a)]);
    const mine = replies.data || [];
    if (mine.length >= 100 && myt(new Date(mine.at(-1).timestamp)).date === myt().date) throw new Error("Not sent: cannot count all of today's replies");
    const rootIds = (posts.data || []).filter((p) => !p.is_reply).map((p) => p.id);
    const onOthers = repliesOnOthers({ mine, rootIds });
    const names = await Promise.all(onOthers.slice(0, 40).map((r) => T.getPost(r.replied_to?.id || r.root_post?.id).then((p) => p.username, () => null)));
    const problems = strangerReplyProblems({ post, text: b, onOthers, repliedToUsers: names.filter(Boolean), account, engage });
    const info = { to: post.username, problems };
    if (problems.length || dry) return { sent: false, ...info };
    return { sent: true, ...info, ...(await T.reply(a, b)) };
  },
  hide: () => T.hideReply(a, true),
  post: () => T.getPost(a),
  insights: () => T.insights(a),
  limits: () => T.publishingLimit(),
};

if (!commands[cmd]) {
  console.error(`Unknown command "${cmd}". Commands: ${Object.keys(commands).join(", ")}`);
  process.exit(2);
}
try {
  out(await commands[cmd]());
} catch (err) {
  out({ error: err.message, published: err.published });
  process.exit(1);
}
