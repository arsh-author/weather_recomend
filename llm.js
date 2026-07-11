// In-browser LLM client. Calls a provider directly from the browser — no
// backend server. Google Gemini works CORS-free with a key in the URL; OpenAI
// and Anthropic are supported (Anthropic needs its browser-access header).
// Falls back to the on-device engine when no key is set or a call fails.

let cfg = { provider: null, apiKey: null, model: null };

export function configureLLM({ provider, apiKey, model }) {
  cfg = { provider: provider || null, apiKey: apiKey || null, model: model || null };
}
export function isLLMConfigured() {
  return !!(cfg.apiKey && cfg.provider);
}
export function getLLMConfig() {
  return { ...cfg };
}

async function postJSON(url, body, headers) {
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    const t = await r.text().catch(() => "");
    throw new Error(`HTTP ${r.status}: ${t.slice(0, 200)}`);
  }
  return r.json();
}

async function gemini(system, user, maxTokens, temperature) {
  const model = cfg.model || "gemini-1.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
  const data = await postJSON(url, {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: user }] }],
    generationConfig: { maxOutputTokens: maxTokens, temperature },
  });
  return data.candidates?.[0]?.content?.parts?.[0]?.text || "";
}

async function openai(system, user, maxTokens, temperature) {
  const model = cfg.model || "gpt-4o-mini";
  const data = await postJSON(
    "https://api.openai.com/v1/chat/completions",
    { model, messages: [{ role: "system", content: system }, { role: "user", content: user }], max_tokens: maxTokens, temperature },
    { Authorization: `Bearer ${cfg.apiKey}` }
  );
  return data.choices?.[0]?.message?.content || "";
}

async function anthropic(system, user, maxTokens, temperature) {
  const model = cfg.model || "claude-3-5-sonnet-latest";
  const data = await postJSON(
    "https://api.anthropic.com/v1/messages",
    { model, max_tokens: maxTokens, system, temperature, messages: [{ role: "user", content: user }] },
    { "x-api-key": cfg.apiKey, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }
  );
  return data.content?.[0]?.text || "";
}

export async function llmGenerate(system, user, { maxTokens = 800, temperature = 0.4 } = {}) {
  if (!cfg.apiKey) throw new Error("No API key configured");
  if (cfg.provider === "gemini") return gemini(system, user, maxTokens, temperature);
  if (cfg.provider === "openai") return openai(system, user, maxTokens, temperature);
  if (cfg.provider === "anthropic") return anthropic(system, user, maxTokens, temperature);
  throw new Error("Unknown provider: " + cfg.provider);
}
