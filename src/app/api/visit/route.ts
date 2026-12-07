import {inboxBase} from '@/lib/inbox-proxy';
export async function POST(request:Request){
  const url=new URL(request.url),base=inboxBase(),key=process.env.PORTFOLIO_VISIT_KEY;
  let origin:URL;
  try{origin=new URL(request.headers.get('origin')??'')}catch{return new Response(null,{status:403})}
  if(!['http:','https:'].includes(origin.protocol)||origin.host!==request.headers.get('host'))return new Response(null,{status:403});
  const loopback=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if(!base||(!key&&!loopback))return new Response(null,{status:503});
  try{
    const r=await fetch(new URL('/api/visit',base),{method:'POST',headers:{'x-visit-key':key??''},redirect:'error',signal:AbortSignal.timeout(7000)});
    return new Response(null,{status:r.ok?204:503});
  }catch{return new Response(null,{status:503})}
}
