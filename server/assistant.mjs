import { configuration,callModel } from './model.mjs';
export { configuration,requestFor,callModel } from './model.mjs';
import {getBrand} from './site.mjs';
export function assistantMiddleware(env){return async(req,res,next)=>{
  if(!req.url?.startsWith('/api/'))return next();
  const send=(code,value)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(JSON.stringify(value));};
  if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)return send(403,{error:'same_origin_required'});
  if(req.method==='GET'&&req.url==='/api/status')return send(200,configuration(env));
  if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return send(400,{error:'json_post_required'});
  try{
    const chunks=[];let size=0;for await(const chunk of req){size+=chunk.length;if(size>100000)throw Error('request_too_large');chunks.push(chunk);}
    const input=JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if(req.url==='/api/brand')return send(200,await getBrand(input.url));
    if(req.url==='/api/draft')return send(200,await callModel('draft',input,env));
    if(req.url==='/api/refine')return send(200,await callModel('refine',input,env));
    return send(404,{error:'not_found'});
  }catch(error){const known=/^(model_|invalid_|brand_and_|https_public_|public_website_|website_|request_)/.test(error.message);return send(400,{error:known?error.message:'assistant_request_failed'});}
};}
