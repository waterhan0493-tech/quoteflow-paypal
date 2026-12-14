import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
process.env.GEMINI_API_KEY = "test-key";
const { suggestQuote } = await import("./aiQuote.mjs");
const { AI_MODEL, aiBlockedIn } = await import("./gemini.mjs");

const realFetch = globalThis.fetch;
afterEach(() => (globalThis.fetch = realFetch));

const input = {
  request: "3 bedroom house",
  industry: {
    label: "Cleaning", sizeLabel: "Home size", unitLabel: "sq ft",
    minSize: 500, maxSize: 5000, stepSize: 100, defaultSize: 1500,
    addOns: [{ id: "oven", name: "Oven", description: "Inside the oven", price: 35 }],
  },
};
const answer = { size: 99999, addOnIds: ["oven", "free"], urgency: "rush", frequency: "once", summary: "Set." };
const reply = (status, body) => new Response(JSON.stringify(body), { status });
const good = () =>
  reply(200, {
    candidates: [{ finishReason: "STOP", content: { parts: [{ text: "hmm", thought: true }, { text: JSON.stringify(answer) }] } }],
    usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5, thoughtsTokenCount: 2 },
  });

test("the answer keeps the fields the browser reads, and is clamped", async () => {
  let url;
  globalThis.fetch = async (u) => ((url = u), good());
  assert.deepEqual(await suggestQuote(input), {
    size: 5000, addOnIds: ["oven"], urgency: "rush", frequency: "once", summary: "Set.",
    model: AI_MODEL, usage: { inputTokens: 10, outputTokens: 7 },
  });
  assert.ok(url.startsWith("https://generativelanguage.googleapis.com/"));
});

test("a free-limit 429 fails at once with no code, so the route sends its standard message", async () => {
  let calls = 0;
  globalThis.fetch = async () => (calls++, reply(429, { error: { status: "RESOURCE_EXHAUSTED" } }));
  await assert.rejects(suggestQuote(input), (e) => e.status === 429 && e.code === undefined);
  assert.equal(calls, 1);
});

test("an overloaded model is asked again", async () => {
  let calls = 0;
  globalThis.fetch = async () => (++calls === 1 ? reply(503, { error: { status: "UNAVAILABLE" } }) : good());
  assert.equal((await suggestQuote(input)).size, 5000);
});

test("the free tier is off only where the terms require paid use", () => {
  for (const c of ["DE", "fr", "NO", "CH", "GB"]) assert.equal(aiBlockedIn(c), true, c);
  for (const c of ["US", "KR", "XX", "", undefined]) assert.equal(aiBlockedIn(c), false, String(c));
});

test("a block and an unreadable answer keep their own codes", async () => {
  globalThis.fetch = async () => reply(200, { promptFeedback: { blockReason: "SAFETY" } });
  await assert.rejects(suggestQuote(input), { code: "ai_refused" });
  globalThis.fetch = async () => reply(200, { candidates: [{ content: { parts: [{ text: "{}" }] } }] });
  await assert.rejects(suggestQuote(input), { code: "ai_bad_output" });
});
