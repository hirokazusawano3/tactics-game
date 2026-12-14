// rules.js — the tactics maths, pure and testable: movement ranges by
// Dijkstra over terrain cost, weapon ranges as rings, and the damage
// forecast the player sees before committing (might - soak, terrain
// defence, hit = 90 - avoid, crit = 8%, doubled strike when a weapon
// out-ranges the defender's reply).

import { TERRAIN } from "./config.js";

export const key = (x, y) => x + "," + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function terrainAt(map, x, y) {
  if (y < 0 || y >= map.rows.length || x < 0 || x >= map.rows[0].length) return null;
  return TERRAIN[map.rows[y][x]] || TERRAIN["."];
}

export function unitAt(units, x, y) {
  return units.find((u) => u.alive && u.x === x && u.y === y) || null;
}

// Every tile a unit may end its move on, with the cheapest cost to get there.
// Enemy units block passage; allied units can be passed but not shared.
export function moveRange(map, units, unit) {
  const cls = unit.cls;
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const frontier = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const cur = frontier.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      const t = terrainAt(map, nx, ny);
      if (!t || !t.pass) continue;
      const occupant = unitAt(units, nx, ny);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + t.move;
      if (cost > cls.move) continue;
      const k = key(nx, ny);
      if (best.has(k) && best.get(k) <= cost) continue;
      best.set(k, cost);
      frontier.push({ x: nx, y: ny, cost });
    }
  }
  const tiles = [];
  for (const [k, cost] of best) {
    const [x, y] = k.split(",").map(Number);
    if (unitAt(units, x, y) && !(x === unit.x && y === unit.y)) continue;
    tiles.push({ x, y, cost });
  }
  return tiles;
}

// Tiles inside a weapon/ability ring around (x, y).
export function ringTiles(map, x, y, minR, maxR) {
  const out = [];
  for (let ty = 0; ty < map.rows.length; ty++)
    for (let tx = 0; tx < map.rows[ty].length; tx++) {
      const d = Math.abs(tx - x) + Math.abs(ty - y);
      if (d >= minR && d <= maxR) out.push({ x: tx, y: ty });
    }
  return out;
}

export function canTarget(attacker, defender) {
  const d = dist(attacker, defender);
  return d >= attacker.cls.minR && d <= attacker.cls.maxR;
}

export function canCounter(attacker, defender) {
  const d = dist(attacker, defender);
  return d >= defender.cls.minR && d <= defender.cls.maxR;
}

// The full forecast shown in the preview panel. No hidden numbers.
export function forecast(map, attacker, defender, bonus = 0) {
  const aTile = terrainAt(map, attacker.x, attacker.y);
  const dTile = terrainAt(map, defender.x, defender.y);
  const might = attacker.cls.atk + bonus + (aTile && aTile.high ? 1 : 0);
  const soak = attacker.cls.arcane ? defender.cls.res : defender.cls.def;
  const dmg = Math.max(0, might - soak - (dTile ? dTile.def : 0) - (defender.shielded ? 6 : 0));
  const hit = Math.max(5, Math.min(100, 92 - (dTile ? dTile.avo : 0)));
  const doubles = canTarget(attacker, defender) && !canCounter(attacker, defender);
  const counter = canCounter(attacker, defender) ? forecastCounter(map, attacker, defender) : null;
  return { dmg, hit, crit: 8, doubles, counter, might, weapon: attacker.cls.weapon };
}

function forecastCounter(map, attacker, defender) {
  const dTile = terrainAt(map, defender.x, defender.y);
  const aTile = terrainAt(map, attacker.x, attacker.y);
  const might = defender.cls.atk + (dTile && dTile.high ? 1 : 0);
  const soak = defender.cls.arcane ? attacker.cls.res : attacker.cls.def;
  const dmg = Math.max(0, might - soak - (aTile ? aTile.def : 0) - (attacker.shielded ? 6 : 0));
  const hit = Math.max(5, Math.min(100, 92 - (aTile ? aTile.avo : 0)));
  return { dmg, hit, crit: 8 };
}

export function healAmount(map, healer, ally) {
  const t = terrainAt(map, ally.x, ally.y);
  return 10 + healer.cls.atk + (t && t.heal ? 2 : 0);
}
