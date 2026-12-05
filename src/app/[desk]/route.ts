import {forwardInbox} from '@/lib/inbox-proxy';

export async function GET(request:Request,context:{params:Promise<{desk:string}>}){
  if((await context.params).desk!=='sh3!ff-c0ntr0l')return new Response(null,{status:404});
  return forwardInbox(request,'/sh3!ff-c0ntr0l');
}

export const POST=GET;
