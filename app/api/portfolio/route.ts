import {inboxBase} from '@/lib/inbox-proxy';
export async function GET(){
  const base=inboxBase();
  if(base)try{
    const r=await fetch(new URL('/api/portfolio',base),{cache:'no-store',signal:AbortSignal.timeout(7000)});
    if(r.ok)return Response.json(await r.json(),{headers:{'Cache-Control':'no-store'}});
  }catch{}
  return Response.json({entries:[],logging:false},{status:503,headers:{'Cache-Control':'no-store'}});
}
