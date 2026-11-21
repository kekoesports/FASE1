import { describe, it, expect, afterEach } from "vitest";
import { brand } from "@/lib/brand";

describe("Marca configurable", () => {
  const prev = process.env.BRAND;
  afterEach(() => { process.env.BRAND = prev; });
  it("BRAND=rivales e interclubes cambian el nombre sin tocar componentes", () => {
    process.env.BRAND = "rivales"; expect(brand().name).toBe("RIVALES");
    process.env.BRAND = "interclubes"; expect(brand().name).toBe("INTERCLUBES");
    process.env.BRAND = "otra"; expect(brand().name).toBe("RIVALES");
  });
});
