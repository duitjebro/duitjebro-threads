// Duit Je Bro Threads API client (Meta Threads Graph API, graph.threads.com).
// Auth: THREADS_TOKEN env var (local), or, in a Claude cloud environment, a
// network secret on host graph.threads.com that the proxy attaches as an
// Authorization: Bearer header. Leave THREADS_TOKEN unset in the cloud.

// Local runs read THREADS_TOKEN from the git-ignored .env made by scripts/token.mjs.
try { process.loadEnvFile(new URL("../.env", import.meta.url)); } catch {}

const HOST = process.env.THREADS_HOST || "https://graph.threads.com";
const VERSION = "v1.0";
const TOKEN = process.env.THREADS_TOKEN || "";
const MAX_CHARS = 500;
const WAIT_MS = Number(process.env.THREADS_PUBLISH_WAIT_MS ?? 30000); // Meta: wait ~30s before publish

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Node's built-in fetch ignores HTTPS_PROXY. In the Claude cloud the network secret is
// added by that proxy, so route through it whenever a proxy is set.
const PROXY = process.env.HTTPS_PROXY || process.env.https_proxy || process.env.HTTP_PROXY || process.env.http_proxy;
let doFetch = globalThis.fetch;
let dispatcher;
if (PROXY && !process.env.THREADS_DIRECT) {
  try {
    const undici = await import("undici");
    dispatcher = new undici.ProxyAgent(PROXY);
    doFetch = undici.fetch;
  } catch {
    // undici not installed: fall back to a direct connection.
  }
}
export const via = () => (dispatcher ? "proxy" : "direct");

async function call(method, path, params = {}) {
  const url = new URL(`${HOST}/${VERSION}/${path.replace(/^\//, "")}`);
  const body = new URLSearchParams();
  const target = method === "GET" ? url.searchParams : body;
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") target.set(k, String(v));
  }
  const headers = {};
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await doFetch(url, { method, headers, body: method === "GET" ? undefined : body, dispatcher });
    const text = await res.text();
    let json;
    try { json = JSON.parse(text); } catch { json = { raw: text }; }
    if (res.ok) return json;
    const transient = res.status >= 500 || res.status === 429;
    if (!transient || attempt === 3) {
      let msg = json?.error?.message || text.slice(0, 300);
      // 400 + this message means no token arrived at all (a wrong token gives 401).
      if (res.status === 400 && /Invalid OAuth 2\.0 Access Token/.test(msg)) msg += ` (no token was sent; connection: ${via()})`;
      throw new Error(`Threads API ${method} ${path} -> ${res.status}: ${msg}`);
    }
    await sleep(5000 * attempt);
  }
}

// Threads counts emoji by UTF-8 bytes; use byte length as a safe upper bound.
export function postLength(text) {
  return Buffer.byteLength(text, "utf8");
}

export function checkPosts(posts) {
  const problems = [];
  posts.forEach((t, i) => {
    if (!t || !t.trim()) problems.push(`post ${i + 1} is empty`);
    else if (postLength(t) > MAX_CHARS) problems.push(`post ${i + 1} is ${postLength(t)} bytes (max ${MAX_CHARS})`);
    const links = (t.match(/https?:\/\/|\b[\w-]+\.(?:app|com|my|net|org)\b/g) || []).length;
    if (links > 5) problems.push(`post ${i + 1} has more than 5 links`);
  });
  return problems;
}

export const me = () =>
  call("GET", "me", { fields: "id,username,name,threads_profile_picture_url" });

async function createAndPublish(params) {
  const container = await call("POST", "me/threads", { media_type: "TEXT", ...params });
  if (WAIT_MS) await sleep(WAIT_MS);
  const published = await call("POST", "me/threads_publish", { creation_id: container.id });
  return published.id;
}

export async function publishPost(text, { replyToId, replyControl, topicTag } = {}) {
  const problems = checkPosts([text]);
  if (problems.length) throw new Error(problems.join("; "));
  // topic_tag: one Threads topic per post (e.g. "Takaful"), shown as "username > Takaful".
  const id = await createAndPublish({ text, reply_to_id: replyToId, reply_control: replyControl, topic_tag: topicTag });
  const info = await call("GET", id, { fields: "id,permalink,timestamp" });
  return info;
}

// A thread = root post plus a chain where each post replies to the previous one.
export async function publishThread(posts, { replyControl, mark = "", topicTag } = {}) {
  // The bot's invisible marker goes at the end of the first post (see src/slots.mjs).
  if (mark) posts = [posts[0] + mark, ...posts.slice(1)];
  const problems = checkPosts(posts);
  if (problems.length) throw new Error(problems.join("; "));
  const published = [];
  let parent;
  for (const [i, text] of posts.entries()) {
    try {
      const info = await publishPost(text, { replyToId: parent, replyControl: i === 0 ? replyControl : undefined, topicTag: i === 0 ? topicTag : undefined });
      published.push(info);
      parent = info.id;
    } catch (err) {
      err.message = `Stopped at post ${i + 1}/${posts.length} (${published.length} published). ${err.message}`;
      err.published = published;
      throw err;
    }
  }
  return { root: published[0], posts: published };
}

const REPLY_FIELDS = "id,text,username,timestamp,permalink,is_reply_owned_by_me,replied_to,root_post,has_replies,hide_status";

export const myPosts = ({ limit = 25, since } = {}) =>
  call("GET", "me/threads", { fields: "id,text,timestamp,permalink,is_reply,has_replies", limit, since });

// Every post since a date, page by page (used to see which approved jokes are already out).
export async function myPostsSince(since) {
  const all = [];
  let after;
  for (let page = 0; page < 20; page++) {
    const r = await call("GET", "me/threads", { fields: "id,text,timestamp,is_reply", limit: 100, since, after });
    all.push(...(r.data || []));
    after = r.paging?.cursors?.after;
    if (!after || !(r.data || []).length) return all;
  }
  throw new Error("too many posts to check");
}

// Our own replies (including those on other people's threads).
export const myReplies = ({ limit = 50 } = {}) =>
  call("GET", "me/replies", { fields: "id,text,timestamp,permalink,root_post,replied_to,has_replies", limit });

export const conversation =(mediaId, { limit = 100 } = {}) =>
  call("GET", `${mediaId}/conversation`, { fields: REPLY_FIELDS, reverse: false, limit });

export const replies = (mediaId, { limit = 100 } = {}) =>
  call("GET", `${mediaId}/replies`, { fields: REPLY_FIELDS, reverse: false, limit });

// One comment with the post it sits under.
export const getReply = (id) => call("GET", id, { fields: REPLY_FIELDS });

export const mentions = ({ limit = 25 } = {}) =>
  call("GET", "me/mentions", { fields: "id,text,username,timestamp,permalink,has_replies", limit });

export const keywordSearch = (q, { type = "RECENT", limit = 25, since, author } = {}) =>
  call("GET", "keyword_search", {
    q, search_type: type, limit, since, author_username: author,
    fields: "id,text,username,timestamp,permalink,has_replies,is_reply",
  });

export const reply = (toId, text) => publishPost(text, { replyToId: toId });

export const hideReply = (replyId, hide = true) => call("POST", `${replyId}/manage_reply`, { hide });

// One post's own text and permalink (used by the ledger keeper to recover a missing hook).
export const getPost = (mediaId) =>
  call("GET", mediaId, { fields: "id,text,permalink,timestamp,username" });

export const insights = (mediaId) =>
  call("GET", `${mediaId}/insights`, { metric: "views,likes,replies,reposts,quotes,shares" });

export const profileInsights = (since, until) =>
  call("GET", "me/threads_insights", { metric: "views,likes,replies,reposts,quotes,followers_count", since, until });

export const publishingLimit = () =>
  call("GET", "me/threads_publishing_limit", { fields: "quota_usage,config,reply_quota_usage,reply_config" });

// Token helpers (need the token in the query string, so they only run locally).
export async function exchangeForLongLived(shortToken, appSecret) {
  const url = new URL(`${HOST}/access_token`);
  url.search = new URLSearchParams({ grant_type: "th_exchange_token", client_secret: appSecret, access_token: shortToken });
  const res = await fetch(url);
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || JSON.stringify(json));
  return json;
}

export async function refreshLongLived(longToken) {
  const url = new URL(`${HOST}/refresh_access_token`);
  url.search = new URLSearchParams({ grant_type: "th_refresh_token", access_token: longToken });
  const res = await fetch(url);
  const json = await res.json();
  if (!res.ok) throw new Error(json?.error?.message || JSON.stringify(json));
  return json;
}
