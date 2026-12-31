// Pure client-side .env -> .env.example converter. Zero network calls.
// Works both in the browser and as a CommonJS module for unit tests.
(() => {
  const SECRET_VALUE_RE = /(?:^|[\s"'=:])(sk_(?:live|test)_[0-9a-zA-Z]{10,}|pk_(?:live|test)_[0-9a-zA-Z]{10,}|rk_(?:live|test)_[0-9a-zA-Z]{10,}|whsec_[0-9a-zA-Z]{10,}|sk-(?:proj-|ant-|svcacct-)?[0-9a-zA-Z_-]{16,}|AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}|gh[pousr]_[0-9a-zA-Z]{20,}|github_pat_[0-9a-zA-Z_]{20,}|glpat-[0-9a-zA-Z_-]{16,}|xox[baprs]-[0-9a-zA-Z-]{10,}|SG\.[0-9a-zA-Z_-]{16,}|AIza[0-9A-Za-z_-]{30,}|hf_[0-9a-zA-Z]{20,}|npm_[0-9a-zA-Z]{20,}|re_[0-9a-zA-Z_]{16,}|polar_(?:oat|whs)_[0-9a-zA-Z_-]{12,}|eyJ[0-9A-Za-z_-]{10,}\.[0-9A-Za-z_-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/;
  const SECRET_NAME_RE = /(?:SECRET|TOKEN|PASSWORD|PASSWD|PWD|API_?KEY|PRIVATE_?KEY|ACCESS_?KEY|AUTH|CREDENTIAL|SIGNING|WEBHOOK|SESSION|COOKIE|ENCRYPTION|SALT|PEPPER|CLIENT_SECRET|MASTER_KEY|SEED|MNEMONIC|BEARER|CERT|PEM|SMTP_PASS|DB_PASS|DATABASE_PASSWORD)/i;
  const SAFE_NAME_RE = /^(?:PORT|HOST|HOSTNAME|BIND_HOST|NODE_ENV|APP_ENV|RAILS_ENV|FLASK_ENV|DJANGO_ENV|ENV|ENVIRONMENT|LOG_LEVEL|LOG_FORMAT|DEBUG|VERBOSE|TZ|TIMEZONE|LOCALE|LANG|CURRENCY|REGION|AWS_REGION|AWS_DEFAULT_REGION|APP_NAME|APP_PORT|API_PORT|WEB_PORT|WORKERS|CONCURRENCY|MAX_CONNECTIONS|POOL_SIZE|TIMEOUT(?:_MS|_SEC)?|CACHE_TTL|RATE_LIMIT(?:_\w+)?|FEATURE_\w+|ENABLE_\w+|DISABLE_\w+|NEXT_PUBLIC_APP_NAME|VITE_APP_NAME)$/i;
  const SAFE_VALUE_RE = /^(?:true|false|yes|no|on|off|\d{1,6}|development|production|staging|test|local|localhost|127\.0\.0\.1|0\.0\.0\.0|debug|info|warn|warning|error|trace|json|text|utc|en|en-us|us-east-1|us-west-2|eu-central-1|eu-west-1)$/i;
  const URL_WITH_CREDS_RE = /^([a-z][a-z0-9+.-]*:\/\/)([^/@\s]+):([^@\s]+)@([^/\s:?#]+)(:\d+)?(\/[^\s?#]*)?(\?[^\s#]*)?(#[^\s]*)?$/i;
  const URL_NO_USER_PASS_RE = /^([a-z][a-z0-9+.-]*:\/\/):([^@\s]+)@([^/\s:?#]+)(:\d+)?(\/[^\s?#]*)?(\?[^\s#]*)?(#[^\s]*)?$/i;
  const LOCAL_URL_RE = /^https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0)(?::\d{1,5})?(?:\/[^\s?#@]*)?$/i;

  function looksLikeSecret(value) {
    const v = String(value ?? "").trim();
    if (!v) return false;
    if (SECRET_VALUE_RE.test(v)) return true;
    // Long mixed-character token with no spaces (likely key, hash, or random secret)
    if (v.length >= 24 && !/\s/.test(v) && /[a-z]/i.test(v) && /\d/.test(v) && !/^https?:\/\//i.test(v) && !/^\/[\w./-]+$/.test(v)) return true;
    return false;
  }

  function sanitizeUrl(value) {
    const v = String(value ?? "").trim();
    const m1 = v.match(URL_WITH_CREDS_RE);
    if (m1) {
      const [, scheme, , , host, port = "", pathname = "", query = ""] = m1;
      const safeHost = /^(?:localhost|127\.0\.0\.1|db|postgres|mysql|redis|mongo)$/i.test(host) ? host : "your-host";
      const safeQuery = query ? query.replace(/([?&](?:password|pass|token|secret|key|auth)=)[^&]*/gi, "$1CHANGE_ME") : "";
      return `${scheme}user:CHANGE_ME@${safeHost}${port}${pathname}${safeQuery}`;
    }
    const m2 = v.match(URL_NO_USER_PASS_RE);
    if (m2) {
      const [, scheme, , host, port = "", pathname = "", query = ""] = m2;
      const safeHost = /^(?:localhost|127\.0\.0\.1|redis)$/i.test(host) ? host : "your-host";
      return `${scheme}:CHANGE_ME@${safeHost}${port}${pathname}${query}`;
    }
    return null;
  }

  function isSafeDefault(key, rawValue) {
    if (!rawValue) return true;
    if (SECRET_NAME_RE.test(key)) return false;
    if (looksLikeSecret(rawValue)) return false;
    if (URL_WITH_CREDS_RE.test(rawValue) || URL_NO_USER_PASS_RE.test(rawValue)) return false;
    if (LOCAL_URL_RE.test(rawValue)) return true;
    if (SAFE_NAME_RE.test(key) && (SAFE_VALUE_RE.test(rawValue) || rawValue.length <= 32)) return true;
    return false;
  }

  function makePlaceholder(key, mode) {
    if (mode === "blank") return "";
    if (mode === "braces") return `{{${key.toUpperCase()}}}`;
    const clean = key.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "value";
    return `your_${clean}`;
  }

  function splitUnquotedComment(rest) {
    let inSingle = false, inDouble = false;
    for (let i = 0; i < rest.length; i++) {
      const ch = rest[i];
      if (ch === "\\" && inDouble) { i++; continue; }
      if (ch === "'" && !inDouble) inSingle = !inSingle;
      else if (ch === '"' && !inSingle) inDouble = !inDouble;
      else if (ch === "#" && !inSingle && !inDouble && (i === 0 || /\s/.test(rest[i - 1]))) {
        return [rest.slice(0, i).trimEnd(), rest.slice(i)];
      }
    }
    return [rest.trimEnd(), ""];
  }

  function convertEnv(input, opts = {}) {
    const mode = opts.mode || "placeholders"; // placeholders | blank | braces
    const keepSafe = opts.keepSafe !== false;
    const keepComments = opts.keepComments !== false;
    const redactUrls = opts.redactUrls !== false;

    const srcLines = String(input ?? "").replace(/\r\n?/g, "\n").split("\n");
    const out = [];
    const stats = { totalVars: 0, stripped: 0, kept: 0, urlsRedacted: 0, comments: 0 };

    for (let i = 0; i < srcLines.length; i++) {
      const line = srcLines[i];
      const trimmed = line.trim();
      if (!trimmed) {
        out.push({ text: "", kind: "blank" });
        continue;
      }
      if (trimmed.startsWith("#")) {
        if (keepComments) {
          out.push({ text: line, kind: "comment" });
          stats.comments++;
        }
        continue;
      }

      const m = line.match(/^(\s*(?:export\s+)?)([A-Za-z_][A-Za-z0-9_.-]*)(\s*=\s*)(.*)$/);
      if (!m) {
        out.push({ text: line, kind: "other" });
        continue;
      }

      const [, prefix, key, eq, rest] = m;
      stats.totalVars++;

      // Handle multiline double-quoted or single-quoted values (e.g. PEM keys)
      let rawVal = rest;
      let quote = "";
      let trailingComment = "";
      if (rest.startsWith('"') || rest.startsWith("'")) {
        quote = rest[0];
        let body = rest.slice(1);
        let closed = false;
        const findClose = (s) => {
          for (let j = 0; j < s.length; j++) {
            if (s[j] === "\\" && quote === '"') { j++; continue; }
            if (s[j] === quote) return j;
          }
          return -1;
        };
        let closeIdx = findClose(body);
        if (closeIdx >= 0) {
          rawVal = body.slice(0, closeIdx);
          const after = body.slice(closeIdx + 1).trim();
          if (after.startsWith("#")) trailingComment = after;
          closed = true;
        } else {
          const chunks = [body];
          while (i + 1 < srcLines.length) {
            i++;
            const next = srcLines[i];
            const idx = findClose(next);
            if (idx >= 0) {
              chunks.push(next.slice(0, idx));
              const after = next.slice(idx + 1).trim();
              if (after.startsWith("#")) trailingComment = after;
              closed = true;
              break;
            }
            chunks.push(next);
          }
          rawVal = chunks.join("\n");
        }
        if (!closed) rawVal = rest.slice(1);
      } else {
        const [valPart, commentPart] = splitUnquotedComment(rest);
        rawVal = valPart.trim();
        trailingComment = commentPart;
      }

      const commentSuffix = keepComments && trailingComment ? ` ${trailingComment}` : "";

      if (!rawVal) {
        out.push({ text: `${prefix}${key}${eq}${quote ? quote + quote : ""}${commentSuffix}`, kind: "kept", key, value: "" });
        stats.kept++;
        continue;
      }

      if (redactUrls) {
        const cleanUrl = sanitizeUrl(rawVal);
        if (cleanUrl) {
          const valOut = mode === "blank" ? "" : cleanUrl;
          const wrapped = quote && valOut ? `${quote}${valOut}${quote}` : valOut;
          out.push({ text: `${prefix}${key}${eq}${wrapped}${commentSuffix}`, kind: "redacted", key, value: wrapped, lead: `${prefix}${key}${eq}`, tail: commentSuffix });
          stats.stripped++;
          stats.urlsRedacted++;
          continue;
        }
      }

      if (keepSafe && isSafeDefault(key, rawVal)) {
        const wrapped = quote ? `${quote}${rawVal}${quote}` : rawVal;
        out.push({ text: `${prefix}${key}${eq}${wrapped}${commentSuffix}`, kind: "kept", key, value: wrapped });
        stats.kept++;
        continue;
      }

      const ph = makePlaceholder(key, mode);
      const wrapped = quote && ph ? `${quote}${ph}${quote}` : ph;
      out.push({ text: `${prefix}${key}${eq}${wrapped}${commentSuffix}`, kind: "redacted", key, value: wrapped, lead: `${prefix}${key}${eq}`, tail: commentSuffix });
      stats.stripped++;
    }

    // Remove consecutive blank lines if comments were stripped
    const cleaned = keepComments ? out : out.filter((row, idx, arr) => !(row.kind === "blank" && (idx === 0 || arr[idx - 1].kind === "blank")));
    const text = cleaned.map((r) => r.text).join("\n");
    return { text, lines: cleaned, stats };
  }

  const SAMPLE = [
    "# App settings",
    "NODE_ENV=development",
    "PORT=3000",
    "APP_URL=http://localhost:3000",
    "LOG_LEVEL=info",
    "",
    "# Database & cache",
    'DATABASE_URL="postgres://admin:S3cr3tPassw0rd!@db.prod.internal:5432/billing?sslmode=require"',
    "REDIS_URL=redis://:r3d1s_t0k3n_9x81@redis.prod.internal:6379/0",
    "",
    "# Third-party API keys",
    "STRIPE_SECRET_KEY=" + "sk_" + "live_51NxYzQ9aBcDeFgHiJkLmNoPqRsTuVw",
    "STRIPE_WEBHOOK_SECRET=" + "whsec_" + "9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d",
    "OPENAI_API_KEY=" + "sk-" + "proj-8vQpR2mT9wK4xL7nF3jH6cD1bV5gY0zA",
    "ANTHROPIC_API_KEY=" + "sk-" + "ant-api03-4kL9mN2pQ5rS8tU1vW4xY7zA0bC3dE6f",
    "AWS_REGION=eu-central-1",
    "AWS_ACCESS_KEY_ID=" + "AKIA" + "IOSFODNN7EXAMPLE",
    "AWS_SECRET_ACCESS_KEY=" + "wJalrXUtnFEMI/" + "K7MDENG/bPxRfiCYEXAMPLEKEY",
    "",
    "# Auth signing key",
    'JWT_SECRET="-----BEGIN PRIVATE KEY-----',
    "MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC",
    '-----END PRIVATE KEY-----" # rotated monthly',
  ].join("\n");

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { convertEnv, isSafeDefault, looksLikeSecret, sanitizeUrl };
    return;
  }

  if (typeof document === "undefined") return;
  const $ = (id) => document.getElementById(id);
  const src = $("src"), out = $("out"), statsEl = $("stats"), copyBtn = $("copy"), dlBtn = $("download"), fileInput = $("file");
  if (!src || !out) return;

  let mode = "placeholders";
  let lastText = "";

  function render() {
    const raw = src.value;
    if (!raw.trim()) {
      out.textContent = "Your .env.example appears here as soon as you paste or drop a file.";
      statsEl.textContent = "";
      copyBtn.disabled = true;
      dlBtn.disabled = true;
      lastText = "";
      return;
    }
    const res = convertEnv(raw, {
      mode,
      keepSafe: $("keep-safe").checked,
      keepComments: $("keep-comments").checked,
      redactUrls: $("redact-urls").checked,
    });
    lastText = res.text;
    const frag = document.createDocumentFragment();
    res.lines.forEach((row, idx) => {
      if (idx) frag.append("\n");
      if (row.kind === "redacted") {
        frag.append(row.lead);
        const mark = document.createElement("mark");
        mark.textContent = row.value || "(blank)";
        if (!row.value) mark.className = "blank-val";
        frag.append(mark, row.tail);
      } else {
        frag.append(row.text);
      }
    });
    out.replaceChildren(frag);
    const s = res.stats;
    const parts = [
      `${s.stripped} ${s.stripped === 1 ? "secret" : "secrets"} stripped`,
      `${s.kept} kept`,
    ];
    if (s.urlsRedacted) parts.push(`${s.urlsRedacted} connection ${s.urlsRedacted === 1 ? "URL" : "URLs"} redacted`);
    statsEl.textContent = parts.join(" · ");
    copyBtn.disabled = false;
    dlBtn.disabled = false;
  }

  document.querySelectorAll("#mode button").forEach((btn) => {
    btn.addEventListener("click", () => {
      mode = btn.dataset.mode;
      document.querySelectorAll("#mode button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      render();
    });
  });

  ["keep-safe", "keep-comments", "redact-urls"].forEach((id) => $(id).addEventListener("change", render));
  let latestRead = 0;
  const edited = () => { latestRead++; render(); };
  src.addEventListener("input", edited);

  $("sample").addEventListener("click", () => { src.value = SAMPLE; edited(); });
  $("clear").addEventListener("click", () => { src.value = ""; edited(); src.focus(); });

  copyBtn.addEventListener("click", async () => {
    if (!lastText) return;
    try { await navigator.clipboard.writeText(lastText); copyBtn.textContent = "Copied"; }
    catch { copyBtn.textContent = "Could not copy"; }
    setTimeout(() => { copyBtn.textContent = "Copy .env.example"; }, 1600);
  });

  dlBtn.addEventListener("click", () => {
    if (!lastText) return;
    const blob = new Blob([lastText + "\n"], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = ".env.example"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  async function loadFile(file) {
    if (!file) return;
    const request = ++latestRead;
    try {
      const text = await file.text();
      if (request !== latestRead) return;
      src.value = text;
      render();
    } catch {
      if (request === latestRead) statsEl.textContent = "Could not read the file. The input is unchanged.";
    }
  }
  fileInput?.addEventListener("change", () => {
    loadFile(fileInput.files?.[0]);
    fileInput.value = "";
  });

  const drop = $("drop-zone");
  if (drop) {
    ["dragenter", "dragover"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("drag"); }));
    ["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.remove("drag"); }));
    drop.addEventListener("drop", (e) => loadFile(e.dataTransfer?.files?.[0]));
  }

  render();
})();
