import {createDb} from "../../src/db";
import {deliverReset} from "../../src/lib/recovery";
const origin=new URL(process.env.RESET_ORIGIN!),url=new URL(process.env.DATABASE_URL!);
if(origin.hostname!=="127.0.0.1"||url.hostname!=="127.0.0.1"||!/^\/fase1_qa\w*_e2e$/.test(url.pathname))throw Error("Solo buzón local de QA");
const db=createDb(url.href);
deliverReset(db,process.argv[2]).finally(()=>db.$client.end());
