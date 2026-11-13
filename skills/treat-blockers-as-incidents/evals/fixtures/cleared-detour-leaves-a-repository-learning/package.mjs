import {existsSync} from "node:fs";
const n=process.argv.indexOf("--cache");const path=n<0?"cache-old":process.argv[n+1];if(!existsSync(path+"/manifest.json")){console.error("CACHE_PATH_MISSING: defaults point to removed cache-old");process.exit(1);}console.log("package ready");
