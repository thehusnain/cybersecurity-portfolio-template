import {after} from 'next/server';
import {forwardInbox,inboxBase} from '@/lib/inbox-proxy';
import {deliverSavedMessage,gmailConfigured} from '@/lib/inbox-mail';

export const runtime='nodejs';
export const maxDuration=90;

// Compile this route in development and wake an idle inbox while the visitor types.
export async function HEAD(){
  const base=inboxBase();
  if(!base)return new Response(null,{status:503});
  try{
    const result=await fetch(new URL('/healthz',base),{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(60000)});
    await result.body?.cancel();
    if(result.ok)return new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
  }catch{/* A failed warmup must never prevent an actual submission. */}
  return new Response(null,{status:503});
}

export function POST(request:Request){
  if(!gmailConfigured())return forwardInbox(request,'/api/messages');
  return forwardInbox(request,'/api/messages',(base,id,receipt)=>{
    after(()=>deliverSavedMessage(base,id,receipt));
  });
}
