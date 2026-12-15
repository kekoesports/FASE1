import type {NextConfig} from "next";
const config:NextConfig={
  experimental:{serverActions:{bodySizeLimit:"4mb"}},
  serverExternalPackages:["postgres","pg-boss","@electric-sql/pglite"],
  poweredByHeader:false,
  outputFileTracingExcludes: { "/*": ["./.data/**/*", "./.env*"] },
  async headers(){return [{source:"/:path*",headers:[
    {key:"X-Content-Type-Options",value:"nosniff"},
    {key:"Referrer-Policy",value:"strict-origin-when-cross-origin"},
    {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"},
    {key:"Content-Security-Policy",value:"frame-ancestors 'self'; base-uri 'self'; object-src 'none'"}
  ]},{source:"/creadores/invitacion/:path*",headers:[{key:"Referrer-Policy",value:"no-referrer"}]},
     {source:"/alta",headers:[{key:"Referrer-Policy",value:"no-referrer"}]}];}
};
export default config;
