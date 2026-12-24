// Limits for automatic replies (Arman, 24 Dec 2026): only to comments under our own
// posts, a few a day, never to ads, never twice. Pure function, no network.
import { myt } from "./slots.mjs";
import { emojiCount } from "./checks.mjs";

const LINK = /https?:\/\/|www\.|wa\.me|wa\.link|\b[a-z0-9-]+\.(com|my|net|link|app|co|io)\b/i;

/**
 * Our replies to other people under our own posts, today (Malaysia date).
 * mine: our replies [{id, timestamp, root_post, replied_to}]; rootIds: ids of our own root posts.
 * Our thread chains and keyword replies answer ourselves, so they do not count.
 */
export function repliesToOthersToday({ mine, rootIds, now = new Date() }) {
  const own = new Set([...rootIds, ...mine.map((r) => r.id)]);
  const roots = new Set(rootIds);
  const today = myt(now).date;
  return mine.filter((r) => myt(new Date(r.timestamp)).date === today
    && r.replied_to?.id && !own.has(r.replied_to.id) && roots.has(r.root_post?.id));
}

/** Reasons not to send this reply. Empty list = fine to send. */
export function ownReplyProblems({ comment, text, children = [], rootIds, sentToday, sentToPerson = 0, account, engage = {}, now = new Date() }) {
  const { mode, maxOwnRepliesPerDay = 10, maxRepliesPerPersonPerDay = 2, maxCommentAgeHours = 48 } = engage;
  const p = [];
  if (mode !== "own-posts") p.push(`automatic replies are off (engage.mode is "${mode}")`);
  if (!rootIds.includes(comment.root_post?.id)) p.push("not a comment under one of our own recent posts");
  if (comment.username === account) p.push("this is our own post");
  if (children.some((c) => c.is_reply_owned_by_me || c.username === account)) p.push("already answered");
  if (LINK.test(comment.text || "")) p.push("comment has a link: looks like an ad");
  if ((now - new Date(comment.timestamp)) / 36e5 > maxCommentAgeHours) p.push(`comment is older than ${maxCommentAgeHours} hours`);
  if (sentToday >= maxOwnRepliesPerDay) p.push(`${sentToday} replies sent today (max ${maxOwnRepliesPerDay})`);
  if (sentToPerson >= maxRepliesPerPersonPerDay) p.push(`${sentToPerson} replies to this person today (max ${maxRepliesPerPersonPerDay})`);
  if (!text?.trim()) p.push("reply is empty");
  if (emojiCount(text || "")) p.push("no emoji in replies");
  return p;
}
