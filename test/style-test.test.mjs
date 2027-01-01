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
  target: runs.filter((r) => r.target).length, offer: runs.filter((r) => r.offer).length,
  sarcastic: runs.filter((r) => r.style === "casual" && !r.funny && !r.friend && !r.target).length, total: runs.length,
});

test("style test days: 7 friend, 6 funny, 2 viral, nothing else", () => {
  for (const d of ["2026-12-26", "2027-01-01"])
    assert.deepEqual(mix(day(d)), { friend: 7, funny: 6, viral: 2, provocative: 0, sarcastic: 0, target: 0, offer: 0, total: 15 });
});

test("the normal mix applies before the test", () => {
  assert.deepEqual(mix(day("2026-12-25")), { friend: 0, funny: 3, viral: 1, provocative: 5, sarcastic: 6, target: 0, offer: 0, total: 15 });
});

test("from 2 Jan 2027: 7 targeted (2 free consultation), 4 friend, 4 jokes, no story", () => {
  for (const d of ["2027-01-02", "2027-01-09", "2027-06-01"]) {
    const runs = day(d);
    assert.deepEqual(mix(runs), { friend: 4, funny: 4, viral: 0, provocative: 0, sarcastic: 0, target: 7, offer: 2, total: 15 });
    assert.ok(runs.every((r) => r.style === "casual"));
    const t = runs.filter((r) => r.target);
    assert.deepEqual(t.map((r) => r.product), ["HIBAH", "MEDICAL", "HIBAH", "MEDICAL", "HIBAH", "MEDICAL", "HIBAH"]);
    assert.ok(t.every((r) => r.pillar === "protection" && !r.friend && !r.funny));
  }
});

test("a failed joke becomes a friend post during the test and in the new mix, a sarcastic one before", () => {
  assert.equal(mix(day("2026-12-27", 31)).friend, 13);
  assert.equal(mix(day("2026-12-25", 31)).friend, 0);
  assert.deepEqual(mix(day("2027-01-02", 31)), { friend: 8, funny: 0, viral: 0, provocative: 0, sarcastic: 0, target: 7, offer: 2, total: 15 });
});

test("targeted post check: Arman's examples pass, the things he rejected fail", () => {
  const doc = readFileSync(new URL("../knowledge/target-posts.md", import.meta.url), "utf8");
  const ex = doc.split(/^### .+$/m).slice(1).map((x) => x.trim());
  assert.equal(ex.length, 4);
  const run = (t, o) => checkThread([t], thread, { target: true, ...o }).join(" | ");
  for (const t of ex) assert.equal(run(t, { offer: /FREE consultation/.test(t) }), "", t.slice(0, 40));
  const [wife] = ex;
  assert.match(run(wife.replace(/\n\n/g, "\n")), /stuck together/);
  assert.match(run(wife.replace("wife and ibu kat sini", "yang umur 40an")), /age or everyone/);
  assert.match(run(wife.replace("Untuk semua wife and ibu kat sini:", "Hibah tu penting.")), /names the audience/);
  assert.match(run(wife, { product: "MEDICAL" }), /this slot is MEDICAL/);
  assert.match(run(wife.replace("klik link kat bawah", "dm saya HIBAH")), /klik link.*no "dm"/);
  assert.match(run(wife.replace(/\n\nduitjebro\S+$/, "")), /last line is the link/);
  assert.match(run(wife, { offer: true }), /FREE consultation/);
  for (const bad of ["Tinggal 5 slot je.", "Dah 3 orang book hari ni.", "Booking tutup Ahad ni.", "Untuk 5 orang je."])
    assert.match(run(ex[3].replace("First come, first served.", bad), { offer: true }), /cannot know/, bad);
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
  // 4 joke slots a day since 2 Jan 2027: enough days for the whole list, plus one with none left.
  const dates = Array.from({ length: Math.ceil(bank.length / 4) + 1 }, (_, i) => new Date(Date.UTC(2027, 0, 2 + i)).toISOString().slice(0, 10));
  for (const date of dates) for (const slot of thread.postingSlots) {
    const now = new Date(at(`${date} ${slot}`).getTime() + 35 * 60000); // late runs still get their joke
    const d = decide({ posts, now, thread, jokes: unusedJokes(bank, posts) });
    assert.equal(d.post, true);
    if (d.funny) used.push(d.joke); else assert.equal(d.joke, undefined);
    if (!d.funny && !d.target) assert.equal(d.friend, true);
    posts.push({ id: date + slot, timestamp: now.toISOString(), text: (d.funny ? bank.find((j) => j.id === d.joke).text : slot + date) + markFor(d) });
  }
  assert.deepEqual(used, bank.map((j) => j.id));
});
