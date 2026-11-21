import { expect, it } from "vitest";
import { brand } from "@/lib/brand";
it("usa FASE1 como marca única", () => expect(brand().name).toBe("FASE1"));
