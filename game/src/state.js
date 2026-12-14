// state.js — builds a battle from a map definition: units with names,
// levels that scale the Legion, the turn counter and the campaign record
// (maps won, units lost, turns taken) the results screen reports.

import { CLASSES } from "./config.js";
import { MAPS } from "./maps.js";

const WARDEN_NAMES = {
  lancer: "Commander Sera", bulwark: "Bram the Gate", scout: "Pip Ashwalker",
  rider: "Yara of the Roads", archer: "Tomas Longsight", sage: "Ines Emberhand",
  keeper: "Brother Ansel", mortar: "Greta Fusewright",
};
const LEGION_NAMES = ["Cinder Husk", "Ash Thrall", "Ember Fiend", "Coal Brute", "Soot Stalker", "Pyre Witch", "Magma Hound", "Slag Knight", "Fume Archer"];

let uid = 1;

export function makeUnit(classKey, side, x, y, level, rng) {
  const cls = CLASSES[classKey];
  const bonus = side === "enemy" ? Math.max(0, level - 1) : 0;
  const hp = cls.hp + bonus * 2;
  const name = side === "player"
    ? (WARDEN_NAMES[classKey] || cls.name)
    : rng.pick(LEGION_NAMES) + " " + (["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX"][Math.min(8, level - 1)] || "I");
  return {
    id: uid++, classKey, cls, side, x, y, level,
    name, maxHp: hp, hp, alive: true,
    acted: false, movedTiles: 0, shielded: false, isCommander: false,
    kills: 0,
  };
}

export function createBattle(mapIndex, rng, campaign) {
  uid = 1;
  const map = MAPS[mapIndex];
  const units = [];
  map.player.forEach((classKey, i) => {
    const [x, y] = map.playerPos[i];
    const u = makeUnit(classKey, "player", x, y, 1, rng);
    if (i === (map.commander ?? 0) && mapIndex === MAPS.length - 1) u.isCommander = true;
    if (classKey === "lancer" && mapIndex === 0) u.isCommander = true;
    units.push(u);
  });
  map.enemies.forEach(([classKey, level], i) => {
    const [x, y] = map.enemyPos[i];
    units.push(makeUnit(classKey, "enemy", x, y, level, rng));
  });
  return {
    map, mapIndex, units, turn: 1, phase: "player",
    over: false, won: false, log: [], campaign,
    stats: { dealt: 0, taken: 0, healed: 0, kills: 0, misses: 0 },
    message: map.intro,
  };
}

export function newCampaign() {
  return { mapsWon: 0, turnsTotal: 0, unitsLost: 0, killsTotal: 0, startedAt: Date.now() };
}

export function living(units, side) {
  return units.filter((u) => u.alive && u.side === side);
}

export function checkEnd(battle) {
  const players = living(battle.units, "player");
  const enemies = living(battle.units, "enemy");
  const commander = battle.units.find((u) => u.isCommander);
  if (commander && !commander.alive) return finish(battle, false, "Commander Sera has fallen. The relay goes dark.");
  if (players.length === 0) return finish(battle, false, "Every Warden has fallen.");
  if (battle.map.goal === "rout" && enemies.length === 0) return finish(battle, true, "The Legion is routed. The beacon holds.");
  if (battle.map.goal === "beacon") {
    const holder = players.find((u) => battle.map.rows[u.y][u.x] === "B");
    if (holder && enemies.length <= 2) return finish(battle, true, holder.name + " holds the beacon and the Legion breaks.");
  }
  return null;
}

function finish(battle, won, why) {
  battle.over = true; battle.won = won; battle.message = why;
  battle.campaign.turnsTotal += battle.turn;
  if (won) battle.campaign.mapsWon += 1;
  battle.campaign.killsTotal += battle.stats.kills;
  battle.campaign.unitsLost += battle.units.filter((u) => u.side === "player" && !u.alive).length;
  return battle;
}
