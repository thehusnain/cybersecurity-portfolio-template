import {isIP} from 'node:net';
import {inboxBase} from '@/lib/inbox-proxy';
export async function POST(request:Request){
  const url=new URL(request.url),base=inboxBase(),key=process.env.PORTFOLIO_VISIT_KEY;
  let origin:URL;
  try{origin=new URL(request.headers.get('origin')??'')}catch{return new Response(null,{status:403})}
  if(!['http:','https:'].includes(origin.protocol)||origin.host!==request.headers.get('host')||request.headers.get('x-visit-consent')!=='yes')return new Response(null,{status:403});
  const loopback=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  const ip=process.env.VERCEL==='1'?request.headers.get('x-vercel-forwarded-for')?.trim():loopback?'127.0.0.1':null;
  if(!base||!ip||!isIP(ip)||(!key&&!loopback))return new Response(null,{status:503});
  try{
    const r=await fetch(new URL('/api/visit',base),{method:'POST',headers:{'x-visitor-ip':ip,'x-visit-key':key??'','x-visit-consent':'yes'},redirect:'error',signal:AbortSignal.timeout(7000)});
    return new Response(null,{status:r.ok?204:503});
  }catch{return new Response(null,{status:503})}
}
