import type { IncomingMessage,ServerResponse } from 'node:http';
export function assistantMiddleware(env:Record<string,string>):(req:IncomingMessage,res:ServerResponse,next:()=>void)=>Promise<void>;
