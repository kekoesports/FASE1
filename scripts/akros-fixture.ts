import {ensureAkrosFixture} from "../src/lib/akros-fixture";
import {getDb} from "../src/db";
ensureAkrosFixture(process.argv.includes("--regreso")).then(id=>console.log("Sala",id)).catch(error=>{console.error(error);process.exitCode=1}).finally(()=>getDb().$client.end());
