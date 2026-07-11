# Monsoon Sentinel

A **generative-AI monsoon preparedness web app** for families and communities —
personalised plans, weather-aware guidance, emergency checklists, travel
advisories, safety tips, multilingual assistance and **real-time alerts before,
during and after** severe weather.

**No backend server.** Everything runs in the browser as a static site.

- **AI-based responses:** connect a model (Google Gemini, OpenAI or Anthropic)
  from the in-page *AI settings*; your key is stored only in your browser and
  the request goes straight to the provider. When no key is set, a built-in
  on-device engine generates the content, so the app always works.
- **Live weather:** real 5-day forecast from [Open-Meteo](https://open-meteo.com)
  (free, key-less, CORS-enabled) with an offline mock fallback.
- **Multilingual:** English, Hindi, Bengali, Tamil, Spanish, French.
- **Deployable:** any static host (GitHub Pages, Netlify, Vercel, S3…).

---

## Features

| Capability | How it works |
|---|---|
| Personalised preparedness plans | Generated from household size, housing, vulnerable members, connectivity and pets/livestock. |
| Weather-aware guidance | Day-by-day advice from the live 5-day outlook. |
| Emergency checklists | Dynamic, categorised, with progress saved locally. |
| Travel advisories | Go / caution / avoid recommendation per route and conditions. |
| Safety recommendations | Flooding, lightning, water/sanitation, health, evacuation. |
| Multilingual assistance | Output localised to EN/HI/BN/TA/ES/FR. |
| Real-time alerts | `before → during → after` lifecycle, shown live in the banner. |
| Community network | Local neighbourhood feed + broadcast (saved in the browser). |

---

## Run it

No build step. Just serve the folder as static files:

```bash
python -m http.server 8000      # or: npx serve .
```

Then open <http://localhost:8000>. (A static server is needed because the app
uses ES modules; opening `index.html` via `file://` is blocked by browsers.)

### Enable AI-generated answers
1. Click **AI settings** (top-right).
2. Pick a provider and paste your API key (e.g. a free Gemini key).
3. Save. The badge switches to `AI · gemini` and all answers become model-generated.
   Remove the key any time to fall back to the on-device engine.

> Gemini calls work directly from the browser (key in the URL, CORS-enabled).
> OpenAI/Anthropic are supported too; some browsers/proxies may restrict
> cross-origin calls to those hosts.

---

## Architecture

```
index.html  ──loads──▶  app.js (UI, events, live alerts)
                        │  imports
                        ├─▶ engine.js   (orchestration + on-device generators
                        │                + prompts + multilingual + weather/alerts)
                        └─▶ llm.js      (direct-to-provider browser LLM client)
```

- **`engine.js`** — the core. Each feature tries the configured LLM and falls
  back to a deterministic, personalised on-device generator. Pure, no DOM, so
  it is unit-testable in Node.
- **`llm.js`** — calls Gemini / OpenAI / Anthropic straight from the browser.
  No server, no secrets leaving the device beyond the provider call.
- **`app.js`** — DOM/UI: tabs, markdown rendering, checklist persistence,
  community feed, AI-settings and the client-side real-time alert loop.
- **`weather`** — live Open-Meteo fetch with offline mock fallback.

### Why no API/server?
The solution is a single-page static app. The "generative" layer is either a
real LLM called directly by the browser (key supplied by the user) or the
built-in rule-based engine. This keeps deployment to a single static bundle
with zero backend to host or secure.

---

## Test

```bash
npm test          # runs tests/engine.test.mjs (needs Node 18+)
```

Tests cover plan generation, checklist personalisation, multilingual
translation, alert lifecycle phases, weather severity and the assistant.

---

## Production / deployment notes

- Host the folder on any static platform; no environment or secrets required.
- The on-device engine means the site is fully functional with **no API key**
  and no external calls except the optional weather fetch.
- For real LLM answers, the user supplies their own key in the browser — the
  app never stores or transmits it except to the chosen provider.
- Accessibility: semantic landmarks, ARIA live regions for alerts, labelled
  controls, visible focus styles and `prefers-reduced-motion` support.
- Safety: all generated advice is life-saving and conservative; the engine
  never invents emergency phone numbers.
