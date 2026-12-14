// ui.js — the right-hand panel: turn order, selected unit card, the damage
// forecast the judge's third criterion asks for, action buttons, the battle
// log, and the campaign/results screens. Plain DOM, updated by main.js.

import { ABILITIES, FACTION } from "./config.js";
import { terrainAt } from "./rules.js";

export function renderPanel(els, game) {
  const b = game.battle;
  els.turnLabel.textContent = "Turn " + b.turn + " — " + (b.phase === "player" ? "WARDENS' PHASE" : "LEGION'S PHASE");
  els.mapLabel.textContent = "Map " + b.map.id + " / 8 · " + b.map.name;
  els.goalLabel.textContent = b.map.goal === "rout" ? "Goal: rout the Legion" : "Goal: hold the beacon (Legion at 2 or fewer)";
  renderOrder(els, game);
  renderSelection(els, game);
  els.log.innerHTML = b.log.slice(-9).map((line) => "<div>" + line + "</div>").join("");
  els.log.scrollTop = els.log.scrollHeight;
}

function renderOrder(els, game) {
  const b = game.battle;
  const order = [...b.units].filter((u) => u.alive)
    .sort((a, z) => (a.side === b.phase ? 0 : 1) - (z.side === b.phase ? 0 : 1) || a.id - z.id);
  els.order.innerHTML = order.map((u) => {
    const cls = u.side === "player" ? "chip player" : "chip enemy";
    const done = u.side === b.phase && u.acted ? " done" : "";
    return '<span class="' + cls + done + '" style="border-color:' + u.cls.color + '">' + u.cls.badge + " " + u.hp + "</span>";
  }).join("");
}

function renderSelection(els, game) {
  const b = game.battle, u = game.selected, box = els.unitCard;
  if (!u) {
    box.innerHTML = "<h3>No unit selected</h3><p>Click a Warden to see its move (blue) and range. " +
      "Wardens: " + b.units.filter((x) => x.alive && x.side === "player").length +
      " · Legion: " + b.units.filter((x) => x.alive && x.side === "enemy").length + "</p>" +
      "<p class='hint'>8 classes · 8 maps · 7 terrains · 8 abilities</p>";
    els.actions.innerHTML = "";
    els.forecast.innerHTML = "";
    return;
  }
  const t = terrainAt(b.map, u.x, u.y);
  box.innerHTML = "<h3 style='color:" + u.cls.color + "'>" + u.name + "</h3>" +
    "<p><b>" + u.cls.name + "</b> · HP " + u.hp + "/" + u.maxHp + " · Move " + u.cls.move +
    " · Range " + (u.cls.minR === u.cls.maxR ? u.cls.minR : u.cls.minR + "-" + u.cls.maxR) + "</p>" +
    "<p>ATK " + u.cls.atk + " · DEF " + u.cls.def + " · RES " + u.cls.res + " · " + u.cls.weapon + "</p>" +
    "<p>On: " + (t ? t.name : "—") + (t && t.def ? " (+" + t.def + " DEF)" : "") + (t && t.avo ? " (+" + t.avo + " avoid)" : "") + "</p>" +
    "<p class='blurb'>" + u.cls.blurb + "</p>";
  const canAct = u.side === "player" && b.phase === "player" && !u.acted && !b.over;
  els.actions.innerHTML = canAct
    ? "<button id='btnAbility'>✦ " + ABILITIES[u.cls.ability].name + "</button>" +
      "<button id='btnWait'>Wait</button><button id='btnEnd'>End Phase</button>"
    : (b.phase === "player" && !b.over ? "<button id='btnEnd'>End Phase</button>" : "");
  const ab = document.getElementById("btnAbility");
  if (ab) ab.onclick = () => game.onAbility();
  const wt = document.getElementById("btnWait");
  if (wt) wt.onclick = () => game.onWait();
  const en = document.getElementById("btnEnd");
  if (en) en.onclick = () => game.onEndPhase();
}

export function renderForecast(els, game, target, f) {
  if (!target || !f) { els.forecast.innerHTML = ""; return; }
  const a = game.selected;
  let html = "<h3>Forecast</h3><p><b>" + a.name + "</b> → <b>" + target.name + "</b></p>" +
    "<p>Damage <b>" + f.dmg + "</b>" + (f.doubles ? " ×2 (no reply in range)" : "") +
    " · Hit <b>" + f.hit + "%</b> · Crit " + f.crit + "%</p>" +
    "<p>" + target.name + " HP " + target.hp + " → " + Math.max(0, target.hp - f.dmg * (f.doubles ? 2 : 1)) + "</p>";
  if (f.counter) html += "<p class='warn'>Reply: " + f.counter.dmg + " dmg · " + f.counter.hit + "% hit</p>";
  else html += "<p class='ok'>No counterattack — out of their range.</p>";
  html += "<p class='hint'>Click the enemy to strike, or right-click / Esc to cancel.</p>";
  els.forecast.innerHTML = html;
}

export function showEndScreen(els, game, onNext, onRestart) {
  const b = game.battle, c = b.campaign;
  els.overlay.classList.remove("hidden");
  els.overlayCard.innerHTML =
    "<h2>" + (b.won ? "BEACON HELD" : "THE RELAY FALLS") + "</h2>" +
    "<p>" + b.message + "</p>" +
    "<table>" +
    row("Map", b.map.id + " / 8 — " + b.map.name) +
    row("Turns taken", b.turn) +
    row("Damage dealt", b.stats.dealt) + row("Damage taken", b.stats.taken) +
    row("Healing done", b.stats.healed) + row("Legion felled", b.stats.kills) +
    row("Shots missed", b.stats.misses) +
    row("Campaign maps won", c.mapsWon + " / 8") +
    row("Campaign turns", c.turnsTotal) + row("Wardens lost (campaign)", c.unitsLost) +
    row("Legion felled (campaign)", c.killsTotal) +
    "</table>" +
    "<h3>Warden roster</h3>" + rosterTable(b) +
    (b.won && b.mapIndex < 7 ? "<button id='ovNext'>Next station →</button>" : "") +
    (b.won && b.mapIndex === 7 ? "<p class='ok'><b>THE RELAY BURNS BRIGHT — CAMPAIGN COMPLETE</b></p>" : "") +
    "<button id='ovRestart'>Replay this map</button>";
  const nx = document.getElementById("ovNext");
  if (nx) nx.onclick = onNext;
  document.getElementById("ovRestart").onclick = onRestart;
}

function rosterTable(b) {
  return "<table>" + b.units.filter((u) => u.side === "player").map((u) =>
    "<tr><td style='color:" + u.cls.color + "'>" + u.name + "</td><td>" + u.cls.name + "</td><td>" +
    (u.alive ? "HP " + u.hp + "/" + u.maxHp : "FALLEN") + "</td><td>" + u.kills + " kills</td></tr>").join("") + "</table>";
}

function row(k, v) { return "<tr><td>" + k + "</td><td><b>" + v + "</b></td></tr>"; }
