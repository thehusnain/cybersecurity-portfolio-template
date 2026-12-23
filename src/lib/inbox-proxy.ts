/** Server-side only. Forward the two inbox routes and keep browser credentials scoped to the portfolio. */
export const inboxBase=()=>{
  const configured=process.env.INBOX_API_URL || (process.env.NODE_ENV==='development'?'http://127.0.0.1:4000':null);
  if(!configured)return null;
  let url:URL;
  try{url=new URL(configured)}catch{throw new Error('INBOX_API_URL must be an absolute URL.')}
  const loopback=['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if(url.protocol!=='https:'&&!(process.env.NODE_ENV!=='production'&&url.protocol==='http:'&&loopback)){
    throw new Error('INBOX_API_URL must use HTTPS; HTTP is allowed only for loopback outside production.');
  }
  if(url.username||url.password)throw new Error('INBOX_API_URL must not contain credentials.');
  return url.toString();
};
function unavailable(path:string){
  const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Retry-After':'15'};
  if(path!=='/sh3!ff-c0ntr0l')return Response.json({error:'The inbox service is temporarily unavailable.'},{status:503,headers});
  return new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Control desk offline</title><main style="margin:12vh auto;padding:2rem;max-width:32rem;background:#f8f4e6;color:#244232;font:18px/1.5 system-ui"><h1>Control desk offline</h1><p>The portfolio could not reach the inbox service. Give it a moment and try again.</p><a href="/sh3!ff-c0ntr0l">Retry connection</a></main></html>',{status:503,headers:{...headers,'Content-Type':'text/html; charset=utf-8'}});
}
export async function forwardInbox(request:Request,path:string,onSaved?:(base:string,id:string,receipt:string)=>void){
  const origin=request.headers.get('origin');
  if(request.method==='POST' && origin){
    try{
      const sender=new URL(origin);
      if(!['https:','http:'].includes(sender.protocol)||sender.host!==request.headers.get('host')){
        return new Response(null,{status:403});
      }
    }catch{return new Response(null,{status:403})}
  }
  const base=inboxBase();
  if(!base)return unavailable(path);
  try{
    const url=new URL(path,base);
    url.search=new URL(request.url).search;
    const headers=new Headers();
    const admin=path==='/sh3!ff-c0ntr0l';
    if(onSaved&&path==='/api/messages')headers.set('x-inbox-delivery','gmail');
    if(admin){
      const session=request.headers.get('cookie')?.split(';').map(v=>v.trim()).find(v=>v.startsWith('portfolio_inbox_session='));
      if(session)headers.set('cookie',session);
    }
    const forwarded=request.method==='POST'?'content-type':'authorization';
    const value=request.headers.get(forwarded);
    if(value)headers.set(forwarded,value);
    const init:RequestInit & {duplex?:'half'}={
      method:request.method,headers,cache:'no-store',redirect:admin?'manual':'error',signal:request.signal
    };
    if(request.method==='POST'){init.body=request.body;init.duplex='half'}
    const result=await fetch(url,init);
    if(onSaved&&path==='/api/messages'&&result.status===201){
      // Only the inbox's response can grant a delivery lease. Never forward it to the visitor.
      const id=result.headers.get('x-notification-id');
      const receipt=result.headers.get('x-inbox-receipt');
      if(id&&receipt)onSaved(base,id,receipt);
    }
    const responseHeaders=new Headers({'cache-control':'private, no-store'});
    for(const key of ['content-type','www-authenticate','retry-after','x-robots-tag','content-security-policy','referrer-policy','x-content-type-options']){
      const value=result.headers.get(key);
      if(value)responseHeaders.set(key,value);
    }
    if(admin){
      const next=result.headers.get('location');
      if(result.status===303&&next&&(next===path||next.startsWith(path+'?section=')))responseHeaders.set('location',next);
      const cookie=result.headers.get('set-cookie');
      if(cookie?.startsWith('portfolio_inbox_session='))responseHeaders.set('set-cookie',cookie);
    }
    return new Response(result.body,{status:result.status,headers:responseHeaders});
  }catch{return unavailable(path)}
}
