// rng.js — a tiny seeded random source so screenshot scenes and replays
// are deterministic, while normal play seeds itself from the clock.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return {
    next() {
      state ^= state << 13; state >>>= 0;
      state ^= state >> 17;
      state ^= state << 5; state >>>= 0;
      return state / 4294967296;
    },
    int(n) { return Math.floor(this.next() * n); },
    chance(p) { return this.next() < p; },
    pick(list) { return list[this.int(list.length)]; },
  };
}

export function clockSeed() {
  return (Date.now() % 2147483646) + 1;
}
