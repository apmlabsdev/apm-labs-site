const assert = require("node:assert/strict");
const { CLIENTS, cleanHex, cleanPrefix, contrastRatio, buildSnippet } = require("../assets/email-dark-mode-css.js");

assert(CLIENTS.length >= 9);
assert.equal(cleanHex("#FFF", "#000000"), "#ffffff");
assert.equal(cleanHex("not-a-color", "#121216"), "#121216");
assert.equal(cleanPrefix("123bad!"), "dm-");
assert.equal(cleanPrefix("mail-dm-"), "mail-dm-");
assert.equal(contrastRatio("#ffffff", "#000000"), 21);
assert(contrastRatio("#f4f4f5", "#1c1c22") > 14);

const css = buildSnippet({ bg: "#101014", card: "#1a1a20", text: "#ffffff", muted: "#cccccc", accent: "#8b5cf6", prefix: "em-" });
assert(css.includes('<meta name="color-scheme" content="light dark">'));
assert(css.includes("@media (prefers-color-scheme: dark)"));
assert(css.includes("[data-ogsc] .em-text { color: #ffffff !important; }"));
assert(css.includes("[data-ogsb] .em-bg { background-color: #101014 !important; }"));
assert(css.includes('class="em-card"'));

console.log("email-dark-mode-css: ok");
