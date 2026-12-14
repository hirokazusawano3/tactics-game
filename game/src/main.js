// main.js — ASHEN RELAY controller: selection, movement, the forecast-first
// combat flow, all eight abilities, the enemy phase, terrain start-of-turn
// effects, campaign progression and the screenshot staging hook.
//
// Flow: click a Warden -> blue move tiles -> click to move -> red range
// tiles -> hover an enemy for the forecast -> click once to confirm the
// forecast, click again to strike. Abilities, Wait and End Phase are buttons.

import { TILE, BOARD_W, BOARD_H, CLASSES, ABILITIES } from "./config.js";
import { MAPS } from "./maps.js";
import { makeRng, clockSeed } from "./rng.js";
import { createBattle, newCampaign, living, checkEnd } from "./state.js";
import { moveRange, ringTiles, forecast, healAmount, unitAt, terrainAt, dist, key } from "./rules.js";
import { planEnemyTurn } from "./ai.js";
import { drawBoard } from "./render.js";
import { renderPanel, renderForecast, showEndScreen } from "./ui.js";
import { sfx } from "./audio.js";
import { setupShot } from "./shots.js";

const params = new URLSearchParams(location.search);
const rng = makeRng(params.has("seed") ? Number(params.get("seed")) * 7919 + 13 : clockSeed());

const els = {
  canvas: document.getElementById("board"),
  turnLabel: document.getElementById("turnLabel"),
  mapLabel: document.getElementById("mapLabel"),
  goalLabel: document.getElementById("goalLabel"),
  order: document.getElementById("order"),
  unitCard: document.getElementById("unitCard"),
  actions: document.getElementById("actions"),
  forecast: document.getElementById("forecast"),
  log: document.getElementById("log"),
  overlay: document.getElementById("overlay"),
  overlayCard: document.getElementById("overlayCard"),
  banner: document.getElementById("banner"),
};
els.canvas.width = TILE * BOARD_W;
els.canvas.height = TILE * BOARD_H;
const ctx = els.canvas.getContext("2d");

const game = {
  battle: null, campaign: newCampaign(),
  selected: null, moveTiles: [], targetTiles: [],
  mode: "idle",           // idle | targeting (ability) | confirm (attack forecast shown)
  pendingTarget: null, abilityTiles: [],
  hover: null, floats: [], bannerText: "",
  busy: false,
  loadMap, select, onAbility, onWait, onEndPhase, showEnd,
};
window.__relay = game;

function log(text) {
  game.battle.log.push(text);
  if (game.battle.log.length > 60) game.battle.log.shift();
}

function loadMap(index) {
  game.battle = createBattle(index, rng, game.campaign);
  game.selected = null; game.mode = "idle"; game.pendingTarget = null;
  game.moveTiles = []; game.targetTiles = []; game.abilityTiles = []; game.floats = [];
  els.overlay.classList.add("hidden");
  log("— " + game.battle.map.name + " —");
  log(game.battle.map.intro);
  refresh();
}

function refresh() {
  renderPanel(els, game);
  drawBoard(ctx, {
    battle: game.battle, selected: game.selected, hover: game.hover,
    moveTiles: game.mode === "idle" ? game.moveTiles : [],
    targetTiles: game.mode === "targeting" ? game.abilityTiles : game.targetTiles,
    floats: game.floats, phaseBanner: game.bannerText,
  });
}

function select(unit) {
  if (!unit || unit.side !== "player" || unit.acted || game.battle.phase !== "player" || game.busy) return;
  game.selected = unit; game.mode = "idle"; game.pendingTarget = null;
  game.moveTiles = moveRange(game.battle.map, game.battle.units, unit);
  game.targetTiles = ringTiles(game.battle.map, unit.x, unit.y, unit.cls.minR, unit.cls.maxR)
    .filter((t) => { const o = unitAt(game.battle.units, t.x, t.y); return o && (o.side === "enemy" || (unit.classKey === "keeper" && o.side === "player" && o !== unit)); });
  sfx.select(); refresh();
}

function deselect() {
  game.selected = null; game.mode = "idle"; game.pendingTarget = null;
  game.moveTiles = []; game.targetTiles = []; game.abilityTiles = [];
  renderForecast(els, game, null, null); refresh();
}

function float(x, y, text, color) {
  game.floats.push({ x, y, text, color, rise: 0 });
  const f = game.floats[game.floats.length - 1];
  const timer = setInterval(() => { f.rise += 2; refresh(); }, 40);
  setTimeout(() => { clearInterval(timer); game.floats = game.floats.filter((q) => q !== f); refresh(); }, 700);
}

// ---------- combat resolution ----------

function rollHit(f) { return rng.next() * 100 < f.hit; }

function applyDamage(attacker, defender, dmg, crit) {
  defender.hp -= dmg;
  if (attacker.side === "player") game.battle.stats.dealt += dmg; else game.battle.stats.taken += dmg;
  float(defender.x, defender.y, crit ? "CRIT -" + dmg : "-" + dmg, crit ? "#ffd94d" : "#ffffff");
  if (defender.hp <= 0 && defender.alive) {
    defender.alive = false; defender.hp = 0;
    attacker.kills += 1;
    if (defender.side === "enemy") game.battle.stats.kills += 1;
    log(defender.name + " falls!");
    sfx.fall();
  }
}

function strikeOnce(attacker, defender, f) {
  if (!rollHit(f)) {
    if (attacker.side === "player") game.battle.stats.misses += 1;
    float(defender.x, defender.y, "MISS", "#9fd8e8");
    log(attacker.name + " attacks " + defender.name + " — missed (" + f.hit + "% to hit). " +
      (terrainAt(game.battle.map, defender.x, defender.y)?.avo ? "The terrain cover saved them." : ""));
    sfx.miss();
    return false;
  }
  const crit = rng.chance(f.crit / 100);
  const dmg = crit ? Math.round(f.dmg * 1.5) : f.dmg;
  applyDamage(attacker, defender, dmg, crit);
  log(attacker.name + " hits " + defender.name + " for " + dmg + (crit ? " (critical!)" : "") + " with " + attacker.cls.weapon + ".");
  crit ? sfx.crit() : sfx.hit();
  return true;
}

function strike(attacker, defender, bonus = 0, opts = {}) {
  const b = game.battle;
  const f = forecast(b.map, attacker, defender, bonus);
  strikeOnce(attacker, defender, f);
  // A weapon that out-ranges the defender's reply strikes twice, exactly as
  // the forecast panel promises (Damage x2, no counterattack).
  if (f.doubles && defender.alive) {
    log(attacker.name + " strikes again — " + defender.name + " cannot reply at this range.");
    strikeOnce(attacker, defender, f);
  }
  if (defender.alive && !opts.noCounter && !f.doubles) {
    const cf = forecast(b.map, defender, attacker);
    const inRange = dist(attacker, defender) >= defender.cls.minR && dist(attacker, defender) <= defender.cls.maxR;
    if (inRange) {
      if (rng.next() * 100 < cf.hit) {
        const cCrit = rng.chance(0.08);
        applyDamage(defender, attacker, cCrit ? Math.round(cf.dmg * 1.5) : cf.dmg, cCrit);
        log(defender.name + " counters for " + cf.dmg + ".");
      } else {
        float(attacker.x, attacker.y, "MISS", "#9fd8e8");
        log(defender.name + "'s counter misses.");
      }
    }
  }
  return true;
}

function heal(healer, ally, amount) {
  const healed = Math.min(amount, ally.maxHp - ally.hp);
  ally.hp += healed;
  if (healer.side === "player") game.battle.stats.healed += healed;
  float(ally.x, ally.y, "+" + healed, "#7de388");
  log(healer.name + " heals " + ally.name + " for " + healed + ".");
  sfx.heal();
}

function endUnit(unit) {
  unit.acted = true;
  if (game.selected === unit) deselect();
  afterAction();
}

function afterAction() {
  const ended = checkEnd(game.battle);
  refresh();
  if (ended) { showEnd(); return; }
  if (game.battle.phase === "player" && living(game.battle.units, "player").every((u) => u.acted)) {
    setTimeout(() => onEndPhase(), 350);
  }
}

function showEnd() {
  if (game.battle.won) sfx.win();
  showEndScreen(els, game,
    () => loadMap(game.battle.mapIndex + 1),
    () => { game.campaign.mapsWon = Math.max(0, game.campaign.mapsWon - (game.battle.won ? 1 : 0)); loadMap(game.battle.mapIndex); });
}

// ---------- player actions ----------

function onWait() {
  if (!game.selected) return;
  log(game.selected.name + " waits.");
  endUnit(game.selected);
}

function onAbility() {
  const u = game.selected;
  if (!u || u.acted) return;
  const kind = u.cls.ability;
  if (kind === "shieldwall") {
    u.shielded = true; log(u.name + " raises Shield Wall (+6 DEF)."); sfx.turn();
    endUnit(u); return;
  }
  if (kind === "shadowstep") {
    game.mode = "targeting";
    game.abilityTiles = ringTiles(game.battle.map, u.x, u.y, 1, 4)
      .filter((t) => { const ter = terrainAt(game.battle.map, t.x, t.y); return ter && ter.pass && !unitAt(game.battle.units, t.x, t.y); });
    log("Shadowstep: choose a destination tile."); refresh(); return;
  }
  if (kind === "pierce" || kind === "charge") {
    if (kind === "charge" && u.movedTiles === 0) { log("Charge needs movement first — move, then charge."); refresh(); return; }
    game.mode = "targeting";
    game.abilityTiles = ringTiles(game.battle.map, u.x, u.y, u.cls.minR, u.cls.maxR)
      .filter((t) => { const o = unitAt(game.battle.units, t.x, t.y); return o && o.side === "enemy"; });
    log(ABILITIES[kind].name + ": choose a target."); refresh(); return;
  }
  if (kind === "rekindle") {
    game.mode = "targeting";
    game.abilityTiles = ringTiles(game.battle.map, u.x, u.y, 1, 3)
      .filter((t) => { const o = unitAt(game.battle.units, t.x, t.y); return o && o.side === "player"; });
    log("Rekindle: choose an ally to heal 14 HP."); refresh(); return;
  }
  if (kind === "volley" || kind === "nova" || kind === "bombard") {
    if (kind === "bombard" && u.movedTiles > 0) { log("The mortar cannot move and bombard in one turn."); refresh(); return; }
    const [minR, maxR] = kind === "volley" ? [u.cls.minR, u.cls.maxR] : kind === "nova" ? [1, 2] : [3, 5];
    game.mode = "targeting";
    game.abilityTiles = ringTiles(game.battle.map, u.x, u.y, minR, maxR);
    log(ABILITIES[kind].name + ": choose the centre tile."); refresh(); return;
  }
}

function resolveAbilityAt(x, y) {
  const u = game.selected, b = game.battle, kind = u.cls.ability;
  if (kind === "shadowstep") {
    u.x = x; u.y = y; u.movedTiles += 4;
    log(u.name + " shadowsteps across the field."); sfx.move();
    game.mode = "idle"; select(u); return;
  }
  if (kind === "pierce") {
    const target = unitAt(b.units, x, y);
    if (!target) return;
    strike(u, target, 0, { noCounter: false });
    const dx = Math.sign(x - u.x), dy = Math.sign(y - u.y);
    const behind = unitAt(b.units, x + dx, y + dy);
    if (behind && behind.side === "enemy") { log("Pierce carries through!"); strike(u, behind, -2, { noCounter: true }); }
    endUnit(u); return;
  }
  if (kind === "charge") {
    const target = unitAt(b.units, x, y);
    if (!target) return;
    log(u.name + " charges " + u.movedTiles + " tiles into the blow!");
    strike(u, target, u.movedTiles);
    endUnit(u); return;
  }
  if (kind === "rekindle") {
    const ally = unitAt(b.units, x, y);
    if (ally) heal(u, ally, 14);
    endUnit(u); return;
  }
  if (kind === "volley") {
    const horizontal = y === u.y;
    const line = horizontal ? [{ x: x - 1, y }, { x, y }, { x: x + 1, y }] : [{ x, y: y - 1 }, { x, y }, { x, y: y + 1 }];
    for (const t of line) {
      const o = unitAt(b.units, t.x, t.y);
      if (o && o.side === "enemy") strike(u, o, -1, { noCounter: true });
      else float(t.x, t.y, "✦", "#b49fe8");
    }
    log(u.name + " looses a volley across the line.");
    endUnit(u); return;
  }
  if (kind === "nova" || kind === "bombard") {
    const splash = [{ x, y }, { x: x + 1, y }, { x: x - 1, y }, { x, y: y + 1 }, { x, y: y - 1 }];
    for (const t of splash) {
      const o = unitAt(b.units, t.x, t.y);
      if (o && o !== u) {
        const probe = { ...u, x: Math.max(0, Math.min(12, o.x - Math.sign(o.x - u.x || 1))), y: o.y };
        const f = forecast(b.map, u, o, kind === "bombard" ? 0 : -1);
        if (rng.next() * 100 < f.hit) applyDamage(u, o, f.dmg, false);
        else float(o.x, o.y, "MISS", "#9fd8e8");
      } else if (t.x >= 0 && t.y >= 0 && t.x < 13 && t.y < 11) float(t.x, t.y, "✸", "#ff9a3c");
    }
    log(u.name + (kind === "nova" ? " unleashes an Ember Nova!" : " bombards the position!"));
    sfx.crit();
    endUnit(u); return;
  }
}

// ---------- turn flow ----------

function startPhaseEffects(side) {
  for (const u of game.battle.units) {
    if (!u.alive || u.side !== side) continue;
    const t = terrainAt(game.battle.map, u.x, u.y);
    if (!t) continue;
    if (t.heal && u.hp < u.maxHp) { u.hp = Math.min(u.maxHp, u.hp + t.heal); float(u.x, u.y, "+" + t.heal, "#7de388"); }
    if (t.hurt) { u.hp -= t.hurt; float(u.x, u.y, "-" + t.hurt + " lava", "#ff9a3c"); if (u.hp <= 0) { u.alive = false; u.hp = 0; log(u.name + " is consumed by the lava seam."); } }
  }
}

function onEndPhase() {
  const b = game.battle;
  if (b.over || game.busy) return;
  deselect();
  b.phase = "enemy";
  for (const u of b.units) if (u.side === "player") u.shielded = false;
  startPhaseEffects("enemy");
  game.bannerText = "LEGION'S PHASE";
  sfx.turn(); refresh();
  setTimeout(() => { game.bannerText = ""; runEnemyPhase(); }, 650);
}

async function runEnemyPhase() {
  const b = game.battle;
  game.busy = true;
  const plans = planEnemyTurn(b, rng);
  for (const plan of plans) {
    if (b.over) break;
    const u = plan.unit;
    if (!u.alive) continue;
    if (plan.moveTo && (plan.moveTo.x !== u.x || plan.moveTo.y !== u.y)) {
      u.movedTiles = Math.abs(plan.moveTo.x - u.x) + Math.abs(plan.moveTo.y - u.y);
      u.x = plan.moveTo.x; u.y = plan.moveTo.y;
      sfx.move(); refresh();
      await wait(300);
    }
    if (plan.heal && plan.heal.alive && u.alive) { heal(u, plan.heal, healAmount(b.map, u, plan.heal)); refresh(); await wait(300); }
    else if (plan.attack && plan.attack.alive && u.alive) {
      if (dist(u, plan.attack) >= u.cls.minR && dist(u, plan.attack) <= u.cls.maxR) {
        strike(u, plan.attack);
        refresh(); await wait(340);
      }
    }
    u.acted = true;
    const ended = checkEnd(b);
    if (ended) { game.busy = false; refresh(); showEnd(); return; }
  }
  // player phase begins
  b.phase = "player"; b.turn += 1;
  for (const u of b.units) { u.acted = false; u.movedTiles = 0; if (u.side === "enemy") u.shielded = false; }
  startPhaseEffects("player");
  const ended = checkEnd(b);
  game.bannerText = "TURN " + b.turn + " — WARDENS' PHASE";
  game.busy = false;
  sfx.turn(); refresh();
  setTimeout(() => { game.bannerText = ""; refresh(); if (ended) showEnd(); }, 650);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- input ----------

function tileFromEvent(e) {
  const rect = els.canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left) / (rect.width / BOARD_W));
  const y = Math.floor((e.clientY - rect.top) / (rect.height / BOARD_H));
  return { x, y };
}

els.canvas.addEventListener("mousemove", (e) => {
  const { x, y } = tileFromEvent(e);
  game.hover = { x, y };
  const u = game.selected;
  if (u && game.mode === "idle") {
    const o = unitAt(game.battle.units, x, y);
    if (o && o.side === "enemy" && dist(u, o) >= u.cls.minR && dist(u, o) <= u.cls.maxR)
      renderForecast(els, game, o, forecast(game.battle.map, u, o, u.cls.ability === "charge" ? u.movedTiles : 0));
    else if (o && o.side === "player" && u.classKey === "keeper" && o !== u)
      els.forecast.innerHTML = "<h3>Mend</h3><p>Heal <b>" + o.name + "</b> for <b>" + healAmount(game.battle.map, u, o) + "</b> HP. Click to mend.</p>";
    else renderForecast(els, game, null, null);
  }
  refresh();
});

els.canvas.addEventListener("contextmenu", (e) => { e.preventDefault(); deselect(); });

els.canvas.addEventListener("click", (e) => {
  const b = game.battle;
  if (b.over || game.busy || b.phase !== "player") return;
  const { x, y } = tileFromEvent(e);
  const clicked = unitAt(b.units, x, y);
  const u = game.selected;

  if (game.mode === "targeting") {
    if (game.abilityTiles.some((t) => t.x === x && t.y === y)) resolveAbilityAt(x, y);
    return;
  }
  if (!u) { if (clicked && clicked.side === "player") select(clicked); return; }
  if (clicked === u) { deselect(); return; }

  // heal an ally with the keeper's normal action
  if (clicked && clicked.side === "player" && u.classKey === "keeper" && dist(u, clicked) >= 1 && dist(u, clicked) <= 2) {
    heal(u, clicked, healAmount(b.map, u, clicked));
    endUnit(u); return;
  }
  // attack: first click confirms the forecast, second click strikes
  if (clicked && clicked.side === "enemy" && dist(u, clicked) >= u.cls.minR && dist(u, clicked) <= u.cls.maxR) {
    if (u.classKey === "mortar" && u.movedTiles > 0) { log("The mortar cannot move and fire in one turn."); refresh(); return; }
    if (game.pendingTarget === clicked) {
      game.pendingTarget = null;
      strike(u, clicked, u.cls.ability === "charge" ? u.movedTiles : 0);
      endUnit(u);
    } else {
      game.pendingTarget = clicked;
      renderForecast(els, game, clicked, forecast(b.map, u, clicked, u.cls.ability === "charge" ? u.movedTiles : 0));
      log("Forecast confirmed for " + clicked.name + " — click again to strike.");
      refresh();
    }
    return;
  }
  if (clicked && clicked.side === "player" && !clicked.acted) { select(clicked); return; }
  // move
  const dest = game.moveTiles.find((t) => t.x === x && t.y === y);
  if (dest && !clicked) {
    u.movedTiles = dest.cost;
    u.x = x; u.y = y;
    sfx.move();
    log(u.name + " moves to " + (terrainAt(b.map, x, y)?.name || "the field") + ".");
    game.moveTiles = [];
    game.targetTiles = ringTiles(b.map, u.x, u.y, u.cls.minR, u.cls.maxR)
      .filter((t) => { const o = unitAt(b.units, t.x, t.y); return o && o.side === "enemy"; });
    refresh();
  }
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") deselect();
  else if (e.key === "Enter") onEndPhase();
  else if (e.key === "m" || e.key === "M") log(sfx.toggleMute() ? "Sound muted." : "Sound on.");
  else if (e.key === "w" || e.key === "W") onWait();
  refresh();
});

// ---------- boot ----------

loadMap(params.has("map") ? Math.max(0, Math.min(7, Number(params.get("map")) - 1)) : 0);
if (params.has("shot")) setupShot(game, params.get("shot"), els);
refresh();
