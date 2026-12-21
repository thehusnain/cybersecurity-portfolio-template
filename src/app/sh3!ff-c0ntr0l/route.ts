import {forwardInbox} from '@/lib/inbox-proxy';

export function GET(request:Request){
  return forwardInbox(request,'/sh3!ff-c0ntr0l');
}

export const POST=GET;
