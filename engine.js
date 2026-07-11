// Monsoon Sentinel — client-side generative engine (no backend, no API server).
// Every feature tries a real LLM (configured in the browser) and falls back to
// the deterministic on-device generator, so the app always works.

import { llmGenerate, isLLMConfigured } from "./llm.js";

export const SUPPORTED_LANGS = ["en", "hi", "bn", "ta", "es", "fr"];
export const LANG_NAMES = {
  en: "English", hi: "Hindi", bn: "Bengali", ta: "Tamil", es: "Spanish", fr: "French",
};

// Curated safety phrases per language (offline multilingual fallback).
export const TRANSLATIONS = {
  hi: {
    "Flood warning": "बाढ़ चेतावनी", "Stay safe": "सुरक्षित रहें",
    "Emergency kit": "आपातकालीन किट", "Drink boiled water": "उबला हुआ पानी पिएं",
    "Avoid flooded roads": "बाढ़ वाली सड़कों से बचें", "Charge your phone": "अपना फोन चार्ज करें",
    "Move to higher ground": "ऊँचे स्थान पर जाएं", "Check on neighbours": "पड़ोसियों का हाल पूछें",
    "Keep children indoors": "बच्चों को घर के अंदर रखें", "Listen to local radio": "स्थानीय रेडियो सुनें",
    "Prepare food and water": "भोजन और पानी तैयार करें", "Do not touch fallen wires": "गिरी हुई तारों को न छुएं",
    "Travel advisory": "यात्रा सलाह", "Evacuation route": "निकासी मार्ग",
    "Medical needs": "चिकित्सा जरूरतें", "Severe weather alert": "गंभीर मौसम चेतावनी",
    "Before the storm": "तूफान से पहले", "After the storm": "तूफान के बाद",
  },
  bn: {
    "Flood warning": "বন্যার সতর্কতা", "Stay safe": "নিরাপদ থাকুন",
    "Emergency kit": "জরুরি কিট", "Drink boiled water": "ফুটানো জল খান",
    "Avoid flooded roads": "বন্যাগ্রস্ত রাস্তা এড়িয়ে চলুন", "Charge your phone": "আপনার ফোন চার্জ করুন",
    "Move to higher ground": "উঁচু জায়গায় যান", "Check on neighbours": "প্রতিবেশীর খোঁজ নিন",
    "Keep children indoors": "শিশুদের ঘরের ভেতর রাখুন", "Listen to local radio": "স্থানীয় রেডিয়ো শুনুন",
    "Prepare food and water": "খাবার ও জল তৈরি করুন", "Do not touch fallen wires": "পড়ে থাকা তার স্পর্শ করবেন না",
    "Travel advisory": "ভ্রমণ পরামর্শ", "Evacuation route": "সরে যাওয়ার রাস্তা",
    "Medical needs": "চিকিৎসার প্রয়োজন", "Severe weather alert": "তীব্র আবহাওয়া সতর্কতা",
    "Before the storm": "ঝড়ের আগে", "After the storm": "ঝড়ের পরে",
  },
  ta: {
    "Flood warning": "வெள்ள எச்சரிக்கை", "Stay safe": "பாதுகாப்பாக இருங்கள்",
    "Emergency kit": "அவசரகால பெட்டி", "Drink boiled water": "கொதிக்கவைத்த நீர் குடியுங்கள்",
    "Avoid flooded roads": "வெள்ளமடைந்த சாலைகளைத் தவிர்க்கவும்", "Charge your phone": "உங்கள் தொலைபேசியைச் சார்ஜ் செய்யுங்கள்",
    "Move to higher ground": "உயர்ந்த இடத்திற்குச் செல்லுங்கள்", "Check on neighbours": "அக்கம்பக்கத்தினரைப் பார்த்துக்கொள்ளுங்கள்",
    "Keep children indoors": "குழந்தைகளை உள்ளே வைத்திருங்கள்", "Listen to local radio": "உள்ளூர் வானொலியைக் கேளுங்கள்",
    "Prepare food and water": "உணவு மற்றும் நீர் தயார் செய்யுங்கள்", "Do not touch fallen wires": "விழுந்த கம்பிகளைத் தொடாதீர்கள்",
    "Travel advisory": "பயண ஆலோசனை", "Evacuation route": "வெளியேற்றப் பாதை",
    "Medical needs": "மருத்துவத் தேவைகள்", "Severe weather alert": "கடுமையான வானிலை எச்சரிக்கை",
    "Before the storm": "புயலுக்கு முன்", "After the storm": "புயலுக்குப் பின்",
  },
  es: {
    "Flood warning": "Aviso de inundación", "Stay safe": "Mantente a salvo",
    "Emergency kit": "Kit de emergencia", "Drink boiled water": "Bebe agua hervida",
    "Avoid flooded roads": "Evita las carreteras inundadas", "Charge your phone": "Carga tu teléfono",
    "Move to higher ground": "Ve a terreno más alto", "Check on neighbours": "Saluda a tus vecinos",
    "Keep children indoors": "Mantén a los niños adentro", "Listen to local radio": "Escucha la radio local",
    "Prepare food and water": "Prepara comida y agua", "Do not touch fallen wires": "No toques los cables caídos",
    "Travel advisory": "Aviso de viaje", "Evacuation route": "Ruta de evacuación",
    "Medical needs": "Necesidades médicas", "Severe weather alert": "Alerta de clima severo",
    "Before the storm": "Antes de la tormenta", "After the storm": "Después de la tormenta",
  },
  fr: {
    "Flood warning": "Alerte d'inondation", "Stay safe": "Restez en sécurité",
    "Emergency kit": "Kit d'urgence", "Drink boiled water": "Buvez de l'eau bouillie",
    "Avoid flooded roads": "Évitez les routes inondées", "Charge your phone": "Chargez votre téléphone",
    "Move to higher ground": "Montez en hauteur", "Check on neighbours": "Voyez vos voisins",
    "Keep children indoors": "Gardez les enfants à l'intérieur", "Listen to local radio": "Écoutez la radio locale",
    "Prepare food and water": "Préparez nourriture et eau", "Do not touch fallen wires": "Ne touchez pas les fils tombés",
    "Travel advisory": "Avis de voyage", "Evacuation route": "Itinéraire d'évacuation",
    "Medical needs": "Besoins médicaux", "Severe weather alert": "Alerte météo sévère",
    "Before the storm": "Avant la tempête", "After the storm": "Après la tempête",
  },
};

export function translate(text, target) {
  if (target === "en" || !TRANSLATIONS[target]) return text;
  const low = text.toLowerCase();
  for (const [en, native] of Object.entries(TRANSLATIONS[target])) {
    if (low.includes(en.toLowerCase())) text = text.replace(new RegExp(en, "gi"), native);
  }
  return text;
}

// --------------------------- LLM orchestration ---------------------------

export const SYSTEM =
  "You are Monsoon Sentinel, an expert assistant that helps families and communities " +
  "prepare for the monsoon. You are calm, practical and safety-first. Always prioritise " +
  "life-saving actions. Write in clear markdown with short sections and bullet points. Keep " +
  "advice actionable and appropriate to the household's vulnerabilities and local context. " +
  "Never invent emergency phone numbers; refer to official local services.";

const vulnText = (p) => (p.vulnerabilities && p.vulnerabilities.length ? p.vulnerabilities.join(", ") : "none");
const langNote = (lang) => (lang && lang !== "en" ? `\nRespond in ${LANG_NAMES[lang] || lang}.` : "");
const summaryOf = (f) =>
  f ? f.days.map((d) => `${d.label}: ${d.condition} (~${d.rainfall_mm} mm, ${d.severity})`).join("; ") : "outlook unavailable";

function planPrompt(p, forecast, lang) {
  return `Create a personalised monsoon preparedness plan.\nHousehold: ${p.size} people, vulnerabilities: ${vulnText(p)}, housing: ${p.housing}, connectivity: ${p.connectivity}, pets/livestock: ${p.pets_livestock}.\nLocation: ${p.location}.\nCurrent outlook: ${summaryOf(forecast)}.\nCover: before-season, as-alert-rises, during-event, after-it-passes. Tailor items to the household's vulnerabilities.` + langNote(lang);
}
function weatherPrompt(p, forecast, lang) {
  return `Give day-by-day weather-aware guidance for a household of ${p.size} (${vulnText(p)}) in ${p.location}.\nOutlook: ${summaryOf(forecast)}.\nFor each day give one concrete action and a risk note.` + langNote(lang);
}
function checklistPrompt(p, lang) {
  return `Produce a practical emergency checklist for a household of ${p.size} in ${p.location}. Vulnerabilities: ${vulnText(p)}; housing: ${p.housing}; pets/livestock: ${p.pets_livestock}. Group items under short category headings.` + langNote(lang);
}
function travelPrompt(p, route, forecast, lang) {
  return `Give a travel advisory${route ? ` for route: ${route}` : ""} in ${p.location}. Household: ${p.size}, connectivity: ${p.connectivity}. Outlook: ${summaryOf(forecast)}. State a clear go / caution / avoid recommendation with reasons.` + langNote(lang);
}
function safetyPrompt(topic, p, lang) {
  return `Provide safety recommendations for **${topic[0].toUpperCase() + topic.slice(1)}** for a household of ${p.size} (${vulnText(p)}) in ${p.location}. Bullet the most important life-saving actions.` + langNote(lang);
}
function assistantPrompt(q, p, forecast, lang) {
  return `Household context: ${p.size} people in ${p.location}, vulnerabilities: ${vulnText(p)}, connectivity: ${p.connectivity}.\nOutlook: ${summaryOf(forecast)}\nUser question: ${q}\nAnswer concisely and safely, in markdown.` + langNote(lang);
}

function parseChecklist(md) {
  const items = [];
  let cat = "General";
  for (const line of md.split("\n")) {
    const s = line.trim();
    if (s.startsWith("###") || s.startsWith("##")) { cat = s.replace(/^#+\s*/, "").trim() || cat; continue; }
    if (s.startsWith("-") || s.startsWith("*")) {
      const txt = s.replace(/^[-*]\s*/, "").trim();
      if (txt) items.push({ category: cat, item: txt });
    }
  }
  if (!items.length) for (const line of md.split("\n")) if (line.trim()) items.push({ category: "General", item: line.trim() });
  return items;
}

// Try the LLM; on any failure or when unconfigured, use the on-device generator.
async function gen(system, userPrompt, fallback, { asChecklist = false } = {}) {
  if (!isLLMConfigured()) return fallback();
  try {
    const text = await llmGenerate(system, userPrompt);
    return asChecklist ? parseChecklist(text) : text;
  } catch (e) {
    console.warn("AI generation unavailable, using on-device engine:", e);
    return fallback();
  }
}

// --------------------------- On-device generators ------------------------

const localPlan = (p, forecast, lang) => {
  const waterDays = Math.max(3, p.size * 3);
  const sevWord = forecast && forecast.days.slice(0, 2).some((d) => d.severity === "high") ? "high" : "elevated";
  const L = [
    "## Personalised Monsoon Preparedness Plan",
    `**Household:** ${p.size} people · ${vulnText(p)} · ${p.housing.replace(/_/g, " ")} housing`,
    `**Risk today:** ${sevWord} for ${p.location}`, "",
    "### 1. Before the season",
    `- Store at least **${waterDays} litres** of safe drinking water (3 L/person/day for 3+ days).`,
    "- Seal cracks, clear drains and gutters, and trim weak branches near the home.",
    "- Photograph valuables/documents and back up digital copies to the cloud.",
    "- Agree a family meeting point and an out-of-town emergency contact.", "",
    "### 2. As the alert rises",
    "- Charge power banks; keep one waterproof bag with phone, cash, ID, meds.",
    "- Move valuables, food and bedding to the highest safe level.",
    "- Pre-cook and store food that needs no refrigeration.", "",
    "### 3. During the event",
    "- Stay on the highest safe floor; avoid flooded rooms and stairs.",
    "- Cut mains power if water reaches sockets; never touch wet switches.",
    "- Do not walk or drive through moving water — 15 cm can knock you down.",
  ];
  if ((p.vulnerabilities || []).includes("elderly") || (p.vulnerabilities || []).includes("medical"))
    L.push("- Keep medicines and a written prescription list in the go-bag; arrange a neighbour check on elderly members every few hours.");
  if ((p.vulnerabilities || []).includes("infants"))
    L.push("- Pack extra formula, nappies and a week of children's rehydration salts.");
  if (p.pets_livestock === "pets" || p.pets_livestock === "both")
    L.push("- Include pets in the evacuation plan: carriers, lead, food, and a current photo.");
  if (p.pets_livestock === "livestock" || p.pets_livestock === "both")
    L.push("- Move livestock to high ground early; secure fodder above flood line.");
  if (p.connectivity === "unreliable")
    L.push("- Use SMS/local radio for alerts (data may fail); share the plan on paper with a neighbour.");
  if (p.connectivity === "basic")
    L.push("- Subscribe to government SMS alert number; keep a charged basic phone as backup.");
  if (p.housing === "makeshift")
    L.push("- Identify the nearest sturdy public shelter; leave early — temporary structures fail fast in wind/water.");
  L.push("", "### 4. After it passes",
    "- Boil or treat all water for 48 hours; disinfect surfaces touched by floodwater.",
    "- Avoid wading in standing water (snakes, open manholes, sewage).",
    "- Watch for fever, diarrhoea, rashes; seek care early.", "",
    `*Generated for ${p.location}. Re-run when the alert level changes.*`);
  return lang === "en" ? L.join("\n") : translate(L.join("\n"), lang);
};

const localWeather = (p, forecast, lang) => {
  if (!forecast) return lang === "en" ? "## Weather-Aware Guidance\nSet a location to see guidance." : translate("## Weather-Aware Guidance\nSet a location to see guidance.", lang);
  const tip = {
    low: "Routine: keep drains clear and a rain kit handy.",
    medium: "Secure loose items; limit travel during peak rain; top up supplies.",
    high: "High risk — finalise preparation, keep devices charged, avoid low-lying routes.",
  };
  const L = ["## Weather-Aware Guidance", `Outlook for **${forecast.location}** (${forecast.generated_at}).`, ""];
  for (const d of forecast.days) {
    L.push(`### ${d.label} — ${d.condition} (~${d.rainfall_mm} mm, ${d.severity})`);
    L.push(`- ${tip[d.severity]}`);
  }
  if (p.vulnerabilities && p.vulnerabilities.length)
    L.push(`\n**Note for ${vulnText(p)}:** advance preparation by half a day and arrange check-ins.`);
  return lang === "en" ? L.join("\n") : translate(L.join("\n"), lang);
};

const localChecklist = (p, lang) => {
  const items = [
    ["Water & food", "Store 3 L drinking water per person per day (3+ days)"],
    ["Water & food", "Pack non-perishable food and a manual can opener"],
    ["Power", "Charge phone + power banks; keep a torch and spare batteries"],
    ["Documents", "Waterproof bag with ID, cash, insurance, photos"],
    ["Home", "Clear drains, gutters and nearby loose debris"],
    ["Comms", "Save emergency numbers and an out-of-town contact"],
    ["Health", "7-day supply of essential medicines + first-aid kit"],
  ];
  if ((p.vulnerabilities || []).includes("infants")) items.push(["Infants", "Formula, nappies, rehydration salts, extra clothes"]);
  if ((p.vulnerabilities || []).includes("elderly") || (p.vulnerabilities || []).includes("medical"))
    items.push(["Medical", "Written prescription list and neighbour check-in plan"]);
  if (p.pets_livestock === "pets" || p.pets_livestock === "both") items.push(["Pets", "Pet carrier, lead, food, current photo"]);
  if (p.pets_livestock === "livestock" || p.pets_livestock === "both") items.push(["Livestock", "Move animals to high ground; fodder above flood line"]);
  if (p.housing === "ground_flood_prone" || p.housing === "makeshift") items.push(["Evacuation", "Know your route to the nearest sturdy shelter"]);
  if (p.connectivity === "basic" || p.connectivity === "unreliable") items.push(["Comms", "Subscribe to SMS alerts; keep a basic phone charged"]);
  return items.map(([category, item]) => ({ category, item: lang === "en" ? item : translate(item, lang) }));
};

const localTravel = (p, route, forecast, lang) => {
  const today = (forecast && forecast.days[0]) || { condition: "Unknown", rainfall_mm: 0, severity: "low" };
  const L = [`## Travel Advisory${route ? ` — ${route}` : ""}`,
    `Conditions for **${forecast ? forecast.location : p.location}**: ${today.condition} (~${today.rainfall_mm} mm).`, ""];
  if (today.severity === "high") {
    L.push("**Recommendation: avoid non-essential travel.**",
      "- Postpone commutes during peak rainfall windows.",
      "- If you must move, use elevated, well-lit main roads; avoid underpasses and low bridges.",
      "- Share your live location with a contact; carry a fully charged phone.");
  } else if (today.severity === "medium") {
    L.push("**Recommendation: travel with caution.**",
      "- Allow extra time; expect waterlogging and transit delays.",
      "- Keep footwear and a rain layer in your bag; avoid shortcut lanes.");
  } else {
    L.push("**Recommendation: travel is generally OK.**", "- Still avoid known waterlogging spots from past storms.");
  }
  if (p.connectivity === "unreliable") L.push("- Download offline maps and save the route as a screenshot before you leave.");
  return lang === "en" ? L.join("\n") : translate(L.join("\n"), lang);
};

const SAFETY = {
  flooding: [
    "Never walk or drive through floodwater; 15 cm flowing water can sweep you off your feet.",
    "If trapped in a vehicle, abandon it for higher ground once water rises.",
    "Switch off mains electricity and gas before water enters the home.",
    "Move to the highest safe floor and signal for help from a window.",
  ],
  lightning: [
    "Get indoors; avoid windows, doors and concrete (lightning travels through rebar).",
    "Unplug sensitive electronics; avoid plumbing and corded phones during a strike.",
    "Outdoors: crouch low, away from trees, poles and water; minimise ground contact.",
  ],
  water: [
    "Boil water 1 min or use chlorine/UV treatment before drinking for 48h post-flood.",
    "Discard food touched by floodwater, even canned goods with damaged labels.",
    "Wash hands with soap after any contact with standing water.",
  ],
  health: [
    "Watch for diarrhoea, fever, cough and skin/eye infections; seek care early.",
    "Use mosquito nets and repellent — stagnant water raises dengue/malaria risk.",
    "Keep wounds clean and covered; tetanus risk rises after floods.",
  ],
  evacuation: [
    "Leave early — do not wait for water at the door.",
    "Take the go-bag (docs, meds, water, torch, phone), not heavy belongings.",
    "Follow official routes; tell a contact your destination.",
    "Help neighbours who are elderly, disabled or with infants to evacuate.",
  ],
};
const localSafety = (topic, p, lang) => {
  const items = SAFETY[topic] || SAFETY.flooding;
  const L = [`## Safety · ${topic[0].toUpperCase() + topic.slice(1)}`, `Guidance for a household of ${p.size} (${vulnText(p)}):`, ""];
  for (const i of items) L.push(`- ${i}`);
  return lang === "en" ? L.join("\n") : translate(L.join("\n"), lang);
};

const localAssistant = (q, p, forecast, lang) => {
  const ql = q.toLowerCase();
  let out;
  if (ql.includes("water") && (ql.includes("home") || ql.includes("enter") || ql.includes("inside")))
    out = "If water enters your home: switch off the mains electricity at the board, move people, children and pets to the highest safe floor with the go-bag, and avoid touching wet appliances or fallen wires. Signal for help from a window and call your emergency contact.";
  else if (ql.includes("evacuat"))
    out = "Evacuate early via official routes with your go-bag (ID, cash, meds, water, torch, phone). Tell a contact your destination and help elderly/infant neighbours. Do not wait for water at the door.";
  else if (ql.includes("drive") || ql.includes("travel") || ql.includes("road")) {
    const today = forecast && forecast.days[0];
    out = "Avoid driving through flooded roads or underpasses — even shallow flow can stall or sweep a vehicle. " +
      (today && today.severity === "high" ? "Given today's severe outlook, postpone non-essential travel." : "Use elevated main roads and allow extra time.");
  } else
    out = "Stay calm and follow your preparedness plan. Keep devices charged, move valuables up, and monitor official alerts. If conditions worsen, go to the highest safe floor and call your emergency contact.";
  return lang === "en" ? out : translate(out, lang);
};

// --------------------------- Public API (AI + fallback) -------------------

export async function generatePlan(p, forecast, lang = "en") {
  return gen(SYSTEM, planPrompt(p, forecast, lang), () => localPlan(p, forecast, lang));
}
export async function generateWeatherGuidance(p, forecast, lang = "en") {
  return gen(SYSTEM, weatherPrompt(p, forecast, lang), () => localWeather(p, forecast, lang));
}
export async function generateChecklist(p, lang = "en") {
  if (isLLMConfigured()) {
    try { return parseChecklist(await llmGenerate(SYSTEM, checklistPrompt(p, lang))); } catch (e) { /* fall back */ }
  }
  return localChecklist(p, lang);
}
export async function generateTravel(p, route, forecast, lang = "en") {
  return gen(SYSTEM, travelPrompt(p, route, forecast, lang), () => localTravel(p, route, forecast, lang));
}
export async function generateSafety(topic, p, lang = "en") {
  return gen(SYSTEM, safetyPrompt(topic, p, lang), () => localSafety(topic, p, lang));
}
export async function assistantReply(question, p, forecast, lang = "en") {
  return gen(SYSTEM, assistantPrompt(question, p, forecast, lang), () => localAssistant(question, p, forecast, lang));
}

// --------------------------- Weather + alerts -----------------------------

const WMO = {
  0: "Clear sky", 1: "Mainly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Rime fog", 51: "Light drizzle", 53: "Drizzle", 55: "Dense drizzle",
  56: "Freezing drizzle", 57: "Freezing drizzle", 61: "Light rain", 63: "Rain",
  65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain", 71: "Light snow",
  73: "Snow", 75: "Heavy snow", 77: "Snow grains", 80: "Rain showers",
  81: "Rain showers", 82: "Violent rain showers", 85: "Snow showers", 86: "Snow showers",
  95: "Thunderstorm", 96: "Thunderstorm + hail", 99: "Severe thunderstorm + hail",
};
const GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search?count=1&name=";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast?forecast_days=5&timezone=auto";

function severityFromRain(mm) { return mm >= 110 ? "high" : mm >= 45 ? "medium" : "low"; }
function isoNow() { return new Date().toISOString().slice(0, 16).replace("T", " "); }

export function getMockForecast(location, days = 5) {
  let h = 0;
  for (let i = 0; i < location.length; i++) h = (h * 31 + location.charCodeAt(i)) >>> 0;
  const out = [];
  const base = new Date();
  const conds = {
    low: ["Scattered light showers", "Humid, brief drizzle", "Overcast, light rain"],
    medium: ["Heavy rain", "Prolonged downpour", "Thunderstorms likely"],
    high: ["Extreme rainfall", "Flash-flood risk", "Cyclonic / very severe"],
  };
  for (let i = 0; i < days; i++) {
    const r = (h >> (i * 3)) % 100;
    let mm, sev;
    if (r < 34) { mm = 2 + (r % 12); sev = "low"; }
    else if (r < 70) { mm = 45 + (r % 55); sev = "medium"; }
    else { mm = 110 + (r % 90); sev = "high"; }
    const cond = conds[sev][(h + i) % conds[sev].length];
    const d = new Date(base); d.setDate(d.getDate() + i);
    out.push({ date: d.toISOString().slice(0, 10), label: i === 0 ? "Today" : `Day ${i + 1}`, rainfall_mm: mm, severity: sev, condition: cond });
  }
  return { location, generated_at: base.toISOString().slice(0, 16).replace("T", " ") + " UTC (offline)", days: out };
}

export async function getForecast(location, { forceMock = false } = {}) {
  if (forceMock) return getMockForecast(location);
  try {
    const gc = await (await fetch(GEOCODE_URL + encodeURIComponent(location))).json();
    const r0 = gc.results && gc.results[0];
    if (!r0) return getMockForecast(location);
    const { latitude: lat, longitude: lon } = r0;
    const url = `${FORECAST_URL}&latitude=${lat}&longitude=${lon}&current=temperature_2m,rain,weather_code&daily=precipitation_sum,weather_code`;
    const fr = await (await fetch(url)).json();
    const daily = fr.daily || {};
    const times = daily.time || [];
    if (!times.length) return getMockForecast(location);
    const prec = daily.precipitation_sum || [];
    const codes = daily.weather_code || [];
    const out = times.slice(0, 5).map((date, i) => {
      const mm = Math.round(prec[i] ?? 0);
      const code = codes[i] ?? 3;
      let sev = severityFromRain(mm);
      if (code >= 95 && sev === "low") sev = "medium";
      return { date, label: i === 0 ? "Today" : `Day ${i + 1}`, rainfall_mm: mm, severity: sev, condition: WMO[code] || "Unknown" };
    });
    const cur = fr.current || {};
    const gen = isoNow() + " UTC" + (cur ? ` · now ${cur.temperature_2m}°C, ${WMO[cur.weather_code ?? 3]}` : "");
    return { location: `${r0.name}, ${r0.country || ""}`.replace(/, $/, ""), generated_at: gen, days: out };
  } catch {
    return getMockForecast(location);
  }
}

export const PHASES = ["before", "during", "after"];

function buildAlert(phase, day, location) {
  if (phase === "before") return {
    phase, severity: day.severity, title: `Prep alert · ${location}`,
    message: `Severe monsoon conditions (${day.condition}, ~${day.rainfall_mm} mm) are forecast for ${day.label}. Prepare now — you likely have a window.`,
    actions: ["Charge phones and power banks; fill containers with clean water", "Move valuables, documents and food to upper levels", "Confirm your evacuation route and a neighbour check-in buddy", "Pre-position the emergency kit and any medical supplies"],
  };
  if (phase === "during") return {
    phase, severity: day.severity, title: `ACTIVE · ${location}`,
    message: `${day.condition} is happening now (~${day.rainfall_mm} mm). Stay indoors, stay informed, and be ready to move to higher ground.`,
    actions: ["Do NOT walk or drive through flooded roads or underpasses", "Switch off mains electricity if water enters the home", "Never touch fallen power lines or wet appliances", "Keep children, elderly and pets on the highest safe floor"],
  };
  return {
    phase, severity: day.severity, title: `Recovery · ${location}`,
    message: `The worst has passed (${day.condition}). Hazards remain: contaminated water, weakened structures and slippery roads. Recover carefully.`,
    actions: ["Boil or treat all drinking water for 48 hours", "Avoid wading through standing water (snakes, open manholes, sewage)", "Photograph damage for insurance/relief before clearing", "Watch for fever, diarrhoea or skin infections; seek care early"],
  };
}

export function currentAlert(location, forecast) {
  const f = forecast || getMockForecast(location);
  const highs = f.days.map((d, i) => (d.severity === "high" ? i : -1)).filter((i) => i >= 0);
  let phase, idx;
  if (highs.length) { phase = "during"; idx = highs[0]; }
  else if (f.days.some((d) => d.severity === "medium")) { phase = "before"; idx = f.days.findIndex((d) => d.severity === "medium"); }
  else { phase = "after"; idx = 0; }
  return buildAlert(phase, f.days[idx], location);
}

export function simulateAlert(location, forecast, phase) {
  const f = forecast || getMockForecast(location);
  const idx = phase === "during" ? (f.days.findIndex((d) => d.severity === "high") || 0)
    : phase === "before" ? (f.days.findIndex((d) => d.severity === "medium") || 0) : 0;
  return buildAlert(phase, f.days[idx], location);
}
