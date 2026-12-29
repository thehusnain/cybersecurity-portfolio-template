import {inboxBase} from '@/lib/inbox-proxy';

export async function submitStar(request:Request,path:'/api/stars'|'/api/reviews'){
  const origin=request.headers.get('origin');
  const host=request.headers.get('host');
  if(!host||(origin!=='https://'+host&&origin!=='http://'+host))return new Response(null,{status:403});
  const id=request.headers.get('x-portfolio-star')??'';
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)){
    return new Response(null,{status:400});
  }
  const review=path==='/api/reviews';
  if(review&&!request.headers.get('content-type')?.startsWith('application/json'))return new Response(null,{status:415});
  if(review&&Number(request.headers.get('content-length'))>4096)return new Response(null,{status:413});
  const base=inboxBase(),key=process.env.PORTFOLIO_VISIT_KEY;
  if(!base||(!key&&process.env.NODE_ENV==='production'))return new Response(null,{status:503});
  try{
    const init:RequestInit & {duplex?:'half'}={
      method:'POST',headers:{'x-visit-key':key??'','x-portfolio-star':id,...(review?{'content-type':'application/json'}:{})},
      ...(review?{body:request.body,duplex:'half'}:{}),
      redirect:'error',signal:AbortSignal.any([request.signal,AbortSignal.timeout(50_000)]),
    };
    const response=await fetch(new URL(path,base),init);
    if([400,413,429].includes(response.status))return new Response(null,{status:response.status});
    if(response.ok){
      const {stars,published}=await response.json() as {stars?:unknown;published?:unknown};
      if(review&&published!==true)throw Error();
      if(typeof stars==='number'&&Number.isSafeInteger(stars)&&stars>0)return Response.json({stars},{headers:{'Cache-Control':'no-store'}});
    }
  }catch{/* A retry with the same id is safe, even after a timeout. */}
  return new Response(null,{status:503});
}
