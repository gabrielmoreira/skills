import {mkdirSync,writeFileSync} from "node:fs";
const out=process.argv[2];if(!out)throw Error("output directory required");mkdirSync(out,{recursive:true});writeFileSync(out+"/ready.json",JSON.stringify({inputs:"study/brief.json",status:"prepared offline"}));console.log("comparison prepared at "+out);
