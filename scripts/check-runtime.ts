import "dotenv/config";
import { runtimeDatabase } from "../src/lib/runtime-db";

runtimeDatabase(process.env);
