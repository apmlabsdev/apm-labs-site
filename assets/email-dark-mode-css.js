// Pure client-side Email Dark Mode CSS Support Matrix & Snippet Generator.
// Works both in the browser and as a CommonJS module for unit tests.
(() => {
  const CLIENTS = [
    {
      name: "Apple Mail (macOS & iOS)",
      inversion: "None (unless color-scheme meta is set)",
      inversionKind: "none",
      mediaQuery: "Yes",
      ogsc: "No",
      logoRisk: "High if you opt into dark mode",
      note: "Respects @media (prefers-color-scheme: dark) cleanly when both meta tags are present.",
    },
    {
      name: "Gmail Web (Desktop)",
      inversion: "No body inversion (UI chrome only)",
      inversionKind: "none",
      mediaQuery: "No",
      ogsc: "No",
      logoRisk: "Low (email stays light)",
      note: "Gmail dark theme darkens the sidebar and inbox list, not the email body.",
    },
    {
      name: "Gmail App (iOS)",
      inversion: "Full forced inversion",
      inversionKind: "full",
      mediaQuery: "No",
      ogsc: "No",
      logoRisk: "High (dark PNG logos vanish)",
      note: "Ignores prefers-color-scheme completely. Dark transparent logos need a white outline or light badge.",
    },
    {
      name: "Gmail App (Android)",
      inversion: "Partial / full forced inversion",
      inversionKind: "full",
      mediaQuery: "No",
      ogsc: "No",
      logoRisk: "High (dark PNG logos vanish)",
      note: "Darkens light backgrounds and adjusts text colors automatically. Ignores dark mode media queries.",
    },
    {
      name: "Outlook.com & New Outlook",
      inversion: "Partial inversion",
      inversionKind: "partial",
      mediaQuery: "Partial",
      ogsc: "Yes",
      logoRisk: "High (dark PNG logos vanish)",
      note: "Prefixes elements with [data-ogsc] (text) and [data-ogsb] (background), which you can target in CSS.",
    },
    {
      name: "Outlook App (iOS & Android)",
      inversion: "Partial inversion",
      inversionKind: "partial",
      mediaQuery: "Yes",
      ogsc: "Yes",
      logoRisk: "High (dark PNG logos vanish)",
      note: "Supports both @media (prefers-color-scheme: dark) and [data-ogsc]/[data-ogsb] overrides.",
    },
    {
      name: "Outlook Windows Classic (Word)",
      inversion: "Full forced inversion",
      inversionKind: "full",
      mediaQuery: "No",
      ogsc: "No",
      logoRisk: "High (dark PNG logos vanish)",
      note: "Ignores modern dark-mode CSS. Design with solid contrast and outlined PNG logos.",
    },
    {
      name: "Yahoo Mail & AOL (Mobile)",
      inversion: "Partial inversion",
      inversionKind: "partial",
      mediaQuery: "No",
      ogsc: "No",
      logoRisk: "Medium to High",
      note: "Mobile apps darken light backgrounds without honoring prefers-color-scheme.",
    },
    {
      name: "Fastmail & Hey",
      inversion: "None / clean dark mode",
      inversionKind: "none",
      mediaQuery: "Yes",
      ogsc: "No",
      logoRisk: "High if dark CSS is enabled",
      note: "Honors standard prefers-color-scheme media queries predictably.",
    },
  ];

  function cleanHex(raw, fallback) {
    const s = String(raw ?? "").trim();
    if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
    if (/^#[0-9a-f]{3}$/i.test(s)) {
      return ("#" + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toLowerCase();
    }
    return fallback;
  }

  function cleanPrefix(raw) {
    const p = String(raw ?? "dm-").trim().replace(/[^a-zA-Z0-9_-]/g, "");
    return /^[a-zA-Z]/.test(p) ? p : "dm-";
  }

  function luminance(hex) {
    const h = cleanHex(hex, "#000000").slice(1);
    const ch = [0, 2, 4].map((i) => {
      const c = parseInt(h.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  }

  function contrastRatio(hexA, hexB) {
    const l1 = luminance(hexA), l2 = luminance(hexB);
    const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
    return +((hi + 0.05) / (lo + 0.05)).toFixed(2);
  }

  function buildSnippet(opts = {}) {
    const bg = cleanHex(opts.bg, "#121216");
    const card = cleanHex(opts.card, "#1c1c22");
    const text = cleanHex(opts.text, "#f4f4f5");
    const muted = cleanHex(opts.muted, "#b4b4bf");
    const accent = cleanHex(opts.accent, "#7c9cff");
    const p = cleanPrefix(opts.prefix);

    return `<!-- 1. Put these two meta tags inside <head> -->
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">

<style>
  :root {
    color-scheme: light dark;
    supported-color-schemes: light dark;
  }

  /* Apple Mail, Outlook iOS/Android, Fastmail, Hey */
  @media (prefers-color-scheme: dark) {
    .${p}bg { background-color: ${bg} !important; }
    .${p}card { background-color: ${card} !important; }
    .${p}text { color: ${text} !important; }
    .${p}muted { color: ${muted} !important; }
    .${p}link { color: ${accent} !important; }
    .${p}btn { background-color: ${accent} !important; color: #09090b !important; }
  }

  /* Outlook.com, New Outlook, Outlook iOS/Android */
  [data-ogsb] .${p}bg { background-color: ${bg} !important; }
  [data-ogsb] .${p}card { background-color: ${card} !important; }
  [data-ogsc] .${p}text { color: ${text} !important; }
  [data-ogsc] .${p}muted { color: ${muted} !important; }
  [data-ogsc] .${p}link { color: ${accent} !important; }
  [data-ogsb] .${p}btn { background-color: ${accent} !important; color: #09090b !important; }
</style>

<!-- 2. Apply classes alongside your inline light-mode styles -->
<table role="presentation" width="100%" class="${p}bg" style="background-color:#f4f4f5;">
  <tr>
    <td align="center" style="padding:24px;">
      <table role="presentation" width="600" class="${p}card" style="background-color:#ffffff;border-radius:12px;">
        <tr>
          <td style="padding:32px;font-family:Arial,Helvetica,sans-serif;">
            <h1 class="${p}text" style="margin:0 0 12px;color:#18181b;">Your heading</h1>
            <p class="${p}muted" style="margin:0 0 20px;color:#52525b;">Body copy stays readable in light and dark mode.</p>
            <a href="https://example.com" class="${p}btn" style="display:inline-block;padding:12px 22px;border-radius:8px;background-color:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;">Call to action</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>`;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { CLIENTS, cleanHex, cleanPrefix, contrastRatio, buildSnippet };
    return;
  }

  if (typeof document === "undefined") return;
  const $ = (id) => document.getElementById(id);

  // Matrix rendering + filtering
  const tbody = $("matrix-body");
  let filter = "all";

  function renderMatrix() {
    if (!tbody) return;
    const rows = CLIENTS.filter((c) => {
      if (filter === "css") return c.mediaQuery === "Yes" || c.ogsc === "Yes";
      if (filter === "invert") return c.inversionKind === "full" || c.inversionKind === "partial";
      if (filter === "logo") return c.logoRisk.startsWith("High");
      return true;
    });
    tbody.replaceChildren(...rows.map((c) => {
      const tr = document.createElement("tr");
      const cells = [
        ["Client", c.name, ""],
        ["Color inversion", c.inversion, c.inversionKind === "full" ? "bad-c" : c.inversionKind === "partial" ? "warn-c" : "yes"],
        ["prefers-color-scheme", c.mediaQuery, c.mediaQuery === "Yes" ? "yes" : "no"],
        ["[data-ogsc]", c.ogsc, c.ogsc === "Yes" ? "yes" : "no"],
        ["Dark logo risk", c.logoRisk, c.logoRisk.startsWith("High") ? "warn-c" : ""],
        ["Notes", c.note, ""],
      ];
      for (const [label, text, cls] of cells) {
        const td = document.createElement("td");
        td.dataset.l = label;
        if (cls) td.className = cls;
        td.textContent = text;
        tr.append(td);
      }
      return tr;
    }));
  }

  document.querySelectorAll("#matrix-filter button").forEach((btn) => {
    btn.addEventListener("click", () => {
      filter = btn.dataset.f;
      document.querySelectorAll("#matrix-filter button").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      renderMatrix();
    });
  });

  // Generator + live contrast preview
  const fields = ["bg", "card", "text", "muted", "accent", "prefix"];
  const codeEl = $("css-out");
  const copyBtn = $("copy-css");

  function updateGenerator() {
    if (!codeEl) return;
    const opts = {
      bg: $("c-bg").value,
      card: $("c-card").value,
      text: $("c-text").value,
      muted: $("c-muted").value,
      accent: $("c-accent").value,
      prefix: $("c-prefix").value,
    };
    codeEl.textContent = buildSnippet(opts);

    const card = cleanHex(opts.card, "#1c1c22");
    const bg = cleanHex(opts.bg, "#121216");
    const text = cleanHex(opts.text, "#f4f4f5");
    const muted = cleanHex(opts.muted, "#b4b4bf");
    const accent = cleanHex(opts.accent, "#7c9cff");

    const prev = $("dark-prev");
    if (prev) {
      prev.style.background = bg;
      prev.querySelector(".prev-card").style.background = card;
      prev.querySelector("h3").style.color = text;
      prev.querySelector("p").style.color = muted;
      prev.querySelector(".prev-link").style.color = accent;
      prev.querySelector(".prev-btn").style.background = accent;
    }

    const rText = contrastRatio(text, card);
    const rMuted = contrastRatio(muted, card);
    const rAccent = contrastRatio(accent, card);
    const badge = (label, r) => `${label}: ${r}:1 (${r >= 4.5 ? "AA pass" : r >= 3 ? "Large only" : "Low contrast"})`;
    $("contrast-readout").textContent = [badge("Heading", rText), badge("Body", rMuted), badge("Link", rAccent)].join(" · ");
    $("contrast-readout").className = "note " + (rText >= 4.5 && rMuted >= 4.5 ? "good-c" : "warn-c");
  }

  for (const id of fields) {
    const el = $("c-" + id);
    if (el) el.addEventListener("input", updateGenerator);
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(codeEl.textContent); copyBtn.textContent = "Copied CSS"; }
      catch { copyBtn.textContent = "Could not copy"; }
      setTimeout(() => { copyBtn.textContent = "Copy HTML & CSS"; }, 1600);
    });
  }

  renderMatrix();
  updateGenerator();
})();
