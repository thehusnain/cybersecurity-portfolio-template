import {inboxBase} from '@/lib/inbox-proxy';

export const maxDuration=60;

export async function POST(request:Request){
  const origin=request.headers.get('origin');
  const host=request.headers.get('host');
  if(!host||(origin!=='https://'+host&&origin!=='http://'+host))return new Response(null,{status:403});
  const id=request.headers.get('x-portfolio-star')??'';
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(id)){
    return new Response(null,{status:400});
  }
  const base=inboxBase(),key=process.env.PORTFOLIO_VISIT_KEY;
  if(!base||(!key&&process.env.NODE_ENV==='production'))return new Response(null,{status:503});
  try{
    const response=await fetch(new URL('/api/stars',base),{
      method:'POST',headers:{'x-visit-key':key??'','x-portfolio-star':id},
      redirect:'error',signal:AbortSignal.any([request.signal,AbortSignal.timeout(50_000)]),
    });
    if([400,429].includes(response.status))return new Response(null,{status:response.status});
    if(response.ok){
      const {stars}=await response.json() as {stars?:unknown};
      if(typeof stars==='number'&&Number.isSafeInteger(stars)&&stars>0)return Response.json({stars},{headers:{'Cache-Control':'no-store'}});
    }
  }catch{/* A retry with the same id is safe, even after a timeout. */}
  return new Response(null,{status:503});
}
