import {settle} from "./settle.ts";
export async function receipt(run:()=>Promise<number>){const result=await settle(run);if(!result.ok)throw result.error;return result.value;}
