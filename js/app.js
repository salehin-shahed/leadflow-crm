"use strict";

/* LeadFlow CRM — lead pipeline dashboard.
   Pure HTML/CSS/JS: no framework, no server, no network calls.
   Leads persist in localStorage; sample data is fictional. */

const STORAGE_KEY = "leadflow-leads-v1";
const STAGE_COLORS = {
  New: "#94a3b8",
  Contacted: "#38bdf8",
  Replied: "#4f46e5",
  Meeting: "#0d9488",
  Won: "#16a34a",
  Lost: "#dc2626"
};

const $ = (id) => document.getElementById(id);
const money = (n) =>
  "$" + Math.round(n).toLocaleString("en-US");

function escapeHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function isoFromDate(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
}
function todayIso() {
  return isoFromDate(new Date());
}
function addDaysIso(iso, days) {
  const date = new Date(iso + "T00:00:00");
  date.setDate(date.getDate() + days);
  return isoFromDate(date);
}
function diffDays(iso) {
  const a = Date.parse(iso + "T00:00:00Z");
  const b = Date.parse(todayIso() + "T00:00:00Z");
  return Math.round((a - b) / 86400000);
}
function formatDate(iso) {
  return new Date(iso + "T00:00:00").toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short"
  });
}

function seedLeads() {
  const today = todayIso();
  return LEADFLOW_SEED_ROWS.map((row, index) => ({
    id: "lead-" + (index + 1),
    name: row[0],
    contact: row[1],
    niche: row[2],
    city: row[3],
    source: row[4],
    stage: row[5],
    value: row[6],
    pain: row[7],
    urgency: row[8],
    budgetFit: row[9],
    followUp: addDaysIso(today, row[10]),
    created: addDaysIso(today, row[11]),
    need: row[12],
    notes: row[13],
    activity: [
      { date: addDaysIso(today, row[11]), text: "Lead added from " + row[4] + "." },
      { date: addDaysIso(today, Math.min(row[11] + 2, 0)), text: row[13] }
    ]
  }));
}

function loadLeads() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    }
  } catch (error) {
    /* Corrupted storage falls back to the demo seed below. */
  }
  return seedLeads();
}

let leads = loadLeads();
let selectedId = null;
let viewMode = "board";
let editingId = null;
let templateType = "follow";

function saveLeads() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
  } catch (error) {
    showToast("Could not save in this browser — changes will not persist.");
  }
}

/* ---------- scoring ---------- */

function leadScore(lead) {
  return Math.round(lead.pain * 4 + lead.urgency * 3 + lead.budgetFit * 3);
}
function priorityOf(score) {
  if (score >= 80) return "hot";
  if (score >= 60) return "warm";
  return "cold";
}
function priorityLabel(score) {
  const p = priorityOf(score);
  return p.charAt(0).toUpperCase() + p.slice(1);
}
function isOpen(lead) {
  return lead.stage !== "Won" && lead.stage !== "Lost";
}
function isDue(lead) {
  return isOpen(lead) && diffDays(lead.followUp) <= 0;
}
function dueInfo(lead) {
  if (!isOpen(lead)) return { label: lead.stage, cls: "" };
  const diff = diffDays(lead.followUp);
  if (diff < 0) return { label: "Overdue " + Math.abs(diff) + "d", cls: "is-overdue" };
  if (diff === 0) return { label: "Due today", cls: "is-today" };
  if (diff === 1) return { label: "Tomorrow", cls: "" };
  return { label: formatDate(lead.followUp), cls: "" };
}
function nextAction(lead) {
  const score = leadScore(lead);
  if (lead.stage === "Won") return "Send the kickoff checklist and confirm the monthly care plan start date.";
  if (lead.stage === "Lost") return "Park it. Revisit in 90 days with a fresh idea, not the same pitch.";
  if (diffDays(lead.followUp) < 0) return "Follow up today — this lead is " + Math.abs(diffDays(lead.followUp)) + " day(s) overdue and cooling fast.";
  if (lead.stage === "New") return score >= 80
    ? "Hot lead: send the first message today with one specific idea for their business."
    : "Send a short first message naming one problem you spotted and one fix.";
  if (lead.stage === "Contacted") return "Follow up with proof: a relevant demo link, not another pitch.";
  if (lead.stage === "Replied") return "They replied — answer their question, then offer two concrete times for a short call.";
  if (lead.stage === "Meeting") return "Send a one-page summary before the meeting: problem, fix, price, timeline.";
  return "Review this lead and set the next step.";
}

/* ---------- filtering ---------- */

function filteredLeads() {
  const query = $("searchInput").value.trim().toLowerCase();
  const niche = $("nicheFilter").value;
  const priority = $("priorityFilter").value;
  const sort = $("sortSelect").value;

  const result = leads.filter((lead) => {
    if (niche !== "all" && lead.niche !== niche) return false;
    if (priority === "due" && !isDue(lead)) return false;
    if (["hot", "warm", "cold"].includes(priority) &&
        priorityOf(leadScore(lead)) !== priority) return false;
    if (query) {
      const haystack = [lead.name, lead.contact, lead.city, lead.niche, lead.need, lead.source]
        .join(" ").toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  const by = {
    score: (a, b) => leadScore(b) - leadScore(a),
    value: (a, b) => b.value - a.value,
    followUp: (a, b) => a.followUp.localeCompare(b.followUp),
    newest: (a, b) => b.created.localeCompare(a.created),
    name: (a, b) => a.name.localeCompare(b.name)
  };
  return result.sort(by[sort] || by.score);
}

function selectedLead() {
  return leads.find((lead) => lead.id === selectedId) || null;
}

function ensureSelection() {
  if (selectedLead()) return;
  const due = leads.filter(isDue).sort((a, b) => leadScore(b) - leadScore(a))[0];
  const first = due || leads.slice().sort((a, b) => leadScore(b) - leadScore(a))[0];
  selectedId = first ? first.id : null;
  if (first) templateType = defaultTemplate(first);
}

function defaultTemplate(lead) {
  if (lead.stage === "New") return "first";
  if (lead.stage === "Meeting") return "meeting";
  if (lead.stage === "Won") return "care";
  return "follow";
}

/* ---------- rendering ---------- */

function renderStats() {
  const open = leads.filter(isOpen);
  const won = leads.filter((l) => l.stage === "Won");
  const lost = leads.filter((l) => l.stage === "Lost");
  const pipeline = open.reduce((sum, l) => sum + l.value, 0);
  const weighted = open.reduce(
    (sum, l) => sum + l.value * LEADFLOW_STAGE_PROBABILITY[l.stage], 0);
  const wonValue = won.reduce((sum, l) => sum + l.value, 0);
  const due = leads.filter(isDue);
  const overdue = due.filter((l) => diffDays(l.followUp) < 0);
  const hot = open.filter((l) => leadScore(l) >= 80);
  const closed = won.length + lost.length;
  const winRate = closed ? won.length / closed : null;

  $("statPipeline").textContent = money(pipeline);
  $("statPipelineNote").textContent = open.length + " open deal" + (open.length === 1 ? "" : "s");
  $("statWeighted").textContent = money(weighted);
  $("statWon").textContent = money(wonValue);
  $("statWonNote").textContent = won.length + " client" + (won.length === 1 ? "" : "s") + " won";
  $("statDue").textContent = String(due.length);
  $("statDueNote").textContent = overdue.length
    ? overdue.length + " already overdue"
    : "Nothing overdue — nice";
  $("statHot").textContent = String(hot.length);
  $("statWinRate").textContent = winRate === null ? "–" : Math.round(winRate * 100) + "%";
  $("statWinRateNote").textContent = closed
    ? won.length + " won · " + lost.length + " lost"
    : "No closed deals yet";

  const avgScore = open.length
    ? open.reduce((sum, l) => sum + leadScore(l), 0) / open.length
    : 0;
  const discipline = open.length ? 1 - overdue.length / open.length : 1;
  const health = Math.round(
    (avgScore / 100) * 40 + discipline * 35 + (winRate === null ? 0.5 : winRate) * 25);
  $("healthScore").textContent = String(health);
  $("healthMeter").style.width = health + "%";
  $("healthNote").textContent = overdue.length
    ? "Clear the " + overdue.length + " overdue follow-up(s) to lift this score fastest."
    : "Follow-ups are under control. Keep feeding the top of the pipeline.";
}

function leadCardHtml(lead) {
  const score = leadScore(lead);
  const due = dueInfo(lead);
  const stageIndex = LEADFLOW_BOARD_STAGES.indexOf(lead.stage);
  const prev = LEADFLOW_BOARD_STAGES[stageIndex - 1];
  const next = LEADFLOW_BOARD_STAGES[stageIndex + 1];
  return (
    '<article class="lead-card' + (lead.id === selectedId ? " is-selected" : "") +
      '" draggable="true" data-lead-id="' + lead.id + '" tabindex="0">' +
      '<div class="lead-card-top">' +
        '<div><p class="lead-name">' + escapeHtml(lead.name) + "</p>" +
        '<p class="lead-meta">' + escapeHtml(lead.contact) + " · " + escapeHtml(lead.city) + "</p></div>" +
        '<span class="score-badge ' + priorityOf(score) + '" title="Lead score">' + score + "</span>" +
      "</div>" +
      '<p class="lead-need">' + escapeHtml(lead.need) + "</p>" +
      '<div class="lead-card-foot">' +
        '<span class="lead-value">' + money(lead.value) + "</span>" +
        '<span class="lead-due ' + due.cls + '">' + due.label + "</span>" +
      "</div>" +
      '<div class="move-btns">' +
        '<button type="button" data-move="-1" data-lead-id="' + lead.id + '"' +
          (prev ? "" : " disabled") + ">← " + (prev || "Start") + "</button>" +
        '<button type="button" data-move="1" data-lead-id="' + lead.id + '"' +
          (next ? "" : " disabled") + ">" + (next || "Done") + " →</button>" +
      "</div>" +
    "</article>"
  );
}

function renderBoard(visible) {
  const board = $("board");
  board.innerHTML = LEADFLOW_BOARD_STAGES.map((stage) => {
    const inStage = visible.filter((l) => l.stage === stage);
    const total = inStage.reduce((sum, l) => sum + l.value, 0);
    return (
      '<section class="column" data-stage="' + stage + '">' +
        '<div class="column-head"><h3>' + stage + '</h3>' +
        '<span class="column-count">' + inStage.length + "</span></div>" +
        '<p class="column-total">' + money(total) + " in this stage</p>" +
        '<div class="column-cards">' +
          (inStage.length
            ? inStage.map(leadCardHtml).join("")
            : '<p class="column-empty">No leads here.<br>Drag a card in.</p>') +
        "</div>" +
      "</section>"
    );
  }).join("");

  board.querySelectorAll(".lead-card").forEach((card) => {
    const id = card.getAttribute("data-lead-id");
    card.addEventListener("click", (event) => {
      if (event.target.closest("[data-move]")) return;
      selectLead(id);
    });
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectLead(id);
      }
    });
    card.addEventListener("dragstart", (event) => {
      event.dataTransfer.setData("text/plain", id);
      event.dataTransfer.effectAllowed = "move";
    });
  });
  board.querySelectorAll("[data-move]").forEach((button) => {
    button.addEventListener("click", () => {
      moveLead(button.getAttribute("data-lead-id"), Number(button.getAttribute("data-move")));
    });
  });
  board.querySelectorAll(".column").forEach((column) => {
    column.addEventListener("dragover", (event) => {
      event.preventDefault();
      column.classList.add("is-drop-target");
    });
    column.addEventListener("dragleave", () => column.classList.remove("is-drop-target"));
    column.addEventListener("drop", (event) => {
      event.preventDefault();
      column.classList.remove("is-drop-target");
      const id = event.dataTransfer.getData("text/plain");
      setStage(id, column.getAttribute("data-stage"));
    });
  });
}

function renderList(visible) {
  const body = $("listBody");
  $("listEmpty").hidden = visible.length > 0;
  body.innerHTML = visible.map((lead) => {
    const score = leadScore(lead);
    const due = dueInfo(lead);
    return (
      '<tr data-lead-id="' + lead.id + '"' +
        (lead.id === selectedId ? ' class="is-selected"' : "") + ">" +
        '<td><span class="list-name">' + escapeHtml(lead.name) + "</span>" +
          '<br><span class="list-sub">' + escapeHtml(lead.contact) + " · " +
          escapeHtml(lead.city) + " · " + escapeHtml(lead.niche) + "</span></td>" +
        '<td><span class="pill stage">' + lead.stage + "</span></td>" +
        '<td><span class="pill ' + priorityOf(score) + '">' + score + " · " +
          priorityLabel(score) + "</span></td>" +
        '<td class="num"><strong>' + money(lead.value) + "</strong></td>" +
        '<td><span class="lead-due ' + due.cls + '">' + due.label + "</span></td>" +
        "<td>" + escapeHtml(lead.source) + "</td>" +
      "</tr>"
    );
  }).join("");
  body.querySelectorAll("tr[data-lead-id]").forEach((row) => {
    row.addEventListener("click", () => selectLead(row.getAttribute("data-lead-id")));
  });
}

function messageFor(lead, type) {
  const firstName = lead.contact.replace(/^Dr\.\s*/, "").split(" ")[0];
  const need = lead.need.charAt(0).toLowerCase() + lead.need.slice(1);
  if (type === "first") {
    return "Hi " + firstName + ", I was looking at " + lead.name +
      " and noticed one thing that is probably costing you enquiries: " + need +
      " is hard to do from your current page. I build exactly this for " +
      lead.niche.toLowerCase() + " businesses — happy to send a short example " +
      "made for " + lead.name + " so you can judge it yourself. Worth a look?";
  }
  if (type === "meeting") {
    return "Hi " + firstName + ", looking forward to our chat. Before we speak, " +
      "here is the short version: " + need + ", a clean mobile-first design, " +
      "and everything set up so enquiries land straight in your inbox. " +
      "The full package is " + money(lead.value) + " one-time, and I will walk " +
      "you through exactly what is included on the call.";
  }
  if (type === "care") {
    return "Hi " + firstName + ", quick update from my side: everything for " +
      lead.name + " is on track. This month I will also check your page speed, " +
      "backups and enquiry forms as part of your care plan, and send you a " +
      "short summary. Anything you would like changed on the site meanwhile?";
  }
  return "Hi " + firstName + ", just following up on my last message about " +
    lead.name + ". The idea was simple: " + need + ", so customers can act " +
    "the moment they find you instead of going to a competitor. " +
    "Shall I send the short example I prepared? No pressure either way.";
}

function renderDetail() {
  const card = $("detailCard");
  const lead = selectedLead();
  if (!lead) {
    card.innerHTML = '<div class="card-head"><h2>No lead selected</h2>' +
      "<p>Add your first lead to get started.</p></div>";
    return;
  }
  const score = leadScore(lead);
  const due = dueInfo(lead);
  const bars = [
    ["Pain", lead.pain, 40],
    ["Urgency", lead.urgency, 30],
    ["Budget fit", lead.budgetFit, 30]
  ].map(([label, value, weight]) => {
    const points = Math.round((value / 10) * weight);
    return '<div class="score-bar-row"><span>' + label + "</span>" +
      '<span class="meter"><span style="width:' + value * 10 + '%"></span></span>' +
      "<span>" + points + "/" + weight + "</span></div>";
  }).join("");

  const activity = (lead.activity || []).slice().reverse().map((item) =>
    "<li><time>" + formatDate(item.date) + "</time>" + escapeHtml(item.text) + "</li>"
  ).join("");

  card.innerHTML =
    '<div class="detail-head"><div>' +
      "<h2>" + escapeHtml(lead.name) + "</h2>" +
      '<p class="detail-sub">' + escapeHtml(lead.contact) + " · " + escapeHtml(lead.city) + "</p>" +
    "</div>" +
    '<span class="score-badge ' + priorityOf(score) + '">' + score + "</span></div>" +
    '<div class="detail-tags">' +
      '<span class="pill stage">' + lead.stage + "</span>" +
      '<span class="pill ' + priorityOf(score) + '">' + priorityLabel(score) + " lead</span>" +
      '<span class="pill">' + escapeHtml(lead.niche) + "</span>" +
      '<span class="pill">via ' + escapeHtml(lead.source) + "</span>" +
    "</div>" +
    '<dl class="detail-grid">' +
      "<div><dt>Deal value</dt><dd>" + money(lead.value) + "</dd></div>" +
      "<div><dt>Weighted</dt><dd>" +
        money(lead.value * LEADFLOW_STAGE_PROBABILITY[lead.stage]) + "</dd></div>" +
      "<div><dt>Next follow-up</dt><dd>" + formatDate(lead.followUp) +
        ' <span class="lead-due ' + due.cls + '">(' + due.label + ")</span></dd></div>" +
      "<div><dt>Added</dt><dd>" + formatDate(lead.created) + "</dd></div>" +
    "</dl>" +
    "<p><strong>What they need:</strong> " + escapeHtml(lead.need || "Not noted yet") + "</p>" +
    (lead.notes ? "<p><strong>Notes:</strong> " + escapeHtml(lead.notes) + "</p>" : "") +
    '<div class="score-bars">' + bars + "</div>" +
    '<p class="next-action"><strong>Next action:</strong> ' + escapeHtml(nextAction(lead)) + "</p>" +
    '<div class="detail-actions">' +
      '<button type="button" class="btn btn-primary btn-small" id="markContactedBtn">Mark contacted (+3 days)</button>' +
      '<button type="button" class="btn btn-ghost btn-small" id="editLeadBtn">Edit lead</button>' +
    "</div>" +
    '<div class="message-box">' +
      '<div class="message-row">' +
        '<select id="templateSelect" aria-label="Message template">' +
          '<option value="first">First message</option>' +
          '<option value="follow">Follow-up</option>' +
          '<option value="meeting">Before the meeting</option>' +
          '<option value="care">Client care update</option>' +
        "</select>" +
        '<button type="button" class="btn btn-ghost btn-small" id="copyMessageBtn">Copy message</button>' +
      "</div>" +
      '<textarea id="messageText" rows="7">' + escapeHtml(messageFor(lead, templateType)) + "</textarea>" +
    "</div>" +
    '<ul class="activity">' + activity + "</ul>" +
    '<div class="note-row">' +
      '<input type="text" id="noteInput" aria-label="Add an activity note">' +
      '<button type="button" class="btn btn-ghost btn-small" id="addNoteBtn">Add note</button>' +
    "</div>";

  $("templateSelect").value = templateType;
  $("templateSelect").addEventListener("change", (event) => {
    templateType = event.target.value;
    $("messageText").value = messageFor(lead, templateType);
  });
  $("copyMessageBtn").addEventListener("click", copyMessage);
  $("markContactedBtn").addEventListener("click", () => markContacted(lead.id));
  $("editLeadBtn").addEventListener("click", () => openLeadForm(lead));
  $("addNoteBtn").addEventListener("click", () => addNote(lead.id));
  $("noteInput").addEventListener("keydown", (event) => {
    if (event.key === "Enter") addNote(lead.id);
  });
}

function renderQueue() {
  const queue = leads.filter(isOpen)
    .sort((a, b) => a.followUp.localeCompare(b.followUp) || leadScore(b) - leadScore(a))
    .slice(0, 7);
  $("followUpQueue").innerHTML = queue.length
    ? queue.map((lead) => {
        const due = dueInfo(lead);
        return "<li><button type=\"button\" data-lead-id=\"" + lead.id + "\">" +
          '<span><span class="queue-name">' + escapeHtml(lead.name) + "</span>" +
          '<span class="queue-sub">' + lead.stage + " · score " + leadScore(lead) +
          " · " + money(lead.value) + "</span></span>" +
          '<span class="queue-when ' + due.cls + '">' + due.label + "</span>" +
          "</button></li>";
      }).join("")
    : '<li class="queue-sub">No open leads. Add one to start the queue.</li>';
  $("followUpQueue").querySelectorAll("[data-lead-id]").forEach((button) => {
    button.addEventListener("click", () => selectLead(button.getAttribute("data-lead-id")));
  });
}

function renderBreakdown(listId, insightId, rows, insightText) {
  const max = Math.max.apply(null, rows.map((r) => r.value).concat([1]));
  $(listId).innerHTML = rows.map((row) =>
    "<li>" +
      '<div class="source-row"><span>' + escapeHtml(row.label) + "</span>" +
      "<strong>" + escapeHtml(row.display) + "</strong></div>" +
      '<div class="meter"><span style="width:' + Math.round((row.value / max) * 100) + '%"></span></div>' +
    "</li>"
  ).join("");
  $(insightId).textContent = insightText;
}

function renderInsights() {
  const bySource = LEADFLOW_SOURCES.map((source) => ({
    label: source,
    value: leads.filter((l) => l.source === source).length
  })).filter((r) => r.value > 0).sort((a, b) => b.value - a.value);
  const topSource = bySource[0];
  renderBreakdown(
    "sourceList", "sourceInsight",
    bySource.map((r) => ({ label: r.label, value: r.value, display: r.value + " lead" + (r.value === 1 ? "" : "s") })),
    topSource
      ? topSource.label + " is a top lead source (" + topSource.value + " leads). Double down there first."
      : "No leads yet."
  );

  const byNiche = LEADFLOW_NICHES.map((niche) => {
    const open = leads.filter((l) => l.niche === niche && isOpen(l));
    return {
      label: niche,
      value: open.reduce((sum, l) => sum + l.value * LEADFLOW_STAGE_PROBABILITY[l.stage], 0),
      count: open.length
    };
  }).filter((r) => r.count > 0).sort((a, b) => b.value - a.value).slice(0, 5);
  const topNiche = byNiche[0];
  renderBreakdown(
    "nicheList", "nicheInsight",
    byNiche.map((r) => ({ label: r.label, value: r.value, display: money(r.value) + " weighted" })),
    topNiche
      ? topNiche.label + " carries the strongest weighted pipeline right now."
      : "No open leads yet."
  );
}

function renderChart() {
  const canvas = $("stageChart");
  const stages = ["New", "Contacted", "Replied", "Meeting"];
  const values = stages.map((stage) =>
    leads.filter((l) => l.stage === stage).reduce((sum, l) => sum + l.value, 0));
  const width = canvas.clientWidth || 640;
  const height = 220;
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);
  ctx.clearRect(0, 0, width, height);

  const max = Math.max.apply(null, values.concat([1]));
  const padTop = 34;
  const padBottom = 34;
  const chartHeight = height - padTop - padBottom;
  const slot = width / stages.length;
  const barWidth = Math.min(92, slot * 0.52);

  ctx.strokeStyle = "#dde3f0";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, height - padBottom + 0.5);
  ctx.lineTo(width, height - padBottom + 0.5);
  ctx.stroke();

  stages.forEach((stage, index) => {
    const value = values[index];
    const barHeight = Math.max(3, (value / max) * chartHeight);
    const x = slot * index + (slot - barWidth) / 2;
    const y = height - padBottom - barHeight;
    ctx.fillStyle = STAGE_COLORS[stage];
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, barWidth, barHeight, [8, 8, 0, 0]);
    else ctx.rect(x, y, barWidth, barHeight);
    ctx.fill();

    ctx.fillStyle = "#16203a";
    ctx.font = "700 14px 'Segoe UI', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(money(value), x + barWidth / 2, y - 10);
    ctx.fillStyle = "#5b6884";
    ctx.font = "600 13px 'Segoe UI', system-ui, sans-serif";
    ctx.fillText(stage, x + barWidth / 2, height - 12);
  });
}

function render() {
  ensureSelection();
  const visible = filteredLeads();
  renderStats();
  $("board").hidden = viewMode !== "board";
  $("listView").hidden = viewMode !== "list";
  $("boardViewBtn").classList.toggle("is-active", viewMode === "board");
  $("listViewBtn").classList.toggle("is-active", viewMode === "list");
  if (viewMode === "board") {
    renderBoard(visible);
    const lostCount = visible.filter((l) => l.stage === "Lost").length;
    $("resultCount").textContent =
      "Showing " + (visible.length - lostCount) + " of " + leads.length + " leads" +
      (lostCount ? " (" + lostCount + " lost — see List view)" : "");
  } else {
    renderList(visible);
    $("resultCount").textContent = "Showing " + visible.length + " of " + leads.length + " leads";
  }
  renderDetail();
  renderQueue();
  renderInsights();
  renderChart();
}

/* ---------- actions ---------- */

let toastTimer = null;
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3200);
}

function selectLead(id) {
  selectedId = id;
  const lead = selectedLead();
  if (lead) templateType = defaultTemplate(lead);
  render();
}

function setStage(id, stage) {
  const lead = leads.find((l) => l.id === id);
  if (!lead || lead.stage === stage) return;
  lead.stage = stage;
  lead.activity = lead.activity || [];
  lead.activity.push({ date: todayIso(), text: "Moved to " + stage + "." });
  if (stage === "Won") lead.followUp = addDaysIso(todayIso(), 7);
  selectedId = id;
  saveLeads();
  render();
  showToast(lead.name + " moved to " + stage + ".");
}

function moveLead(id, direction) {
  const lead = leads.find((l) => l.id === id);
  if (!lead) return;
  const index = LEADFLOW_BOARD_STAGES.indexOf(lead.stage);
  const next = LEADFLOW_BOARD_STAGES[index + direction];
  if (next) setStage(id, next);
}

function markContacted(id) {
  const lead = leads.find((l) => l.id === id);
  if (!lead) return;
  if (lead.stage === "New") lead.stage = "Contacted";
  lead.followUp = addDaysIso(todayIso(), 3);
  lead.activity = lead.activity || [];
  lead.activity.push({ date: todayIso(), text: "Contacted. Next follow-up in 3 days." });
  saveLeads();
  render();
  showToast(lead.name + " marked contacted — follow-up set for " + formatDate(lead.followUp) + ".");
}

function addNote(id) {
  const input = $("noteInput");
  const text = input.value.trim();
  if (!text) {
    showToast("Write a note first.");
    input.focus();
    return;
  }
  const lead = leads.find((l) => l.id === id);
  if (!lead) return;
  lead.activity = lead.activity || [];
  lead.activity.push({ date: todayIso(), text: text });
  lead.notes = text;
  saveLeads();
  render();
  showToast("Note added to " + lead.name + ".");
}

function copyMessage() {
  const text = $("messageText").value;
  const done = () => showToast("Message copied — paste it into WhatsApp or email.");
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
  } else {
    fallbackCopy(text, done);
  }
}
function fallbackCopy(text, done) {
  const area = $("messageText");
  area.focus();
  area.select();
  try {
    document.execCommand("copy");
    done();
  } catch (error) {
    showToast("Copy failed — select the text and copy it manually.");
  }
}

function exportCsv() {
  const header = ["Business", "Contact", "City", "Niche", "Source", "Stage",
    "Value USD", "Score", "Priority", "Next follow-up", "Added", "Need", "Notes"];
  const quote = (value) => '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"';
  const rows = leads.map((lead) => [
    lead.name, lead.contact, lead.city, lead.niche, lead.source, lead.stage,
    lead.value, leadScore(lead), priorityLabel(leadScore(lead)),
    lead.followUp, lead.created, lead.need, lead.notes
  ].map(quote).join(","));
  const blob = new Blob([[header.map(quote).join(",")].concat(rows).join("\n")],
    { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "leadflow-leads-" + todayIso() + ".csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast("CSV exported — " + leads.length + " leads.");
}

/* ---------- add / edit form ---------- */

function fillSelect(id, options, includeAllLabel) {
  const select = $(id);
  select.innerHTML =
    (includeAllLabel ? '<option value="all">' + includeAllLabel + "</option>" : "") +
    options.map((option) =>
      '<option value="' + escapeHtml(option) + '">' + escapeHtml(option) + "</option>"
    ).join("");
}

function updateFormScore() {
  const score = Math.round(
    Number($("formPain").value) * 4 +
    Number($("formUrgency").value) * 3 +
    Number($("formBudget").value) * 3);
  $("formPainOut").textContent = $("formPain").value;
  $("formUrgencyOut").textContent = $("formUrgency").value;
  $("formBudgetOut").textContent = $("formBudget").value;
  $("formScorePreview").textContent = String(score);
  const pill = $("formPriorityPreview");
  pill.textContent = priorityLabel(score);
  pill.className = "pill " + priorityOf(score);
}

function openLeadForm(lead) {
  editingId = lead ? lead.id : null;
  $("leadModalTitle").textContent = lead ? "Edit lead" : "Add lead";
  $("deleteLeadBtn").hidden = !lead;
  $("formError").hidden = true;
  $("formName").value = lead ? lead.name : "";
  $("formContact").value = lead ? lead.contact : "";
  $("formCity").value = lead ? lead.city : "";
  $("formNiche").value = lead ? lead.niche : LEADFLOW_NICHES[0];
  $("formSource").value = lead ? lead.source : LEADFLOW_SOURCES[0];
  $("formStage").value = lead ? lead.stage : "New";
  $("formValue").value = lead ? lead.value : 899;
  $("formNeed").value = lead ? lead.need : "";
  $("formPain").value = lead ? lead.pain : 7;
  $("formUrgency").value = lead ? lead.urgency : 7;
  $("formBudget").value = lead ? lead.budgetFit : 7;
  $("formFollowUp").value = lead ? lead.followUp : todayIso();
  $("formNotes").value = lead ? lead.notes : "";
  updateFormScore();
  $("leadModal").hidden = false;
  $("formName").focus();
}

function closeLeadForm() {
  $("leadModal").hidden = true;
  editingId = null;
}

function submitLeadForm(event) {
  event.preventDefault();
  const name = $("formName").value.trim();
  const contact = $("formContact").value.trim();
  const value = Number($("formValue").value);
  const error = $("formError");
  if (!name || !contact) {
    error.textContent = "Business name and contact person are both required.";
    error.hidden = false;
    return;
  }
  if (!Number.isFinite(value) || value < 0) {
    error.textContent = "Deal value must be a number of 0 or more.";
    error.hidden = false;
    return;
  }
  const fields = {
    name: name,
    contact: contact,
    city: $("formCity").value.trim() || "—",
    niche: $("formNiche").value,
    source: $("formSource").value,
    stage: $("formStage").value,
    value: Math.round(value),
    need: $("formNeed").value.trim(),
    pain: Number($("formPain").value),
    urgency: Number($("formUrgency").value),
    budgetFit: Number($("formBudget").value),
    followUp: $("formFollowUp").value || todayIso(),
    notes: $("formNotes").value.trim()
  };
  if (editingId) {
    const lead = leads.find((l) => l.id === editingId);
    if (lead) Object.assign(lead, fields);
    selectedId = editingId;
    showToast(name + " updated.");
  } else {
    const lead = Object.assign({
      id: "lead-" + Date.now().toString(36),
      created: todayIso(),
      activity: [{ date: todayIso(), text: "Lead added from " + fields.source + "." }]
    }, fields);
    leads.unshift(lead);
    selectedId = lead.id;
    showToast(name + " added to the pipeline.");
  }
  saveLeads();
  closeLeadForm();
  render();
}

function deleteLead() {
  if (!editingId) return;
  const lead = leads.find((l) => l.id === editingId);
  if (!lead) return;
  if (!window.confirm("Delete " + lead.name + " from the pipeline?")) return;
  leads = leads.filter((l) => l.id !== editingId);
  if (selectedId === editingId) selectedId = null;
  saveLeads();
  closeLeadForm();
  render();
  showToast(lead.name + " deleted.");
}

/* ---------- wiring ---------- */

function init() {
  fillSelect("nicheFilter", LEADFLOW_NICHES, "All niches");
  fillSelect("formNiche", LEADFLOW_NICHES);
  fillSelect("formSource", LEADFLOW_SOURCES);
  fillSelect("formStage", LEADFLOW_STAGES);

  ["searchInput", "nicheFilter", "priorityFilter", "sortSelect"].forEach((id) => {
    $(id).addEventListener("input", render);
    $(id).addEventListener("change", render);
  });
  $("boardViewBtn").addEventListener("click", () => { viewMode = "board"; render(); });
  $("listViewBtn").addEventListener("click", () => { viewMode = "list"; render(); });
  $("addLeadBtn").addEventListener("click", () => openLeadForm(null));
  $("exportBtn").addEventListener("click", exportCsv);
  $("resetBtn").addEventListener("click", () => {
    if (!window.confirm("Reset LeadFlow to the original sample leads? Your edits will be lost.")) return;
    leads = seedLeads();
    selectedId = null;
    saveLeads();
    render();
    showToast("Demo data reset.");
  });
  $("closeModalBtn").addEventListener("click", closeLeadForm);
  $("cancelModalBtn").addEventListener("click", closeLeadForm);
  $("leadModal").addEventListener("click", (event) => {
    if (event.target === $("leadModal")) closeLeadForm();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !$("leadModal").hidden) closeLeadForm();
  });
  ["formPain", "formUrgency", "formBudget"].forEach((id) => {
    $(id).addEventListener("input", updateFormScore);
  });
  $("leadForm").addEventListener("submit", submitLeadForm);
  $("deleteLeadBtn").addEventListener("click", deleteLead);

  let resizeTimer = null;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(renderChart, 150);
  });

  render();
}

document.addEventListener("DOMContentLoaded", init);
