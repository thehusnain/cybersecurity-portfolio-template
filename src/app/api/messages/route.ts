import {after} from 'next/server';
import {forwardInbox} from '@/lib/inbox-proxy';
import {deliverSavedMessage,gmailConfigured} from '@/lib/inbox-mail';

export const runtime='nodejs';
export const maxDuration=90;

export function POST(request:Request){
  if(!gmailConfigured())return forwardInbox(request,'/api/messages');
  return forwardInbox(request,'/api/messages',(base,id,receipt)=>{
    after(()=>deliverSavedMessage(base,id,receipt));
  });
}
