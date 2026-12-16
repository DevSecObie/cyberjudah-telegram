import { classCorrections, applyClassCorrection } from "./class-corrections";
import { dataJson } from "./data";
import type { Env, Exec } from "./env";
import { ftsExpr, parseQuery } from "./search";
import { FEEDS, noteUrl, passageExcerpt } from "./teachings.mjs";
import { chunkSegments } from "./transcripts.mjs";

/**
 * The site's /teachings search and its "where was this chapter taught", read from the site's
 * own D1 database (env.TEACH, the `cyberjudah` database the cyberjudah repository fills), so
 * the app and the site answer alike and nothing is loaded twice.
 */
export type TeachingHit = { title: string; matchedTitle: string; excerpt: string; feed: string; date: string; video: string; start: number; note: string; timing: "caption" | "passage" };
export type TeachingsResult = { ok: true; q: string; feed: string; page: number; mode?: "strict" | "loose"; hits: TeachingHit[]; more: boolean; ms: number } | { ok: false; reason: string };
type Row = { title: string; matchedTitle: string; matchedText: string; feed: string; date: string; video: string; start: number; note: string | null; cues: string | null };

export async function searchTeachings(env: Env, q: string, feed: string, page: number): Promise<TeachingsResult> {
  const t0 = Date.now();
  const text = q.slice(0, 200);
  const parsed = parseQuery(text);
  const f = FEEDS.includes(feed) ? feed : "";
  if (!parsed.terms.length && !parsed.phrases.length) return { ok: true, q: text, feed: f, page, hits: [], more: false, ms: 0 };
  const sql = `SELECT title, highlight(teaching_passages,0,char(57344),char(57345)) AS matchedTitle, highlight(teaching_passages,1,char(57344),char(57345)) AS matchedText, feed, date, video, start, note, cues FROM teaching_passages WHERE teaching_passages MATCH ?1 AND (?2 = '' OR feed = ?2) ORDER BY bm25(teaching_passages,4,1), rowid LIMIT 21 OFFSET ?3`;
  try {
    // All the words (and what means the same); then, if that finds nothing, any of them; then the
    // words as beginnings, since the captions hear a name a little differently than it is spelled.
    const passes = [ftsExpr(parsed, "AND")];
    if (parsed.terms.length + parsed.phrases.length > 1) passes.push(ftsExpr(parsed, "OR"));
    if (parsed.terms.some((t) => t.length >= 3)) passes.push(ftsExpr(parsed, "AND", "all"));
    let results: Row[] = [], mode: "strict" | "loose" = "strict";
    for (const [i, expr] of passes.entries()) {
      results = (await env.TEACH.prepare(sql).bind(expr, f, page * 20).all<Row>()).results;
      if (results.length || page > 0) { mode = i ? "loose" : "strict"; break; }
    }
    const corrections = await classCorrections(env);
    const hits = results.slice(0, 20).map(({ matchedText, cues, note, ...hit }) => ({ ...hit, note: noteUrl(note), ...passageExcerpt(matchedText, cues, hit.start) })).map(row => applyClassCorrection(row, corrections));
    return { ok: true, q: text, feed: f, page, mode, hits, more: results.length > 20, ms: Date.now() - t0 };
  } catch (e) {
    console.error(JSON.stringify({ event: "teachings_failed", elapsedMs: Date.now() - t0, message: (e as Error).message?.slice(0, 120) }));
    return { ok: false, reason: "unavailable" };
  }
}

/** A class's own words found by keyword for Ask: the passage text (at most `chars`, centred on
 *  the first match) and the second its first matching caption was said. */
export type SpokenHit = { title: string; feed: string; date: string; video: string; t: number; note: string; text: string };
const FEED_KIND: Record<string, string> = { classes: "class", captains: "captains", history: "history" };
export async function spokenPassages(env: Env, keywords: string, limit = 20, chars = 1400): Promise<SpokenHit[]> {
  const parsed = parseQuery(keywords.slice(0, 200));
  if (!parsed.terms.length && !parsed.phrases.length) return [];
  const sql = `SELECT title, highlight(teaching_passages,1,char(57344),char(57345)) AS marked, feed, date, video, start, note, cues FROM teaching_passages WHERE teaching_passages MATCH ?1 ORDER BY bm25(teaching_passages,4,1), rowid LIMIT ?2`;
  // Every word first; when that finds too little, any of them (bm25 still puts rows with more of
  // the words first).
  const passes = [ftsExpr(parsed, "AND")];
  if (parsed.terms.length + parsed.phrases.length > 1) passes.push(ftsExpr(parsed, "OR"));
  const seen = new Set<string>(), out: SpokenHit[] = [];
  for (const expr of passes) {
    const rows = (await env.TEACH.prepare(sql).bind(expr, limit).all<{ title: string; marked: string; feed: string; date: string | null; video: string; start: number; note: string | null; cues: string | null }>()).results;
    for (const r of rows) {
      const key = `${r.video}|${r.start}`;
      if (seen.has(key) || out.length >= limit) continue;
      seen.add(key);
      const plain = r.marked.replace(/[]/g, "");
      const first = r.marked.indexOf("");
      const from = plain.length <= chars || first < 0 ? 0 : Math.max(0, Math.min(first - Math.floor(chars / 3), plain.length - chars));
      const text = plain.slice(from, from + chars).replace(/^\S*\s/, from > 0 ? "" : "$&").trim();
      out.push({ title: r.title, feed: FEED_KIND[r.feed] ?? r.feed, date: r.date ?? "", video: r.video, t: passageExcerpt(r.marked, r.cues, r.start).start, note: noteUrl(r.note), text });
    }
    if (out.length >= Math.min(limit, 8)) break;
  }
  const corrections = await classCorrections(env).catch(() => null);
  return corrections ? out.map((row) => applyClassCorrection(row, corrections)) : out;
}

export type TaughtRow ={ first: number; last: number | null; video: string; start: number; timing: string; title: string; feed: string; date: string; note: string; heard: string };
const taughtSql = `WITH hits AS (
  SELECT * FROM teaching_refs WHERE slug = ?1 AND chapter = ?2
    AND (?3 = '[]' OR EXISTS (SELECT 1 FROM json_each(?3) AS v WHERE v.value BETWEEN first AND coalesce(last, first)))
), top AS (
  SELECT video, count(*) AS n, max(coalesce(date, '')) AS d FROM hits GROUP BY video ORDER BY n DESC, d DESC, video LIMIT 100
)
SELECT h.first, h.last, h.video, h.start, h.timing, h.title, h.feed, h.date, h.note, h.heard,
  (SELECT count(DISTINCT video) FROM hits) AS total
FROM hits AS h JOIN top USING (video) ORDER BY top.n DESC, top.d DESC, h.video, h.start`;

/** The recordings that taught a chapter (or the verses), most first, with every moment each did. */
export async function taughtIn(env: Env, slug: string, chapter: number, verses: number[]): Promise<{ ok: true; rows: TaughtRow[]; total: number } | { ok: false; reason: string }> {
  try {
    const res = await env.TEACH.prepare(taughtSql).bind(slug, chapter, JSON.stringify(verses)).all<TaughtRow & { total: number }>();
    const corrections = await classCorrections(env);
    return { ok: true, rows: res.results.map((r) => applyClassCorrection({ ...r, note: noteUrl(r.note) }, corrections)), total: res.results[0]?.total ?? 0 };
  } catch { return { ok: false, reason: "unavailable" }; }
}

export type TranscriptWindow = { ok: true; video: string; kind: string; title: string; url: string; date: string; duration: number | null; t: number; chunks: { t: number; text: string }[] } | { ok: false; reason: string };
const DIRS: [string, string][] = [["blog/transcripts", "class"], ["captains/transcripts", "captains"], ["history/transcripts", "history"]];

type TranscriptFile = { title?: string; cleanTitle?: string; date?: string | null; duration?: number | null; slug?: string; segments?: [number, string][] };

/** The recording's transcript file from the repository (cached a day), with the feed it came from. */
export async function loadTranscript(env: Env, video: string, ctx?: Exec): Promise<{ kind: string; file: TranscriptFile } | { error: "unavailable" | "not-found" }> {
  const repo = env.TRANSCRIPTS_REPO ?? "DevSecObie/cyberjudah";
  for (const [dir, kind] of DIRS) {
    const url = `https://raw.githubusercontent.com/${repo}/main/${dir}/${encodeURIComponent(video)}.json`;
    const cache = caches.default;
    let res = await cache.match(url);
    if (!res) {
      const live = await fetch(url);
      if (live.status === 404) continue;
      if (!live.ok) return { error: "unavailable" };
      res = new Response(live.body, live);
      res.headers.set("cache-control", "public, max-age=86400");
      const put = cache.put(url, res.clone());
      if (ctx) ctx.waitUntil(put); else await put;
    }
    return { kind, file: await res.json<TranscriptFile>() };
  }
  return { error: "not-found" };
}

/** One caption correction: [segment index, second, the caption's words, the corrected words, rule]. */
export type CaptionCorrection = [number, number, string, string, string];

/**
 * The clear transcription errors found in a recording's captions ("second edges" for 2 Esdras),
 * from data/transcripts/corrections.json (scripts/transcripts/corrections.py), cached a day.
 * The captions themselves are never changed; these are shown beside them.
 */
export async function captionCorrections(env: Env, video: string, ctx?: Exec): Promise<CaptionCorrection[]> {
  const repo = env.TRANSCRIPTS_REPO ?? "DevSecObie/cyberjudah";
  const url = `https://raw.githubusercontent.com/${repo}/main/data/transcripts/corrections.json`;
  try {
    const cache = caches.default;
    let res = await cache.match(url);
    if (!res) {
      const live = await fetch(url);
      if (!live.ok) return [];
      res = new Response(live.body, live);
      res.headers.set("cache-control", "public, max-age=86400");
      const put = cache.put(url, res.clone());
      if (ctx) ctx.waitUntil(put); else await put;
    }
    const all = await res.json<Record<string, CaptionCorrection[]>>();
    return all[video] ?? [];
  } catch { return []; }
}

/** The captions around a moment, from the recording's transcript file in the repository (cached a day). */
export async function transcriptAround(env: Env, video: string, t: number, ctx?: Exec, span = 120): Promise<TranscriptWindow> {
  const got = await loadTranscript(env, video, ctx);
  if ("error" in got) return { ok: false, reason: got.error };
  const { kind, file } = got;
  const chunks = chunkSegments(file.segments ?? []).filter((c) => c.t >= t - span && c.t <= t + span);
  const note = await noteFor(env, video, ctx);
  return applyClassCorrection({ ok: true as const, video, kind, title: note?.title || file.cleanTitle || file.title || video, url: note?.url ?? "", date: file.date ?? note?.date ?? "", duration: file.duration ?? null, t, chunks }, await classCorrections(env));
}

/**
 * A class moment with the words around it: what was said from a few seconds before the moment to
 * about a minute and a half after, so a quote is read in context rather than cut mid-thought. The
 * moment itself does not move. The passage as it was when the transcript can't be read in time.
 */
export async function inContext<T extends { video?: string; t?: number; text: string }>(env: Env, passage: T, ctx?: Exec, before = 10, after = 100, chars = 2400): Promise<T> {
  if (!passage.video || passage.t == null) return passage;
  const got = await loadTranscript(env, passage.video, ctx).catch(() => null);
  if (!got || "error" in got) return passage;
  const at = passage.t;
  const words = (got.file.segments ?? []).filter(([t, s]) => typeof t === "number" && typeof s === "string" && t >= at - before && t <= at + after).map(([, s]) => s.replace(/\s+/g, " ").trim()).filter(Boolean).join(" ");
  // Only ever more of the same moment: a window shorter than what was found is not used.
  return words.length > passage.text.length ? { ...passage, text: words.length > chars ? `${words.slice(0, chars).replace(/\s+\S*$/, "")} …` : words } : passage;
}

type IndexedNote ={ kind?: string; url?: string; title?: string; date?: string | null; videoId?: string | null; teacher?: string | null };
let notesByVideo: { origin: string; at: number; map: Map<string, IndexedNote> } | null = null;
/** The published notes (api/notes/index.json) by their recording, refreshed hourly. */
async function notesIndex(env: Env, ctx?: Exec): Promise<Map<string, IndexedNote> | null> {
  if (!env.DATA_ORIGIN) return null;
  if (notesByVideo && notesByVideo.origin === env.DATA_ORIGIN && Date.now() - notesByVideo.at < 3_600_000) return notesByVideo.map;
  const rows = await dataJson<IndexedNote[]>(env, "/api/notes/index.json", ctx).catch(() => null);
  if (!Array.isArray(rows)) return notesByVideo?.map ?? null;
  const map = new Map<string, IndexedNote>();
  for (const row of rows) if (row.videoId && row.url && !map.has(row.videoId)) map.set(row.videoId, row);
  notesByVideo = { origin: env.DATA_ORIGIN, at: Date.now(), map };
  return map;
}

/**
 * The page a recording has, when it is written up: the published notes index first (every note,
 * as soon as it is published), then teaching_refs' note column for recordings the index misses.
 */
export async function noteFor(env: Env, video: string, ctx?: Exec): Promise<{ url: string; title: string; date: string; teacher?: string } | null> {
  const indexed = (await notesIndex(env, ctx).catch(() => null))?.get(video);
  if (indexed?.url) return { url: indexed.url, title: indexed.title ?? "", date: indexed.date ?? "", ...(indexed.teacher ? { teacher: indexed.teacher } : {}) };
  try {
    const row = await env.TEACH.prepare("SELECT note, title, date FROM teaching_refs WHERE video = ?1 AND note IS NOT NULL LIMIT 1").bind(video).first<{ note: string; title: string; date: string }>();
    return row?.note ? { url: noteUrl(row.note), title: row.title, date: row.date ?? "" } : null;
  } catch { return null; }
}
