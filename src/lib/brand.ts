export type BrandKey = "rivales" | "interclubes";
export const BRANDS = {
  rivales: { key: "rivales", name: "RIVALES", tagline: "Liga de clubes amateur" },
  interclubes: { key: "interclubes", name: "INTERCLUBES", tagline: "Liga de clubes amateur" },
} as const;
export function brand() {
  const k = (process.env.BRAND ?? "rivales") as BrandKey;
  return BRANDS[k] ?? BRANDS.rivales;
}
