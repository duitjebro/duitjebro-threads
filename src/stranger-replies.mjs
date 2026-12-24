// Limits for replies on other people's posts (Arman, 24 Dec 2026: "make it safer").
// A few a day, only when switched on, never repeated, no link. Pure function, no network.
import { myt } from "./slots.mjs";
import { emojiCount } from "./checks.mjs";

const LINK = /https?:\/\/|www\.|wa\.me|wa\.link|\b[a-z0-9-]+\.(com|my|net|link|app|co|io)\b/i;
const PRODUCT = /takaful|insuran|medical card|kad perubatan|hibah|critical illness|sakit kritikal|etiqa/i;
const AGENT = /\b(agent|ejen)\b/i;
const lines = (t) => (t || "").toLowerCase().split(/[\n.!?]+/)
  .map((l) => l.replace(/[^\p{L}\p{N} ]/gu, "").replace(/\s+/g, " ").trim())
  .filter((l) => l.split(" ").length >= 4);

/** Our replies under posts that are not ours, newest first as the API returns them. */
export function repliesOnOthers({ mine, rootIds }) {
  const own = new Set([...rootIds, ...mine.map((r) => r.id)]);
  const roots = new Set(rootIds);
  return mine.filter((r) => !roots.has(r.root_post?.id) && !own.has(r.replied_to?.id));
}

/** Reasons not to send this reply. Empty list = fine to send. */
export function strangerReplyProblems({ post, text, onOthers = [], repliedToUsers = [], account, engage = {}, now = new Date() }) {
  const {
    joinOthersPosts = false, maxStrangerRepliesPerDay = 5, maxStrangerRepliesPerRun = 2,
    minMinutesBetweenStrangerReplies = 5, strangerHours = [9, 22], lookbackHours = 6,
  } = engage;
  const p = [];
  const minutesAgo = (r) => (now - new Date(r.timestamp)) / 6e4;
  const today = onOthers.filter((r) => myt(new Date(r.timestamp)).date === myt(now).date);
  const hour = new Date(now.getTime() + 8 * 36e5).getUTCHours();
  if (joinOthersPosts !== true) p.push("replies on other people's posts are switched off (engage.joinOthersPosts)");
  if (post.username === account) p.push("this is our own post");
  if (!post.username) p.push("cannot see who wrote the post");
  if (hour < strangerHours[0] || hour >= strangerHours[1]) p.push(`outside ${strangerHours[0]}:00-${strangerHours[1]}:00 Malaysia time`);
  if (today.length >= maxStrangerRepliesPerDay) p.push(`${today.length} replies on others' posts today (max ${maxStrangerRepliesPerDay})`);
  if (onOthers.filter((r) => minutesAgo(r) < 60).length >= maxStrangerRepliesPerRun) p.push(`already ${maxStrangerRepliesPerRun} in the last hour`);
  if (onOthers.some((r) => minutesAgo(r) < minMinutesBetweenStrangerReplies)) p.push(`less than ${minMinutesBetweenStrangerReplies} minutes since the last one`);
  if (onOthers.some((r) => r.root_post?.id === post.id || r.replied_to?.id === post.id)) p.push("already replied on this post");
  if (repliedToUsers.includes(post.username)) p.push("already replied to this person recently");
  // Written this way round so a missing or broken time also stops the reply.
  if (!((now - new Date(post.timestamp)) / 36e5 <= lookbackHours)) p.push(`post is older than ${lookbackHours} hours`);
  if (!text?.trim()) p.push("reply is empty");
  if (LINK.test(text || "")) p.push("no link in a reply on someone else's post");
  if (emojiCount(text || "")) p.push("no emoji in replies");
  if (PRODUCT.test(text || "") && !AGENT.test(text || "")) p.push("mentions takaful but does not say Arman is an agent");
  const used = new Set(onOthers.flatMap((r) => lines(r.text)));
  if (lines(text).some((l) => used.has(l))) p.push("repeats a line from an earlier reply");
  return p;
}
