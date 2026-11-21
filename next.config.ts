import type { NextConfig } from "next";
const config: NextConfig = { serverExternalPackages: ["postgres", "pg-boss", "@electric-sql/pglite"] };
export default config;
