/** Seeded RNG (mulberry32). Same seed → same sequence. Runtime uses crypto entropy. */

export function hashString(text) {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** High-entropy seed for live play. Tests keep injecting numeric or string seeds. */
export function runtimeSeed() {
  const cryptoObj = globalThis.crypto;
  if (cryptoObj && typeof cryptoObj.getRandomValues === "function") {
    const buf = new Uint32Array(4);
    cryptoObj.getRandomValues(buf);
    return `${buf[0]}-${buf[1]}-${buf[2]}-${buf[3]}`;
  }
  return `${Date.now()}-${Math.random()}-${Math.random()}-${Math.random()}`;
}

export function makeRuntimeRng() {
  return makeRng(runtimeSeed());
}

export function makeRng(seed) {
  const resolved = seed == null || seed === "" ? runtimeSeed() : seed;
  let a = (typeof resolved === "number" ? resolved : hashString(resolved)) >>> 0;
  if (a === 0) a = 0x6d2b79f5;

  function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    /** Inclusive integer. */
    int(min, max) {
      const lo = Math.ceil(min);
      const hi = Math.floor(max);
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    pick(list) {
      if (!list.length) throw new Error("empty pick");
      return list[Math.floor(next() * list.length)];
    },
    chance(p) {
      return next() < p;
    },
    shuffle(list) {
      const arr = list.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
  };
}
