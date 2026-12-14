// Gemini API client for the quote assistant and the booking agent.
// Uses only the AI Studio endpoint with a plain key: no Vertex AI and no Google Cloud credentials.
// Whether a call can cost money depends on the key's project, so use a project with no billing account.
export const AI_MODEL = process.env.AI_MODEL || "gemini-3.5-flash-lite";
const URL_BASE = "https://generativelanguage.googleapis.com/v1beta/models/";
const RETRY_DELAYS_MS = [500, 1500];

// Tolerate stray spaces or quotes pasted into a hosting dashboard along with the key.
const apiKey = (process.env.GEMINI_API_KEY || "").trim().replace(/^["']|["']$/g, "");

export function aiConfigured() {
  return Boolean(apiKey);
}

// The Gemini terms allow only paid use for visitors in the EEA (with its outermost regions), Switzerland and the UK.
// https://ai.google.dev/gemini-api/terms ("Use Restrictions")
const PAID_ONLY = new Set(
  ("AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE " +
    "IS LI NO AX GF GP MQ MF RE YT CH GB").split(" "),
);

/** True when the free tier may not serve a visitor from this country (ISO code, as in Cloudflare's CF-IPCountry). */
export function aiBlockedIn(country) {
  return PAID_ONLY.has((country || "").toUpperCase());
}

/** The visible text of a model turn, without its thinking. */
export function textOf(content) {
  return content.parts
    .filter((p) => p.text && !p.thought)
    .map((p) => p.text)
    .join("");
}

/** One generateContent call. Throws an Error with `status` on an API failure, or code "ai_refused" on a block. */
export async function generate({ system, contents, tools, generationConfig }) {
  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: system }] },
    contents,
    tools,
    generationConfig: { thinkingConfig: { thinkingLevel: "low" }, ...generationConfig },
  });
  let res;
  for (let attempt = 0; ; attempt++) {
    res = await fetch(URL_BASE + AI_MODEL + ":generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body,
    });
    // Overload (5xx) often clears in a second. A 429 is the free limit: retrying only uses more of it.
    if (res.status < 500 || attempt >= RETRY_DELAYS_MS.length) break;
    await new Promise((r) => setTimeout(r, RETRY_DELAYS_MS[attempt]));
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    const reason = data?.error?.details?.find((d) => d.reason)?.reason || data?.error?.status || "unreadable response";
    throw Object.assign(new Error(reason), { status: res.status });
  }
  const candidate = data.candidates?.[0];
  if (data.promptFeedback?.blockReason || ["SAFETY", "PROHIBITED_CONTENT", "BLOCKLIST", "SPII"].includes(candidate?.finishReason)) {
    throw Object.assign(new Error("The AI could not help with that request."), { code: "ai_refused" });
  }
  const used = data.usageMetadata ?? {};
  return {
    content: { role: "model", parts: candidate?.content?.parts ?? [] },
    usage: {
      inputTokens: used.promptTokenCount ?? 0,
      outputTokens: (used.candidatesTokenCount ?? 0) + (used.thoughtsTokenCount ?? 0),
    },
  };
}
