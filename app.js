import {
  getForecast, currentAlert, simulateAlert, PHASES,
  generatePlan, generateWeatherGuidance, generateChecklist,
  generateTravel, generateSafety, assistantReply, translate,
} from "./engine.js";
import { configureLLM, isLLMConfigured, getLLMConfig } from "./llm.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const profile = () => {
  const vuln = $("#pVuln").value;
  const vulns = !vuln ? [] : vuln === "mixed" ? ["elderly", "infants", "medical"] : [vuln];
  return {
    size: +$("#pSize").value || 4,
    housing: $("#pHousing").value,
    vulnerabilities: vulns,
    connectivity: $("#pConn").value,
    pets_livestock: $("#pPets").value,
    location: $("#location").value || "Mumbai, IN",
  };
};
const lang = () => $("#lang").value;

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s) => s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\*(.+?)\*/g, "<em>$1</em>");

// Robust, dependency-free markdown -> HTML.
function md(src) {
  const lines = esc(src).split("\n");
  let html = "", listOpen = false;
  const flush = () => { if (listOpen) { html += "</ul>"; listOpen = false; } };
  for (const line of lines) {
    let m;
    if ((m = line.match(/^###\s+(.*)$/))) { flush(); html += `<h3>${m[1]}</h3>`; }
    else if ((m = line.match(/^##\s+(.*)$/))) { flush(); html += `<h2 class="sec">${m[1]}</h2>`; }
    else if ((m = line.match(/^[-*]\s+(.*)$/))) {
      if (!listOpen) { html += "<ul>"; listOpen = true; }
      html += `<li>${inline(m[1])}</li>`;
    } else if (line.trim() === "") { flush(); }
    else { flush(); html += `<p>${inline(line)}</p>`; }
  }
  flush();
  return html;
}

const state = { forecast: null, checklist: [], checkState: JSON.parse(localStorage.getItem("ms_check") || "{}"), safetyTopic: "flooding" };

function showAlert(a) {
  const b = $("#alertBanner");
  b.className = "alert-banner " + a.phase;
  b.innerHTML =
    `<div class="ab-head"><span class="ab-phase">${a.phase.toUpperCase()}</span>` +
    `<span class="ab-title">${esc(a.title)}</span></div>` +
    `<span class="ab-msg">${esc(a.message)}</span>` +
    `<ul class="ab-actions">${a.actions.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
}

// ----------------------------- Tabs ---------------------------------------
function activate(tab) {
  $$(".tab").forEach((x) => { x.classList.toggle("active", x === tab); x.setAttribute("aria-selected", x === tab); });
  $$(".panel").forEach((p) => {
    const on = p.dataset.panel === tab.dataset.tab;
    p.classList.toggle("active", on);
    p.hidden = !on;
  });
  if (tab.dataset.tab === "weather") loadForecast();
}
$$(".tab").forEach((t) => t.addEventListener("click", () => activate(t)));

// ----------------------------- Plan ---------------------------------------
async function genPlan() {
  $("#planOut").innerHTML = `<div class="loading">Generating your plan…</div>`;
  const r = await generatePlan(profile(), state.forecast, lang());
  $("#planOut").innerHTML = md(r);
}
$("#genPlan").addEventListener("click", genPlan);

// ----------------------------- Weather -------------------------------------
async function loadForecast() {
  if (!state.forecast) state.forecast = await getForecast(profile().location);
  const f = state.forecast;
  $("#weatherFeed").innerHTML = f.days.map((d) =>
    `<div class="day-card"><div class="d">${d.label}</div><div class="r">${d.rainfall_mm}<small>mm</small></div>
     <span class="sev ${d.severity}">${d.severity}</span><div class="cond">${esc(d.condition)}</div></div>`).join("");
}
$("#genWeather").addEventListener("click", async () => {
  $("#weatherOut").innerHTML = `<div class="loading">Analysing outlook…</div>`;
  state.forecast = await getForecast(profile().location);
  await loadForecast();
  $("#weatherOut").innerHTML = md(await generateWeatherGuidance(profile(), state.forecast, lang()));
});

// ----------------------------- Checklist -----------------------------------
$("#genChecklist").addEventListener("click", () => {
  state.checklist = generateChecklist(profile(), lang());
  const total = state.checklist.length;
  let done = 0;
  $("#checklistOut").innerHTML =
    `<div class="check-progress" id="checkProg"></div>` +
    state.checklist.map((it, i) => {
      const isDone = state.checkState[it.item] ? " done" : "";
      if (isDone) done++;
      return `<label class="check-item${isDone}"><input type="checkbox" data-k="${i}" ${isDone ? "checked" : ""}>
        <span><span class="check-cat">${esc(it.category)}</span>${esc(it.item)}</span></label>`;
    }).join("");
  const prog = () => { $("#checkProg").textContent = `${Object.values(state.checkState).filter(Boolean).length || done} / ${total} prepared`; };
  prog();
  $$("#checklistOut input").forEach((c) => c.addEventListener("change", () => {
    const item = state.checklist[+c.dataset.k].item;
    state.checkState[item] = c.checked;
    localStorage.setItem("ms_check", JSON.stringify(state.checkState));
    c.closest(".check-item").classList.toggle("done", c.checked);
    prog();
  }));
});

// ----------------------------- Travel --------------------------------------
$("#genTravel").addEventListener("click", async () => {
  $("#travelOut").innerHTML = `<div class="loading">Checking route…</div>`;
  if (!state.forecast) state.forecast = await getForecast(profile().location);
  $("#travelOut").innerHTML = md(await generateTravel(profile(), $("#travelRoute").value, state.forecast, lang()));
});

// ----------------------------- Safety --------------------------------------
$$("#safetyTopics .chip").forEach((c) => c.addEventListener("click", () => {
  $$("#safetyTopics .chip").forEach((x) => x.classList.remove("active"));
  c.classList.add("active");
  state.safetyTopic = c.dataset.topic;
  genSafety();
}));
async function genSafety() {
  $("#safetyOut").innerHTML = `<div class="loading">Loading safety guidance…</div>`;
  $("#safetyOut").innerHTML = md(await generateSafety(state.safetyTopic, profile(), lang()));
}

// ----------------------------- Assistant -----------------------------------
$("#chatForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const q = $("#chatInput").value.trim();
  if (!q) return;
  $("#chatInput").value = "";
  addBubble("user", q);
  if (!state.forecast) state.forecast = await getForecast(profile().location);
  addBubble("bot", await assistantReply(q, profile(), state.forecast, lang()));
});
function addBubble(who, text) {
  const div = document.createElement("div");
  div.className = "bubble " + who;
  div.textContent = text;
  $("#chatLog").appendChild(div);
  $("#chatLog").scrollTop = $("#chatLog").scrollHeight;
}

// ----------------------------- Community -----------------------------------
function loadCommunity() {
  let msgs = JSON.parse(localStorage.getItem("ms_comm") || "null");
  if (!msgs) {
    msgs = [
      { author: "Ward 4 volunteer", text: "Sandbags placed at the main underpass — still avoid it.", at: "09:12" },
      { author: "Asha (community health)", text: "Boil all drinking water for 48h after the flood recedes.", at: "08:40" },
    ];
    localStorage.setItem("ms_comm", JSON.stringify(msgs));
  }
  $("#communityFeed").innerHTML = msgs.map((m) =>
    `<div class="cmsg"><span class="who">${esc(m.author)} · ${esc(m.at)}</span><div>${esc(m.text)}</div></div>`).join("");
}
$("#broadcastBtn").addEventListener("click", () => {
  const text = $("#communityMsg").value.trim();
  if (!text) return;
  const msgs = JSON.parse(localStorage.getItem("ms_comm") || "[]");
  const now = new Date().toTimeString().slice(0, 5);
  msgs.unshift({ author: "You", text, at: now, lang: lang() });
  localStorage.setItem("ms_comm", JSON.stringify(msgs));
  $("#communityMsg").value = "";
  loadCommunity();
});

// ----------------------------- Language re-render -------------------------
$("#lang").addEventListener("change", () => {
  document.documentElement.lang = lang();
  genPlan();
  if (!$("#weatherOut").classList.contains("loading") && $("#weatherOut").innerHTML) genWeatherSilent();
  if (state.checklist.length) { state.checklist = generateChecklist(profile(), lang()); renderChecklist(); }
  genSafety();
});
async function genWeatherSilent() {
  if (!state.forecast) state.forecast = await getForecast(profile().location);
  $("#weatherOut").innerHTML = md(await generateWeatherGuidance(profile(), state.forecast, lang()));
}
function renderChecklist() {
  const total = state.checklist.length;
  $("#checklistOut").innerHTML =
    `<div class="check-progress" id="checkProg"></div>` +
    state.checklist.map((it, i) => {
      const isDone = state.checkState[it.item] ? " done" : "";
      return `<label class="check-item${isDone}"><input type="checkbox" data-k="${i}" ${isDone ? "checked" : ""}>
        <span><span class="check-cat">${esc(it.category)}</span>${esc(it.item)}</span></label>`;
    }).join("");
  $("#checkProg").textContent = `${Object.values(state.checkState).filter(Boolean).length} / ${total} prepared`;
  $$("#checklistOut input").forEach((c) => c.addEventListener("change", () => {
    const item = state.checklist[+c.dataset.k].item;
    state.checkState[item] = c.checked;
    localStorage.setItem("ms_check", JSON.stringify(state.checkState));
    c.closest(".check-item").classList.toggle("done", c.checked);
    $("#checkProg").textContent = `${Object.values(state.checkState).filter(Boolean).length} / ${total} prepared`;
  }));
}

// ----------------------------- Real-time alerts (no server) ----------------
function startAlertSimulation() {
  let i = 0;
  showAlert(currentAlert(profile().location, state.forecast));
  setInterval(() => {
    if (!state.forecast) return;
    const phase = PHASES[i % PHASES.length];
    showAlert(simulateAlert(profile().location, state.forecast, phase));
    i++;
  }, 6000);
}

// ----------------------------- AI settings --------------------------------
function updateBadge() {
  const b = $("#engineBadge"), l = $("#engineLabel");
  if (isLLMConfigured()) {
    const c = getLLMConfig();
    l.textContent = "AI · " + c.provider;
    b.classList.add("remote");
  } else {
    l.textContent = "On-device";
    b.classList.remove("remote");
  }
}
function loadAISettings() {
  const saved = JSON.parse(localStorage.getItem("ms_ai") || "null");
  if (saved && saved.apiKey) {
    configureLLM(saved);
    $("#aiProvider").value = saved.provider || "gemini";
    $("#aiKey").value = saved.apiKey;
    $("#aiModel").value = saved.model || "";
  }
  updateBadge();
}
$("#aiSave").addEventListener("click", () => {
  const provider = $("#aiProvider").value;
  const apiKey = $("#aiKey").value.trim();
  const model = $("#aiModel").value.trim();
  if (!apiKey) { alert("Enter an API key, or use 'Use on-device'."); return; }
  const cfg = { provider, apiKey, model };
  configureLLM(cfg);
  localStorage.setItem("ms_ai", JSON.stringify(cfg));
  updateBadge();
  genPlan();
});
$("#aiClear").addEventListener("click", () => {
  configureLLM({ provider: null, apiKey: null, model: null });
  localStorage.removeItem("ms_ai");
  $("#aiKey").value = ""; $("#aiModel").value = "";
  updateBadge();
  genPlan();
});

// ----------------------------- Init ----------------------------------------
(async () => {
  document.documentElement.lang = lang();
  loadAISettings();
  loadCommunity();
  state.forecast = await getForecast(profile().location);
  await loadForecast();
  genPlan();
  startAlertSimulation();
})();
