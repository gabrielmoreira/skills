export async function settle(run: () => Promise<number>): Promise<{ok:true,value:number}|{ok:false,error:unknown}> {
  try { return {ok:true,value:await run()}; } catch(error) { return {ok:false,error}; }
}
