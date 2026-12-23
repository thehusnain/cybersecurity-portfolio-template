import {createHash,timingSafeEqual} from 'node:crypto';
import {gmailAlert,notificationId} from '@/lib/inbox-mail';

// Only the inbox worker can trigger this fixed, owner-to-owner alert.
// No message text, addresses or links are accepted from the caller.
export const runtime='nodejs';
export const maxDuration=30;
const digest=(value:string)=>createHash('sha256').update(value).digest();

export async function POST(request:Request){
  const secret=process.env.INBOX_ALERT_SECRET?.trim()||process.env.INBOX_ALERT_KEY?.trim();
  const authorization=request.headers.get('authorization')??'';
  if(!secret||secret.length<32||!timingSafeEqual(digest(authorization),digest('Bearer '+secret))){
    console.warn('Inbox retry denied.',!secret||secret.length<32?'Missing or short relay key':authorization?'Relay key mismatch':'Authorization header missing');
    return new Response(null,{status:403});
  }
  const id=request.headers.get('x-notification-id');
  const check=request.headers.get('x-alert-check');
  const verifyOnly=check==='verify'&&id===null;
  if(!verifyOnly&&(check!==null||!id||!notificationId.test(id))){
    return new Response(null,{status:400});
  }
  return gmailAlert(id);
}
