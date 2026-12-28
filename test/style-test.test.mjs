import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { decide, markFor, readMark, unusedJokes } from "../src/slots.mjs";
import { checkThread } from "../src/checks.mjs";

const thread = JSON.parse(readFileSync(new URL("../config.json", import.meta.url), "utf8")).thread;
const at = (s) => new Date(Date.parse(s.replace(" ", "T") + ":00+08:00"));

// Walk one whole day, publishing at every slot.
function day(date, lateMin = 5) {
  const posts = [], runs = [];
  for (const slot of thread.postingSlots) {
    const now = new Date(at(`${date} ${slot}`).getTime() + lateMin * 60000);
    const d = decide({ posts, now, thread });
    assert.equal(d.post, true, `${date} ${slot}`);
    assert.equal(d.slot, slot);
    runs.push(d);
    posts.push({ id: slot, timestamp: now.toISOString(), text: "x" + markFor(d) });
  }
  return runs;
}
const mix = (runs) => ({
  friend: runs.filter((r) => r.friend).length, funny: runs.filter((r) => r.funny).length,
  viral: runs.filter((r) => r.viral).length, provocative: runs.filter((r) => r.provocative).length,
  sarcastic: runs.filter((r) => r.style === "casual" && !r.funny && !r.friend).length, total: runs.length,
});

test("style test days: 7 friend, 6 funny, 2 viral, nothing else", () => {
  for (const d of ["2026-12-26", "2027-01-01", "2027-01-08"])
    assert.deepEqual(mix(day(d)), { friend: 7, funny: 6, viral: 2, provocative: 0, sarcastic: 0, total: 15 });
});

test("the normal mix applies before and after the test", () => {
  for (const d of ["2026-12-25", "2027-01-09"])
    assert.deepEqual(mix(day(d)), { friend: 0, funny: 3, viral: 1, provocative: 5, sarcastic: 6, total: 15 });
});

test("a failed joke becomes a friend post during the test, a sarcastic one outside it", () => {
  assert.deepEqual(mix(day("2026-12-27", 31)), { friend: 13, funny: 0, viral: 2, provocative: 0, sarcastic: 0, total: 15 });
  assert.equal(mix(day("2027-01-09", 31)).friend, 0);
});

test("friend marker is invisible and readable", () => {
  assert.deepEqual(readMark("x" + markFor({ single: true, friend: true })), { provocative: false, single: true, friend: true });
  assert.deepEqual(readMark("x" + markFor({ single: true })), { provocative: false, single: true });
});

test("friend voice check: examples pass, bot habits fail", () => {
  const o = { style: "casual", friend: true };
  const doc = readFileSync(new URL("../knowledge/friend-voice.md", import.meta.url), "utf8");
  const ex = [...doc.matchAll(/^\d\. \*\w+\*: (.+)$/gm)].map((m) => m[1].replaceAll(" / ", "\n\n"));
  assert.equal(ex.length, 3);
  for (const t of ex) assert.deepEqual(checkThread([t], thread, o), []);
  const bad = (t) => checkThread([t], thread, o).join(" | ");
  assert.match(bad("Saya pun macam tu jugak bila gaji masuk, korang camne?"), /pon/);
  assert.match(bad("Mahal la kalau tunggu lama sangat baru nak mula simpan, korang camne?"), /lah/);
  assert.match(bad("Kalau aku dapat bonus memang asing dulu sikit untuk emergency, korang camne?"), /no aku\/kau/);
  assert.match(bad("Pandai betul korang belanja sampai habis gaji tiap2 bulan, tak gitu?"), /scolding/);
  assert.match(bad("Gaji naik. Gaya hidup naik. Simpanan kosong. Korang pernah rasa benda ni tak sebelum ni?"), /clipped/);
});

const bank = JSON.parse(readFileSync(new URL("../knowledge/approved-jokes.json", import.meta.url), "utf8")).jokes;

test("approved jokes: valid, unique, posted once each in order, then friend voice", () => {
  assert.equal(new Set(bank.map((j) => j.id)).size, bank.length);
  for (const j of bank) assert.deepEqual(checkThread([j.text], thread, { style: "casual", funny: true, punchline: true }), [], j.id);
  const posts = [], used = [];
  // 6 joke slots a day in the style test: enough days for the whole list, plus one with none left.
  const dates = Array.from({ length: Math.ceil(bank.length / 6) + 1 }, (_, i) => new Date(Date.UTC(2026, 11, 29 + i)).toISOString().slice(0, 10));
  assert.ok(dates.at(-1) <= thread.styleTest.to, "more jokes than the style test has slots");
  for (const date of dates) for (const slot of thread.postingSlots) {
    const now = new Date(at(`${date} ${slot}`).getTime() + 35 * 60000); // late runs still get their joke
    const d = decide({ posts, now, thread, jokes: unusedJokes(bank, posts) });
    assert.equal(d.post, true);
    if (d.funny) used.push(d.joke); else assert.equal(d.joke, undefined);
    if (!d.funny && d.style === "casual") assert.equal(d.friend, true);
    posts.push({ id: date + slot, timestamp: now.toISOString(), text: (d.funny ? bank.find((j) => j.id === d.joke).text : slot + date) + markFor(d) });
  }
  assert.deepEqual(used, bank.map((j) => j.id));
});
