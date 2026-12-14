// shots.js — staged scenes for the maker's screenshots, reached with
// ?shot=deployment|battle|campaign|victory&seed=N&map=M. Each scene is a
// real state of the real game (units moved, HP set, a forecast open), so
// the pictures show exactly what a player sees mid-game.

import { forecast } from "./rules.js";
import { renderForecast } from "./ui.js";
import { checkEnd } from "./state.js";

export function setupShot(game, name, els) {
  const b = game.battle;
  if (name === "deployment") {
    // Map 1 opening: the commander is selected, her blue move range and the
    // turn-order chips are on screen before a single step is taken.
    const sera = b.units.find((u) => u.classKey === "lancer" && u.side === "player");
    game.select(sera);
    b.log.push("Deployment: every Warden ready. Rout the Legion to hold Station One.");
  }
  if (name === "battle") {
    // Map 2 mid-battle: the longbow keeper has advanced into the emberwood
    // and has a Legion sage in range — forecast open, one click from firing.
    game.loadMap(1);
    const bb = game.battle;
    const archer = bb.units.find((u) => u.classKey === "archer");
    const sage = bb.units.find((u) => u.classKey === "sage" && u.side === "enemy");
    const lancer = bb.units.find((u) => u.classKey === "lancer" && u.side === "enemy");
    archer.x = 6; archer.y = 5; archer.movedTiles = 2;
    sage.x = 6; sage.y = 2; sage.hp = 14;
    lancer.x = 5; lancer.y = 3; lancer.hp = 17;
    bb.units.find((u) => u.classKey === "scout" && u.side === "enemy").hp = 9;
    bb.turn = 3; bb.stats.dealt = 41; bb.stats.kills = 1;
    bb.log.push("Tomas Longsight advances through the emberwood (+1 DEF, +20 avoid).");
    bb.log.push("Pip Ashwalker fells a Soot Stalker in the trees.");
    bb.log.push("Forecast open: Longbow vs " + sage.name + " — click again to strike.");
    game.select(archer);
    game.pendingTarget = sage;
    renderForecast(els, game, sage, forecast(bb.map, archer, sage));
  }
  if (name === "campaign") {
    // Map 6, the Drowned Relay at night-flood: a full eight-a-side battle
    // already joined around the central beacon.
    game.loadMap(5);
    const bb = game.battle;
    const spots = { lancer: [6, 6], bulwark: [5, 6], archer: [4, 5], scout: [7, 5], sage: [5, 4], keeper: [6, 4], mortar: [3, 6], rider: [8, 6] };
    for (const u of bb.units) if (u.side === "player" && spots[u.classKey]) { u.x = spots[u.classKey][0]; u.y = spots[u.classKey][1]; }
    const espots = { bulwark: [6, 3], lancer: [5, 3], archer: [7, 2], sage: [6, 2], scout: [8, 4], rider: [4, 3], mortar: [6, 1], keeper: [7, 3] };
    for (const u of bb.units) if (u.side === "enemy" && espots[u.classKey]) { u.x = espots[u.classKey][0]; u.y = espots[u.classKey][1]; u.hp = Math.max(6, u.hp - 7); }
    bb.turn = 5; bb.stats.dealt = 96; bb.stats.kills = 2;
    bb.log.push("Turn 5 at the Drowned Relay: the beacon is contested from both bridges.");
    bb.log.push("Greta Fusewright's mortar covers the north bridge (range 3-5).");
    const rider = bb.units.find((u) => u.classKey === "rider");
    game.select(rider);
  }
  if (name === "victory") {
    // A won map: every Legion unit felled, the results screen up with the
    // campaign record and the full Warden roster.
    const bb = game.battle;
    for (const u of bb.units) if (u.side === "enemy") { u.alive = false; u.hp = 0; }
    bb.units.find((u) => u.classKey === "scout").kills = 2;
    bb.units.find((u) => u.classKey === "lancer").kills = 2;
    bb.stats.dealt = 118; bb.stats.taken = 37; bb.stats.healed = 22; bb.stats.kills = 5; bb.stats.misses = 2;
    bb.turn = 6;
    checkEnd(bb);
    game.showEnd();
  }
}
