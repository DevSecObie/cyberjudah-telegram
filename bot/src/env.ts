export type Env = {
  DB: D1Database;
  /** The site's own D1 database (cyberjudah): teaching_passages and teaching_refs, filled by the cyberjudah repository. */
  TEACH: D1Database;
  SUBS: KVNamespace;
  /** The YouTube channel whose live stream is the class on the air (a UC… id). */
  LIVE_CHANNEL?: string;
  ASSETS: Fetcher;
  AI: Ai;
  VEC: Vectorize;
  AUDIO: R2Bucket;
  /** Our own copies of the public-domain library PDFs (library/<item>.pdf); archive.org when unset or missing. */
  LIBRARY?: R2Bucket;
  /** Or a plain HTTPS file host holding the same library/<item>.pdf files. */
  LIBRARY_ORIGIN?: string;
  DATA_ORIGIN: string;
  BIBLE_STRONG_WEB?: string;
  SITE_URL: string;
  /** The Mini App's direct link from @BotFather (https://t.me/<bot>/<app>); empty until /newapp. */
  APP_URL: string;
  /** This Worker's public URL (https://cyberjudah-telegram.<account>.workers.dev), for web_app buttons sent by the cron. */
  WORKER_URL: string;
  /** The repository the transcripts are read from (owner/name); DevSecObie/cyberjudah when unset. */
  TRANSCRIPTS_REPO?: string;
  BOT_TOKEN: string;
  /** Server-only signing credential for the existing Telegram account. */
  FIREBASE_SERVICE_ACCOUNT?: string;
  /** The FCM topic new class alerts go to (class-alerts.ts); alerts are off when unset. */
  CLASS_ALERTS_TOPIC?: string;
  FIREBASE_AUTH_LIMIT?: RateLimit;
  /** Verification of Firebase sessions, separate from infrequent link/token issuance. */
  FIREBASE_SESSION_LIMIT?: RateLimit;
  /** Signed-in app requests per person per minute, counted after the sign-in is verified. */
  FIREBASE_UID_LIMIT?: RateLimit;
  /** End-to-end tests only: a loopback Firestore emulator (127.0.0.1:…, app/firebase/firebase.json), read
   * and written by mydata.ts's account-sync export and deletion instead of real Firestore. Ignored unless
   * loopback. */
  FIRESTORE_EMULATOR_HOST?: string;
  /** Telegram OIDC website login; register the exact HTTPS callback with BotFather. */
  TELEGRAM_LOGIN_CLIENT_ID?: string;
  TELEGRAM_LOGIN_CLIENT_SECRET?: string;
  WEBHOOK_SECRET: string;
  /** Set as a Worker secret from the ANTHROPIC_API_KEY repository secret: Ask CyberJudah answers with Claude; without it, with Llama on Workers AI. */
  ANTHROPIC_API_KEY?: string;
  ANTHROPIC_BASE_URL?: string;
  /** The Claude model Ask CyberJudah answers every reader with by default (claude-sonnet-5 when unset). */
  CLAUDE_MODEL?: string;
  /** The default model for an admin account. */
  CLAUDE_MODEL_ADMIN?: string;
  /** Ask's pay-as-you-go balance (shared/credits.mjs creditConfig documents each). */
  ASK_USD_PER_STAR?: string; ASK_MARGIN?: string; ASK_TOPUPS_USD?: string; ASK_UNIFIED_BILLING_FEE?: string; ASK_CONFIRM_ABOVE_USD?: string; ASK_MAX_REQUEST_USD?: string;
  ASK_EMBED_USD_PER_MTOK?: string; ASK_RERANK_USD_PER_MTOK?: string; ASK_VECTOR_USD_PER_MDIMS?: string;
  /** Set to off to stop native Ask inference without affecting reading or saved chats. */
  ASK_APP_ENABLED?: string;
  /** Coverage calibration: unset/"shadow" logs numeric decisions; only "enforce" gates answers. */
  ASK_COVERAGE_MODE?: string;
  /** Model admission: off bypasses, shadow (default) logs model IDs only, enforce filters/refuses. */
  ASK_MODEL_ALLOWLIST_MODE?: string;
  /** All admin model answers share this separately reserved UTC-day pool; default $10. */
  ASK_ADMIN_DAILY_USD_CAP?: string;
  /** Routing (ai.mjs routeOf), when the reader has not chosen a model: the lighter Claude model for light questions, the stronger free model for deep ones. */
  CLAUDE_MODEL_LIGHT?: string; ASK_FREE_DEEP_MODEL?: string;
  /** The app's Ask engine: "agent" (default, as cyberjudah.io/app answers) or "study" (the study cards). */
  APP_ASK_ENGINE?: string;
  ASK_BILLING?: string; ASK_FREE_MODEL?: string; ASK_FREE_MODELS?: string;
  /** Free-answer budgets: research rounds (3), per-answer estimate ceiling (0.05), and a shared UTC-day allowance (0.11) reserved before non-admin free answers run. Other account AI usage is separate. */
  ASK_FREE_MAX_ROUNDS?: string; ASK_FREE_MAX_USD?: string; ASK_FREE_DAILY_USD_CAP?: string;
  /** Claude for every signed-in app reader (ai.ts claudeForReaders): "on" turns it on; its own daily and per-answer dollar caps. */
  ASK_CLAUDE_FOR_READERS?: string; ASK_CLAUDE_DAILY_USD_CAP?: string; ASK_CLAUDE_MAX_USD?: string; ASK_CLAUDE_TOTAL_USD_CAP?: string;
  /** Sybil backstop: Ask requests per IP per day (1000); per-request telemetry retention in days (180); daily D1 write-contention events before the health check pages (50). */
  ASK_IP_DAILY_LIMIT?: string; ASK_DAILY_LIMIT?: string; CREDIT_USAGE_RETENTION_DAYS?: string; CREDITS_CONTENTION_ALERT?: string;
  /** Search AI answers per reader per day (20), counted under the pseudonymous ID. */
  SEARCH_AI_DAILY_LIMIT?: string;
  /** Reader IDs, comma-separated, that skip that per-reader count. Production and staging list the release check's synthetic reader (1). */
  SEARCH_AI_QUOTA_EXEMPT?: string;
  /** Catalog model for the owner-funded, library-only search answer. Unset uses ASK_FREE_MODEL. */
  SEARCH_AI_MODEL?: string;
  /** "off" stops the search-words model in retrieve (ai.ts searchWords); RETRIEVE_WORDS_MODEL changes it. */
  RETRIEVE_WORDS?: string;
  RETRIEVE_WORDS_MODEL?: string;
  SEARCH_AI_FREE_ONLY?: string;
  /** End-to-end tests only: "on" lets a request name its moment (x-e2e-now), to test the Sabbath pause on any day. Never set in wrangler.jsonc. */
  E2E_CLOCK?: string;
  /** End-to-end tests only: "off" keeps /privacy and /terms as the Mini App's own screens. `wrangler dev` reports every request as cyberjudah.io (it takes the host from "routes"), so the host check alone would serve the site's legal pages there. Never set in wrangler.jsonc. */
  SITE_LEGAL_PAGES?: string;
  /** Telegram user ids (comma-separated) allowed to edit notes from the app. They also receive the hourly health-check pages. */
  ADMIN_IDS?: string;
  /** Donations ("Support CyberJudah", billing.ts donationsConfig): "off" turns off the feature without a deploy (on when unset). The owner's own HTTPS donation link; empty until the owner sets it. */
  DONATIONS_ON?: string; DONATION_URL?: string;
  /** The Stars a giver may name for a donation, besides the presets: at least 1 (default 1); optionally capped (unset means no app-imposed ceiling beyond Telegram's own). */
  DONATE_MIN_STARS?: string; DONATE_MAX_STARS?: string;
  /** Fine-grained token scoped only to the app repository. */
  APP_REPO_TOKEN?: string;
  /** Loopback GitHub stand-in, used only with E2E_CLOCK=on. */
  CMS_GITHUB_API_ROOT?: string;
  /** D1 storage alert threshold in bytes (default 8 GB); the hourly self-check pages when the search database passes it. */
  D1_SIZE_ALERT_BYTES?: string;
  /** Set as a Worker secret from the CYBERJUDAH_TOKEN repository secret: a fine-grained GitHub token with contents write on the cyberjudah repository, for edits made in the app. */
  CYBERJUDAH_TOKEN?: string;
  /** Web Push for reading reminders (Worker secrets, base64url): the P-256 public key the browser subscribes with, its private key, and the contact (mailto: or https:) push services are given. Without them push is offered as unavailable. */
  VAPID_PUBLIC_KEY?: string;
  VAPID_PRIVATE_KEY?: string;
  VAPID_SUBJECT?: string;
  /** End-to-end tests only: a loopback Bot API and push service (http://127.0.0.1:…). Ignored unless loopback. */
  TELEGRAM_API_ROOT?: string;
  /** The name of a Cloudflare AI Gateway to send Claude and Workers AI calls through (logs, analytics, rate limits). Not a secret; unset means direct. */
  AI_GATEWAY?: string;
  /** Worker secret, added by the owner only: an AI Gateway token (Run permission), so Claude's calls can go through an authenticated gateway. Without it Claude is called directly. */
  CF_AIG_TOKEN?: string;
  /** Worker secret, set once and never changed: the key behind pseudonymous record IDs and sealed conversations (privacy.ts). */
  PRIVACY_KEY?: string;
  /** Worker secret shared with the Mini App's Worker: it signs each reader's address so per-address limits see the reader, not the relay (client-ip.ts). Without it the connecting address is used. */
  MINIAPP_CLIENT_IP_KEY?: string;
  /** Worker secret, only while rotating MINIAPP_CLIENT_IP_KEY: the old value, still accepted. Delete it once both Workers have the new one. */
  MINIAPP_CLIENT_IP_KEY_PREVIOUS?: string;
  /** Who pays for Claude: "cloudflare" (Unified Billing, from the account's AI Gateway credits; needs AI_GATEWAY and CF_AIG_TOKEN, sends no Anthropic key) or anything else for the ANTHROPIC_API_KEY secret. Not a secret. */
  CLAUDE_BILLING?: string;
  PUSH_TEST_ORIGIN?: string;
  /** Workers Rate Limiting binding for the reading-reminder endpoints (wrangler.jsonc "ratelimits"). */
  REMIND_LIMIT?: RateLimit;
  /** Note/answer PDF uploads to the authenticated person's own chat: five per minute per edge. */
  PDF_UPLOAD_LIMIT?: RateLimit;
  /** Public, read-only native library requests; 60 per IP per minute at each edge location. */
  READER_LIMIT?: RateLimit;
  /** Worker secret, set by the owner only: the key the private MCP server at /mcp asks for (mcp.ts). Unset, /mcp answers nothing. */
  MCP_KEY?: string;
  /** Calls to /mcp a minute, per caller (mcp.ts). */
  MCP_LIMIT?: RateLimit;
  /** "1" opens /mcp to anyone without a key (read-only, still rate limited per address); unset, only the owner's key or sign-in. */
  MCP_PUBLIC?: string;
};

/** A daily-verse subscription, KV key sub:<userId>. hour is local, tz the offset in minutes. */
/** Only waitUntil is needed; Hono and workers-types disagree on the full ExecutionContext shape. */
export type Exec = { waitUntil(p: Promise<unknown>): void };

/** A daily-verse subscriber: their chat, the local hour they chose, their offset in minutes east of UTC
 *  (older apps) and, when the app sent one, their IANA time zone (it follows daylight saving). The
 *  local date the verse was last sent is kept apart, under sentKeyOf (subscribe.ts). */
export type Sub = { chatId: number; hour: number; tz: number; zone?: string };
