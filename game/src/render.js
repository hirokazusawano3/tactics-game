// render.js — draws the whole board on one canvas: terrain with texture
// strokes, range overlays that tint but never hide the grid, units as
// shield-shaped tokens with class-colour silhouettes, HP pips, the beacon
// flame, and floating combat text. No images: everything is vector code.

import { TILE } from "./config.js";

const TERRAIN_DRAW = {
  ".": ["#3a4149", "#454e58"], "F": ["#1f4030", "#2a5a3c"], "H": ["#6b543a", "#7d6444"],
  "B": ["#7a6420", "#96792a"], "R": ["#565048", "#655c50"], "W": ["#17424f", "#1d5a6d"],
  "X": ["#14161c", "#23262f"], "L": ["#7e2410", "#a83a14"],
};

export function drawBoard(ctx, view) {
  const { battle, moveTiles, targetTiles, selected, hover, floats, phaseBanner } = view;
  const map = battle.map;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let y = 0; y < map.rows.length; y++)
    for (let x = 0; x < map.rows[y].length; x++)
      drawTile(ctx, map.rows[y][x], x, y, battle.turn);
  drawOverlay(ctx, moveTiles, "rgba(87,199,227,0.34)");
  drawOverlay(ctx, targetTiles, "rgba(255,90,78,0.38)");
  if (selected) ring(ctx, selected.x, selected.y, "#ffe066", 3);
  if (hover) ring(ctx, hover.x, hover.y, "rgba(255,255,255,0.65)", 2);
  for (const u of battle.units) if (u.alive) drawUnit(ctx, u, battle);
  for (const f of floats) {
    ctx.font = "bold 17px Georgia, serif";
    ctx.fillStyle = f.color;
    ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.lineWidth = 3;
    const tx = f.x * TILE + TILE / 2, ty = f.y * TILE + 18 - f.rise;
    ctx.strokeText(f.text, tx, ty); ctx.fillText(f.text, tx, ty);
  }
  if (phaseBanner) drawBanner(ctx, phaseBanner);
}

function drawTile(ctx, ch, x, y, turn) {
  const [base, alt] = TERRAIN_DRAW[ch] || TERRAIN_DRAW["."];
  const px = x * TILE, py = y * TILE;
  ctx.fillStyle = (x + y) % 2 ? base : alt;
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = "rgba(0,0,0,0.28)"; ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  ctx.lineWidth = 2;
  if (ch === "F") { // emberwood: three trunk-and-canopy glyphs
    for (const [ox, oy] of [[16, 40], [34, 22], [46, 44]]) {
      ctx.strokeStyle = "#0d2417"; ctx.beginPath(); ctx.moveTo(px + ox, py + oy + 8); ctx.lineTo(px + ox, py + oy - 2); ctx.stroke();
      ctx.fillStyle = "#35704a"; ctx.beginPath(); ctx.arc(px + ox, py + oy - 8, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff9a3c"; ctx.fillRect(px + ox + 4, py + oy - 12, 3, 3);
    }
  } else if (ch === "H") {
    ctx.strokeStyle = "#93754e"; ctx.beginPath();
    ctx.moveTo(px + 12, py + 44); ctx.lineTo(px + 31, py + 18); ctx.lineTo(px + 50, py + 44); ctx.stroke();
  } else if (ch === "W") {
    ctx.strokeStyle = "rgba(140,220,240,0.5)"; ctx.beginPath();
    ctx.moveTo(px + 8, py + 24); ctx.quadraticCurveTo(px + 22, py + 16, px + 36, py + 24); ctx.quadraticCurveTo(px + 48, py + 30, px + 56, py + 24);
    ctx.moveTo(px + 8, py + 42); ctx.quadraticCurveTo(px + 22, py + 34, px + 36, py + 42); ctx.stroke();
  } else if (ch === "X") {
    ctx.fillStyle = "#2c2f38"; ctx.fillRect(px + 8, py + 14, TILE - 16, TILE - 24);
    ctx.fillStyle = "#3a3e49"; ctx.fillRect(px + 8, py + 14, TILE - 16, 7);
  } else if (ch === "L") {
    const flick = Math.sin(turn * 2 + x * 1.7 + y) * 3;
    ctx.fillStyle = "#ffb03a"; ctx.beginPath();
    ctx.moveTo(px + 10, py + 34 + flick); ctx.quadraticCurveTo(px + 31, py + 8, px + 52, py + 34 - flick);
    ctx.quadraticCurveTo(px + 31, py + 44, px + 10, py + 34 + flick); ctx.fill();
  } else if (ch === "B") {
    ctx.fillStyle = "#2e2a1c"; ctx.fillRect(px + 22, py + 26, 18, 26);
    const flick = Math.sin(turn * 3 + x) * 2;
    ctx.fillStyle = "#ffd94d"; ctx.beginPath(); ctx.arc(px + 31, py + 18 + flick * 0.3, 9 + flick * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ff9a3c"; ctx.beginPath(); ctx.arc(px + 31, py + 19, 5, 0, Math.PI * 2); ctx.fill();
  } else if (ch === "R") {
    ctx.fillStyle = "rgba(0,0,0,0.16)"; ctx.fillRect(px + 26, py, 10, TILE);
  }
}

function drawOverlay(ctx, tiles, color) {
  if (!tiles) return;
  ctx.fillStyle = color;
  for (const t of tiles) ctx.fillRect(t.x * TILE + 2, t.y * TILE + 2, TILE - 4, TILE - 4);
}

function ring(ctx, x, y, color, w) {
  ctx.strokeStyle = color; ctx.lineWidth = w;
  ctx.strokeRect(x * TILE + 2, y * TILE + 2, TILE - 4, TILE - 4);
}

function drawUnit(ctx, u, battle) {
  const px = u.x * TILE, py = u.y * TILE, cx = px + TILE / 2;
  const dim = u.side === "player" && u.acted && battle.phase === "player";
  ctx.save();
  if (dim) ctx.globalAlpha = 0.45;
  // shield token
  ctx.beginPath();
  ctx.moveTo(cx, py + 6); ctx.lineTo(px + 52, py + 14); ctx.lineTo(px + 50, py + 38);
  ctx.quadraticCurveTo(px + 49, py + 54, cx, py + 58);
  ctx.quadraticCurveTo(px + 13, py + 54, px + 12, py + 38); ctx.lineTo(px + 10, py + 14);
  ctx.closePath();
  ctx.fillStyle = u.side === "player" ? "#17394a" : "#4a1712";
  ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = u.cls.color; ctx.stroke();
  if (u.side === "enemy") { ctx.strokeStyle = "#ff5a4e"; ctx.lineWidth = 2; ctx.stroke(); }
  // silhouette glyph per class
  ctx.fillStyle = u.cls.color;
  ctx.font = "bold 24px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillText(u.cls.badge, cx, py + 36);
  ctx.textAlign = "left";
  if (u.isCommander) { ctx.fillStyle = "#ffe066"; ctx.font = "13px sans-serif"; ctx.fillText("★", px + 6, py + 15); }
  if (u.shielded) { ctx.strokeStyle = "rgba(255,224,102,0.9)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, py + 31, 27, 0, Math.PI * 2); ctx.stroke(); }
  // HP bar
  const w = TILE - 14, ratio = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = "rgba(0,0,0,0.65)"; ctx.fillRect(px + 7, py + TILE - 9, w, 5);
  ctx.fillStyle = ratio > 0.5 ? "#7de388" : ratio > 0.25 ? "#ffd94d" : "#ff5a4e";
  ctx.fillRect(px + 7, py + TILE - 9, w * ratio, 5);
  ctx.restore();
}

function drawBanner(ctx, text) {
  ctx.fillStyle = "rgba(10,12,16,0.78)";
  ctx.fillRect(0, ctx.canvas.height / 2 - 34, ctx.canvas.width, 68);
  ctx.font = "bold 30px Georgia, serif"; ctx.textAlign = "center";
  ctx.fillStyle = "#ffe9b0";
  ctx.fillText(text, ctx.canvas.width / 2, ctx.canvas.height / 2 + 10);
  ctx.textAlign = "left";
}
