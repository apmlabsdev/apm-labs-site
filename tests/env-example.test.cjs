const assert = require("node:assert/strict");
const { convertEnv, sanitizeUrl, looksLikeSecret } = require("../assets/env-example.js");

// 1. Secret detection (constructed at runtime so static secret scanners do not flag test fixtures)
const FAKE_STRIPE = "sk_" + "live_51NxYzQ9aBcDeFgHiJk";
const FAKE_AWS = "AKIA" + "IOSFODNN7EXAMPLE";
const FAKE_GH = "ghp_" + "1234567890abcdefghij1234567890";
const FAKE_OAI = "sk-" + "proj-1234567890abcdef1234";

assert.equal(looksLikeSecret(FAKE_STRIPE), true);
assert.equal(looksLikeSecret(FAKE_AWS), true);
assert.equal(looksLikeSecret("development"), false);
assert.equal(looksLikeSecret("3000"), false);

// 2. Connection URL redaction
assert.equal(
  sanitizeUrl("postgres://admin:S3cr3t!@db.prod.internal:5432/app?sslmode=require"),
  "postgres://user:CHANGE_ME@your-host:5432/app?sslmode=require"
);
assert.equal(
  sanitizeUrl("redis://:mysecret@localhost:6379/0"),
  "redis://:CHANGE_ME@localhost:6379/0"
);
assert.equal(sanitizeUrl("http://localhost:3000"), null);

// 3. Full .env conversion (placeholders mode)
const input = [
  "# Core",
  "NODE_ENV=development",
  "PORT=3000",
  `export STRIPE_SECRET_KEY=${FAKE_STRIPE} # prod key`,
  'DATABASE_URL="postgres://bob:hunter2@db.corp.net:5432/main"',
  'JWT_KEY="-----BEGIN PRIVATE KEY-----',
  "MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSj",
  '-----END PRIVATE KEY-----"',
  "AWS_REGION=eu-central-1",
  `WEIRD_NAME=${FAKE_GH}`,
].join("\n");

const res = convertEnv(input, { mode: "placeholders", keepSafe: true, keepComments: true, redactUrls: true });
assert(res.text.includes("# Core"));
assert(res.text.includes("NODE_ENV=development"));
assert(res.text.includes("PORT=3000"));
assert(res.text.includes("AWS_REGION=eu-central-1"));
assert(res.text.includes("export STRIPE_SECRET_KEY=your_stripe_secret_key # prod key"));
assert(res.text.includes('DATABASE_URL="postgres://user:CHANGE_ME@your-host:5432/main"'));
assert(res.text.includes('JWT_KEY="your_jwt_key"'));
assert(res.text.includes("WEIRD_NAME=your_weird_name"));
assert(!res.text.includes("hunter2"));
assert(!res.text.includes("sk_" + "live_"));
assert(!res.text.includes("MIIEvQ"));
assert(!res.text.includes("ghp_"));
assert.equal(res.stats.kept, 3);
assert.equal(res.stats.stripped, 4);
assert.equal(res.stats.urlsRedacted, 1);

// 4. Blank mode + keepSafe=false + keepComments=false
const blank = convertEnv("NODE_ENV=development\n# note\nAPI_KEY=abc123", { mode: "blank", keepSafe: false, keepComments: false });
assert.equal(blank.text, "NODE_ENV=\nAPI_KEY=");

// 5. Braces mode
const braces = convertEnv(`OPENAI_API_KEY=${FAKE_OAI}`, { mode: "braces" });
assert.equal(braces.text, "OPENAI_API_KEY={{OPENAI_API_KEY}}");

console.log("env-example: ok");
