#!/usr/bin/env node
/**
 * Scores what Ask's retrieval returned for the known-item questions in evals/retrieval-gold.json.
 * Each question was written from one class's precept pass; `gold` is that class's recording and
 * `also` every other class with a precept pass on the same verse.
 *
 *   node scripts/eval-retrieval.mjs results.json [--k 8]
 *
 * results.json maps a question id to the passages retrieval returned, best first:
 *   { "g00": [{ "video": "AbCdEf123_-", "teacher": "Bishop ..." }, { "kind": "verse" }], ... }
 * (find_teaching on the CyberJudah MCP server returns them in that order.) Questions with no
 * results entry are left out of the scores, so a partial run is still a fair comparison.
 */
import { readFileSync } from "node:fs";

export function score(gold, results, k = 8) {
  const rows = gold.questions.filter((q) => Array.isArray(results[q.id]));
  let hit = 0, reciprocal = 0, sameVerse = 0, leaders = 0, slots = 0, repeats = 0;
  for (const q of rows) {
    const top = results[q.id].slice(0, k);
    const videos = top.map((p) => p.video ?? null);
    const rank = videos.indexOf(q.gold[0]) + 1;
    if (rank) { hit++; reciprocal += 1 / rank; }
    if (videos.some((v) => v && (q.gold.includes(v) || q.also.includes(v)))) sameVerse++;
    leaders += top.filter((p) => /^(bishop|deacon)\b/i.test(p.teacher ?? "")).length;
    slots += top.length;
    const recorded = videos.filter(Boolean);
    repeats += recorded.length - new Set(recorded).size;
  }
  const n = rows.length || 1;
  return { questions: rows.length, k, hit: hit / n, mrr: reciprocal / n, sameVerse: sameVerse / n, bishopsDeacons: slots ? leaders / slots : 0, repeatedRecordingSlots: repeats };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const file = process.argv[2];
  if (!file) { console.error("usage: eval-retrieval.mjs results.json [--k 8]"); process.exit(2); }
  const k = Number(process.argv[process.argv.indexOf("--k") + 1]) || 8;
  const gold = JSON.parse(readFileSync(new URL("../evals/retrieval-gold.json", import.meta.url), "utf8"));
  console.log(JSON.stringify(score(gold, JSON.parse(readFileSync(file, "utf8")), k), null, 2));
}
