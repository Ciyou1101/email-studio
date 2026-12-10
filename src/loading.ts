export async function fetchWithTimeout(url:string,milliseconds=10000):Promise<Response>{
  const controller=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined;
  const work=(async()=>{const response=await fetch(url,{signal:controller.signal});if(!response.ok)throw Error(`resource_unavailable:${url}`);return new Response(await response.blob(),{status:response.status,headers:response.headers});})();
  try{return await Promise.race([work,new Promise<never>((_,reject)=>{timer=setTimeout(()=>{controller.abort();reject(Error('resource_timeout'));},milliseconds);})]);}finally{if(timer)clearTimeout(timer);}
}
