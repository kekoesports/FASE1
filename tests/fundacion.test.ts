import { it, expect } from "vitest";
import {foundationDate} from "@/lib/foundation-date";
it("la fecha de fundación admite días reales hasta hoy, incluidos los bisiestos",()=>{
  expect(foundationDate.safeParse("2020-02-29").success).toBe(true);
  for(const value of ["","2023-02-29","2020","2999-01-01"]) expect(foundationDate.safeParse(value).success).toBe(false);
});
