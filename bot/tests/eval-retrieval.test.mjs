import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { score } from "../scripts/eval-retrieval.mjs";

const gold = JSON.parse(readFileSync(new URL("../evals/retrieval-gold.json", import.meta.url), "utf8"));

test("every known-item question has one gold recording, a valid id, and no repeated question", () => {
  const ids = new Set();
  for (const q of gold.questions) {
    assert.ok(!ids.has(q.id), q.id); ids.add(q.id);
    assert.equal(q.gold.length, 1);
    assert.match(q.gold[0], /^[\w-]{11}$/);
    assert.ok(q.q.length > 10 && !q.also.includes(q.gold[0]));
  }
  assert.ok(gold.questions.length >= 40);
});

test("retrieval is scored on the gold recording's rank, the same verse, and the Bishops' and Deacons' share", () => {
  const fixture = { questions: [{ id: "a", gold: ["AAAAAAAAAAA"], also: ["BBBBBBBBBBB"] }, { id: "b", gold: ["CCCCCCCCCCC"], also: [] }, { id: "c", gold: ["DDDDDDDDDDD"], also: [] }] };
  const s = score(fixture, { a: [{ video: "BBBBBBBBBBB", teacher: "Bishop" }, { video: "AAAAAAAAAAA" }, { video: "AAAAAAAAAAA" }], b: [{ kind: "verse" }, { video: "EEEEEEEEEEE", teacher: "Deacon" }] }, 8);
  assert.equal(s.questions, 2);
  assert.equal(s.hit, 0.5);
  assert.equal(s.mrr, 0.25);
  assert.equal(s.sameVerse, 0.5);
  assert.equal(s.bishopsDeacons, 2 / 5);
  assert.equal(s.repeatedRecordingSlots, 1);
});
