/** Server-side only. Forward the two inbox routes and keep browser credentials scoped to the portfolio. */
export async function forwardInbox(request:Request,path:string){
  const origin=request.headers.get('origin');
  if(request.method==='POST' && origin){
    try{
      const sender=new URL(origin);
      if(!['https:','http:'].includes(sender.protocol)||sender.host!==request.headers.get('host')){
        return new Response(null,{status:403});
      }
    }catch{return new Response(null,{status:403})}
  }
  const base=process.env.INBOX_API_URL || (process.env.NODE_ENV==='development'?'http://127.0.0.1:4000':null);
  if(!base)return new Response(null,{status:503});
  try{
    const url=new URL(path,base);
    url.search=new URL(request.url).search;
    const headers=new Headers();
    const forwarded=request.method==='POST'?'content-type':'authorization';
    const value=request.headers.get(forwarded);
    if(value)headers.set(forwarded,value);
    const init:RequestInit & {duplex?:'half'}={
      method:request.method,headers,cache:'no-store',redirect:'error',signal:request.signal
    };
    if(request.method==='POST'){init.body=request.body;init.duplex='half'}
    const result=await fetch(url,init);
    const responseHeaders=new Headers({'cache-control':'private, no-store'});
    for(const key of ['content-type','www-authenticate','retry-after','x-robots-tag','content-security-policy','referrer-policy','x-content-type-options']){
      const value=result.headers.get(key);
      if(value)responseHeaders.set(key,value);
    }
    return new Response(result.body,{status:result.status,headers:responseHeaders});
  }catch{return new Response(null,{status:503,headers:{'cache-control':'no-store'}})}
}
