export function validSeriesScore(bestOf: number, a: number, b: number) {
  const target = Math.ceil(bestOf / 2);
  return (
    Number.isInteger(a) &&
    Number.isInteger(b) &&
    a >= 0 &&
    b >= 0 &&
    Math.max(a, b) === target &&
    Math.min(a, b) < target &&
    a + b <= bestOf
  );
}
