/** A flipbook whose pictures are painted one by one, each the first time somebody looks at it. A blast of twelve pictures
 *  painted at once is one long frame in the middle of a fight; shown one after the other, each is a small piece of a frame. */
export function lazily<T>(n: number, paint: (f: number) => T): T[] {
  const out: T[] = [];
  for (let f = 0; f < n; f++) Object.defineProperty(out, f, { configurable: true, enumerable: true, get: () => { const value = paint(f); Object.defineProperty(out, f, { value, writable: true, configurable: true, enumerable: true }); return value; } });
  return out;
}
