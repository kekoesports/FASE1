export const championsSizes = [16, 40] as const;
export function championsLayout(size: number) {
  if (size !== 16 && size !== 40) throw new Error("Elige 16 o 40 clubes.");
  const direct = size === 40 ? 8 : 4;
  const stages = size === 40
    ? ["playin", "last16", "quarter", "semi", "final"]
    : ["playin", "quarter", "semi", "final"];
  return {direct, qualified: direct * 3, pot: size / 4, leagueMatches: size * 2,
    stages, weeks: 4 + stages.length, matches: size * 2 + direct * 3 - 1};
}
