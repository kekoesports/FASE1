import type { NextConfig } from "next";
const config: NextConfig = { experimental:{serverActions:{bodySizeLimit:"4mb"}},serverExternalPackages: ["postgres", "pg-boss", "@electric-sql/pglite"] };
export default config;
