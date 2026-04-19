// ============================================================
//  COUNTERGOAL — scipt.js
//  Firebase Realtime Database — données partagées en temps réel
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, onValue, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCVxua9Zvtv_XgtT-QcsEB-DFmoDaN5ikc",
  authDomain: "counter-57672.firebaseapp.com",
  databaseURL: "https://counter-57672-default-rtdb.firebaseio.com",
  projectId: "counter-57672",
  storageBucket: "counter-57672.firebasestorage.app",
  messagingSenderId: "179385322826",
  appId: "1:179385322826:web:5fb06ac19ecc694d8245b3"
};

const app = initializeApp(firebaseConfig);
const db  = getDatabase(app);

// ---- PALETTE COULEURS ----
const COLORS = [
  "#157a40", "#22bb62", "#0f5c30", "#4dcc80", "#1a9950",
  "#0a3d1f", "#2ecc71", "#1abc9c", "#0f9b5f", "#34d399",
  "#059669", "#10b981", "#065f46", "#047857", "#6ee7b7",
  "#1D9E75", "#0d9488", "#14b8a6", "#0f766e", "#5eead4",
  "#22c55e", "#16a34a", "#15803d", "#166534", "#4ade80"
];

// ---- COMPTEURS ----
const BASE = [
  { name: "Kamil",                 goal: 70     },
  { name: "Souratoul Yassin",      goal: 236    },
  { name: "Souratoul Moulkou",     goal: 31     },
  { name: "Souratoul Ikhlass",     goal: 28000  },
  { name: "Salatoul Alall Nabi",   goal: 124000 },
  { name: "Rabi",                  goal: 901    },
  { name: "Bichri",                goal: 92     },
  { name: "Taysir",                goal: 28     },
  { name: "Midadi",                goal: 28     },
  { name: "Hisnou",                goal: 11     },
  { name: "Sindidi",               goal: 1111   },
  { name: "Diawartou",             goal: 4356   },
  { name: "Touhfatou",             goal: 12000  },
  { name: "Fawzeyni",              goal: 28     },
  { name: "Ikfini",                goal: 101    },
  { name: "Wakaana",               goal: 818    },
  { name: "Karamna",               goal: 79     },
  { name: "Mawahibou",             goal: 166    },
  { name: "Khidma",                goal: 92     },
  { name: "Nourou Dareyni",        goal: 99     },
  { name: "Dialibatoul",           goal: 166    },
  { name: "Astahfirulahbihi",      goal: 1225   },
  { name: "Amdah",                 goal: 75     },
  { name: "Afdaloul siar",         goal: 55     },
  { name: "Ahmadou Moukhniyane",   goal: 158    }
];

// ---- ÉTAT ----
const ADMIN_PASSWORD = "bismillah";
let adminUnlocked   = false;
let pendingResetIdx = null;
let modalMode       = "unlock";
let scores          = {};

// ============================================================
//  UTILITAIRES
// ============================================================

function fmt(n) { return Math.round(n).toLocaleString("fr-FR"); }

function pct(score, goal) {
  if (!goal || goal <= 0) return 0;
  return Math.min(100, Math.round((score / goal) * 100));
}

function esc(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function safeKey(name) {
  return name.replace(/[.#$[\]\s]/g, "_");
}

// ============================================================
//  FIREBASE — écoute temps réel
// ============================================================

function listenToScores() {
  onValue(ref(db, "scores"), (snapshot) => {
    scores = snapshot.val() || {};
    render();
  });
}

// ============================================================
//  ADMIN
// ============================================================

function toggleAdmin() {
  if (adminUnlocked) {
    adminUnlocked = false;
    document.getElementById("admin-btn").textContent = "🔒 Admin";
    document.getElementById("admin-btn").classList.remove("unlocked");
    render();
  } else {
    modalMode = "unlock";
    pendingResetIdx = null;
    document.getElementById("modal-title").textContent = "Accès administrateur";
    document.getElementById("modal-desc").textContent  = "Entrez le mot de passe pour activer le mode admin.";
    openModal();
  }
}

// ============================================================
//  RESET
// ============================================================

function openResetModal(i) {
  if (!adminUnlocked) return;
  pendingResetIdx = i;
  modalMode = "reset";
  document.getElementById("modal-title").textContent = "Réinitialiser";
  document.getElementById("modal-desc").textContent  = `Remettre "${BASE[i].name}" à zéro ?`;
  openModal();
}

// ============================================================
//  MODAL
// ============================================================

function openModal() {
  document.getElementById("modal-pw").value          = "";
  document.getElementById("modal-err").textContent   = "";
  document.getElementById("modal").style.display     = "flex";
  setTimeout(() => document.getElementById("modal-pw").focus(), 50);
}

function closeModal() {
  document.getElementById("modal").style.display = "none";
  pendingResetIdx = null;
}

function confirmModal() {
  const pw = document.getElementById("modal-pw").value;
  if (pw !== ADMIN_PASSWORD) {
    document.getElementById("modal-err").textContent = "Mot de passe incorrect.";
    document.getElementById("modal-pw").value = "";
    document.getElementById("modal-pw").focus();
    return;
  }
  if (modalMode === "unlock") {
    adminUnlocked = true;
    document.getElementById("admin-btn").textContent = "🔓 Admin (actif)";
    document.getElementById("admin-btn").classList.add("unlocked");
    closeModal();
    render();
  } else if (modalMode === "reset" && pendingResetIdx !== null) {
    const key = safeKey(BASE[pendingResetIdx].name);
    runTransaction(ref(db, `scores/${key}`), () => 0);
    closeModal();
  }
}

// ============================================================
//  RÉSUMÉ
// ============================================================

function renderSummary() {
  const total  = BASE.length;
  const done   = BASE.filter(b => (scores[safeKey(b.name)] || 0) >= b.goal).length;
  const avgPct = Math.round(
    BASE.reduce((a, b) => a + pct(scores[safeKey(b.name)] || 0, b.goal), 0) / total
  );
  const el = document.getElementById("summary");
  if (!el) return;
  el.innerHTML = `
    <div class="stat">
      <div class="stat-label">Objectifs atteints</div>
      <div class="stat-value">${done} / ${total}</div>
    </div>
    <div class="stat">
      <div class="stat-label">Progression moyenne</div>
      <div class="stat-value">${avgPct}%</div>
    </div>
    <div class="stat">
      <div class="stat-label">En cours</div>
      <div class="stat-value">${total - done}</div>
    </div>
  `;
}

// ============================================================
//  TRI
// ============================================================

function getSorted() {
  const sel  = document.getElementById("sort-sel")?.value || "default";
  const list = BASE.map((b, i) => ({ b, i, score: scores[safeKey(b.name)] || 0 }));
  if (sel === "pct-desc") return [...list].sort((a, b) => pct(b.score, b.b.goal) - pct(a.score, a.b.goal));
  if (sel === "pct-asc")  return [...list].sort((a, b) => pct(a.score, a.b.goal) - pct(b.score, b.b.goal));
  if (sel === "name")     return [...list].sort((a, b) => a.b.name.localeCompare(b.b.name, "fr"));
  return list;
}

// ============================================================
//  RENDU
// ============================================================

function render() {
  renderSummary();
  const grid = document.getElementById("grid");
  if (!grid) return;
  grid.innerHTML = "";

  getSorted().forEach(({ b, i, score }) => {
    const p     = pct(score, b.goal);
    const done  = score >= b.goal;
    const color = COLORS[i % COLORS.length];

    const card = document.createElement("div");
    card.className = "card";
    card.style.setProperty("--card-color", color);

    card.innerHTML = `
      <div class="card-name" title="${esc(b.name)}">${esc(b.name)}</div>
      <div class="card-score">${fmt(score)}</div>
      <div class="card-goal">Objectif : ${fmt(b.goal)}</div>
      <div class="bar-track">
        <div class="bar-fill" style="width:${p}%"></div>
      </div>
      <div class="bar-footer">
        <span class="card-pct">${p}%</span>
        <span class="${done ? "badge-ok" : "badge-prog"}">${done ? "✓ Atteint" : "En cours"}</span>
      </div>
      <div class="input-row">
        <input
          type="number" min="1" step="1" placeholder="+ valeur"
          id="inp-${i}" aria-label="Ajouter au compteur ${esc(b.name)}"
        />
        <button onclick="addVal(${i})">Ajouter</button>
      </div>
      ${adminUnlocked ? `
        <div style="display:flex;justify-content:flex-end;margin-top:4px">
          <button class="btn-reset" onclick="openResetModal(${i})">Réinitialiser</button>
        </div>` : ""}
      <div class="card-error" id="err-${i}" role="alert"></div>
    `;

    grid.appendChild(card);

    const inp = card.querySelector(`#inp-${i}`);
    if (inp) inp.addEventListener("keydown", e => { if (e.key === "Enter") addVal(i); });
  });
}

// ============================================================
//  AJOUTER UNE VALEUR
// ============================================================

function addVal(i) {
  const inp = document.getElementById("inp-" + i);
  const err = document.getElementById("err-" + i);
  if (!inp || !err) return;

  const raw = inp.value;
  const v   = Number(raw);
  if (!raw || isNaN(v) || v <= 0 || !Number.isInteger(v)) {
    err.textContent = "Entre un nombre entier positif.";
    inp.focus();
    return;
  }

  err.textContent = "";
  inp.value       = "";
  inp.disabled    = true;

  const key = safeKey(BASE[i].name);
  runTransaction(ref(db, `scores/${key}`), (current) => (current || 0) + v)
    .then(() => { inp.disabled = false; inp.focus(); })
    .catch(() => { err.textContent = "Erreur réseau, réessaie."; inp.disabled = false; });
}

// ============================================================
//  INIT
// ============================================================

document.addEventListener("DOMContentLoaded", () => {
  const pw = document.getElementById("modal-pw");
  if (pw) pw.addEventListener("keydown", e => { if (e.key === "Enter") confirmModal(); });

  window.toggleAdmin    = toggleAdmin;
  window.addVal         = addVal;
  window.openResetModal = openResetModal;
  window.closeModal     = closeModal;
  window.confirmModal   = confirmModal;
  window.render         = render;
  window.listenToScores = listenToScores;

  listenToScores();
  render();
});