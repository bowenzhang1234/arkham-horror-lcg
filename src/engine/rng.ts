/** Mulberry32, stored as a uint32 on the game so saves resume the same sequence. */
export function nextRng(state: number): { state: number; value: number } {
  let s = (state + 0x6d2b79f5) >>> 0;
  s = Math.imul(s ^ (s >>> 15), s | 1);
  s ^= s + Math.imul(s ^ (s >>> 7), s | 61);
  const value = ((s ^ (s >>> 14)) >>> 0) / 4294967296;
  return { state: s >>> 0, value };
}

export function shuffle<T>(items: T[], rng: number): { items: T[]; rng: number } {
  const arr = [...items];
  let state = rng;
  for (let i = arr.length - 1; i > 0; i--) {
    const roll = nextRng(state);
    state = roll.state;
    const j = Math.floor(roll.value * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j]!;
    arr[j] = tmp!;
  }
  return { items: arr, rng: state };
}

export function pickIndex(length: number, rng: number): { index: number; rng: number } {
  if (length <= 0) return { index: 0, rng };
  const roll = nextRng(rng);
  return { index: Math.floor(roll.value * length), rng: roll.state };
}
