import {defineConfig,devices} from "@playwright/test";
const target=new URL(process.env.E2E_BASE_URL ?? "http://127.0.0.1:3411");
const db=new URL(process.env.DATABASE_URL ?? "postgres://localhost/none");
if(!["localhost","127.0.0.1"].includes(target.hostname)||!["localhost","127.0.0.1"].includes(db.hostname)||!/^\/fase1_qa\w*_e2e$/.test(db.pathname)) throw Error("Utiliza la instancia y la base dedicadas al QA.");
export default defineConfig({
  testDir:"e2e/qa",workers:1,timeout:600000,outputDir:".data/qa-results",
  use:{baseURL:target.origin,trace:"retain-on-failure",screenshot:"only-on-failure",video:"retain-on-failure"},
  projects:[
    {name:"escritorio",use:{browserName:"chromium",viewport:{width:1440,height:900},launchOptions:{executablePath:process.env.CHROME_PATH}}},
    {name:"movil",use:{baseURL:process.env.QA_MOBILE_URL ?? "https://127.0.0.1:3412",ignoreHTTPSErrors:true,...devices["iPhone 13"],viewport:{width:390,height:844},browserName:"webkit"}}
  ]
});
