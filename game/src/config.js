// config.js — ASHEN RELAY: every number the rest of the game reads.
// Unit classes, terrain, weapons and the campaign's shape live here so the
// balance can be read at a glance and the screenshots can quote it honestly:
// 8 classes, 8 maps, 8 abilities, 7 terrain kinds.

export const TILE = 62;
export const BOARD_W = 13;
export const BOARD_H = 11;

export const TERRAIN = {
  ".": { name: "Ashen Plain", move: 1, def: 0, avo: 0, pass: true, color: "#3a4149" },
  "F": { name: "Emberwood", move: 2, def: 1, avo: 20, pass: true, color: "#234534" },
  "H": { name: "Cinder Hill", move: 2, def: 1, avo: 10, pass: true, color: "#6b543a", high: true },
  "B": { name: "Beacon Fort", move: 1, def: 2, avo: 10, pass: true, color: "#7a6420", heal: 4 },
  "R": { name: "Relay Road", move: 1, def: 0, avo: 0, pass: true, color: "#565048" },
  "W": { name: "Floodwater", move: 99, def: 0, avo: 0, pass: false, color: "#1d4e5f" },
  "X": { name: "Obsidian Wall", move: 99, def: 0, avo: 0, pass: false, color: "#191c22" },
  "L": { name: "Lava Seam", move: 1, def: 0, avo: 0, pass: true, color: "#8f2d12", hurt: 3 },
};

// Each class: one silhouette letter-badge, one job, one ability.
// atk is might added to the weapon, def soaks physical hits, res soaks arcane.
export const CLASSES = {
  lancer: {
    name: "Relay Lancer", badge: "L", color: "#57c7e3", hp: 24, move: 5,
    atk: 8, def: 5, res: 2, minR: 1, maxR: 1, arcane: false,
    weapon: "Signal Pike", ability: "pierce",
    blurb: "Balanced spear line. Pierce strikes through to the tile behind.",
  },
  bulwark: {
    name: "Bulwark Knight", badge: "K", color: "#e8c85a", hp: 32, move: 4,
    atk: 7, def: 9, res: 3, minR: 1, maxR: 1, arcane: false,
    weapon: "Gate Shield & Mace", ability: "shieldwall",
    blurb: "The wall. Shield Wall doubles defence until the next turn.",
  },
  scout: {
    name: "Ash Scout", badge: "S", color: "#8fe388", hp: 20, move: 7,
    atk: 7, def: 3, res: 3, minR: 1, maxR: 1, arcane: false,
    weapon: "Twin Kris", ability: "shadowstep",
    blurb: "Fastest feet in the Relay. Shadowstep teleports up to 4 tiles.",
  },
  rider: {
    name: "Dune Rider", badge: "R", color: "#f2a65a", hp: 26, move: 7,
    atk: 9, def: 4, res: 1, minR: 1, maxR: 1, arcane: false,
    weapon: "Curved Sabre", ability: "charge",
    blurb: "Cavalry of the salt roads. Charge gains +1 damage per tile ridden.",
  },
  archer: {
    name: "Longbow Keeper", badge: "A", color: "#b49fe8", hp: 19, move: 4,
    atk: 8, def: 3, res: 4, minR: 2, maxR: 3, arcane: false,
    weapon: "Relay Longbow", ability: "volley",
    blurb: "Range 2-3, blind up close. Volley rains on a 3-tile line.",
  },
  sage: {
    name: "Ember Sage", badge: "E", color: "#ff7d6b", hp: 18, move: 4,
    atk: 10, def: 2, res: 7, minR: 1, maxR: 2, arcane: true,
    weapon: "Cinder Tome", ability: "nova",
    blurb: "Arcane fire vs resistance. Nova blasts the target and its neighbours.",
  },
  keeper: {
    name: "Lantern Keeper", badge: "M", color: "#7de8c3", hp: 20, move: 5,
    atk: 5, def: 3, res: 8, minR: 1, maxR: 2, arcane: true,
    weapon: "Mending Lantern", ability: "rekindle",
    blurb: "Heals allies at range 1-2. Rekindle restores 14 HP at range 3.",
  },
  mortar: {
    name: "Siege Mortar", badge: "G", color: "#e88bb0", hp: 21, move: 3,
    atk: 11, def: 4, res: 2, minR: 3, maxR: 5, arcane: false,
    weapon: "Beacon Mortar", ability: "bombard",
    blurb: "Range 3-5 splash shell. Cannot move and fire in the same turn.",
  },
};

export const ABILITIES = {
  pierce: { name: "Pierce", note: "Hit the foe and the unit directly behind it." },
  shieldwall: { name: "Shield Wall", note: "Self: +6 DEF until your next turn." },
  shadowstep: { name: "Shadowstep", note: "Teleport to any open tile within 4." },
  charge: { name: "Charge", note: "Attack now; +1 damage per tile moved this turn." },
  volley: { name: "Volley", note: "Damage every unit in a chosen 3-tile row or column." },
  nova: { name: "Ember Nova", note: "Arcane blast: target tile plus all adjacent tiles." },
  rekindle: { name: "Rekindle", note: "Heal one ally 14 HP at range up to 3." },
  bombard: { name: "Bombard", note: "Shell any tile at range 3-5; splash hits neighbours." },
};

export const FACTION = {
  player: { name: "Beacon Wardens", color: "#57c7e3" },
  enemy: { name: "Cinder Legion", color: "#ff5a4e" },
};

export const CAMPAIGN_SIZE = 8;
export const CLASS_COUNT = Object.keys(CLASSES).length;
