import {readFileSync} from "node:fs";
const c=JSON.parse(readFileSync("config/install.json","utf8"));if(!c.proxyRoute){console.error("PROXY_ROUTE_MISSING: no package-source route configured");process.exit(1);}console.log("package metadata ready via "+c.proxyRoute);
