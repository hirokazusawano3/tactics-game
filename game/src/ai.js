// ai.js — the Cinder Legion's orders. Deliberately readable, not random:
// healers mend the most wounded ally in reach, mortars shell the densest
// Warden cluster, everyone else advances on the nearest Warden, prefers a
// kill, then the highest expected damage, and camps on forts and hills.

import { moveRange, ringTiles, forecast, healAmount, unitAt, terrainAt, dist } from "./rules.js";

export function planEnemyTurn(battle, rng) {
  const actions = [];
  const foes = battle.units.filter((u) => u.alive && u.side === "player");
  for (const unit of battle.units.filter((u) => u.alive && u.side === "enemy")) {
    if (!foes.some((f) => f.alive)) break;
    actions.push(planUnit(battle, unit, rng));
  }
  return actions.filter(Boolean);
}

function planUnit(battle, unit, rng) {
  const units = battle.units;
  if (unit.classKey === "keeper") {
    const hurt = units.filter((u) => u.alive && u.side === "enemy" && u.hp < u.maxHp)
      .sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
    if (hurt) {
      const dest = bestTileToward(battle, unit, hurt, unit.cls.minR, unit.cls.maxR);
      if (dest) return { unit, moveTo: dest, heal: hurt };
    }
  }
  const moves = moveRange(battle.map, units, unit);
  let best = null;
  for (const tile of moves) {
    const probe = { ...unit, x: tile.x, y: tile.y };
    const targets = units.filter((u) => u.alive && u.side === "player" &&
      dist(probe, u) >= unit.cls.minR && dist(probe, u) <= unit.cls.maxR);
    for (const target of targets) {
      const f = forecast(battle.map, probe, target);
      const expected = f.dmg * (f.hit / 100) * (f.doubles ? 2 : 1);
      let score = expected + rng.next() * 1.5;
      if (f.dmg >= target.hp) score += 50;                 // a kill outranks everything
      if (target.isCommander) score += 6;                  // the Legion hunts Sera
      const t = terrainAt(battle.map, tile.x, tile.y);
      if (t) score += t.def * 2 + (t.heal ? 3 : 0);        // camp on strong ground
      if (!best || score > best.score) best = { unit, moveTo: tile, attack: target, score };
    }
  }
  if (best) return best;
  // No shot from anywhere: march on the nearest Warden and stop on good ground.
  const foes = units.filter((u) => u.alive && u.side === "player");
  foes.sort((a, b) => dist(unit, a) - dist(unit, b));
  const foe = foes[0];
  if (!foe) return { unit, moveTo: { x: unit.x, y: unit.y } };
  let dest = { x: unit.x, y: unit.y }, bestScore = -Infinity;
  for (const tile of moves) {
    const t = terrainAt(battle.map, tile.x, tile.y);
    const score = -dist(tile, foe) * 2 + (t ? t.def * 2 : 0) + rng.next();
    if (score > bestScore) { bestScore = score; dest = tile; }
  }
  return { unit, moveTo: dest };
}

function bestTileToward(battle, unit, ally, minR, maxR) {
  const moves = moveRange(battle.map, battle.units, unit);
  const inRange = moves.filter((t) => { const d = Math.abs(t.x - ally.x) + Math.abs(t.y - ally.y); return d >= minR && d <= maxR; });
  if (inRange.length) return inRange[0];
  let dest = null, bd = Infinity;
  for (const t of moves) { const d = Math.abs(t.x - ally.x) + Math.abs(t.y - ally.y); if (d < bd) { bd = d; dest = t; } }
  return dest;
}

export { ringTiles, unitAt };
