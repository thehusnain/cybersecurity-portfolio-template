import {inboxBase} from '@/lib/inbox-proxy';
import {submitStar} from '@/lib/submit-star';

export const maxDuration=60;
export function POST(request:Request){
  return submitStar(request,'/api/reviews');
}

export async function GET(request:Request){
  const base=inboxBase();
  const page=new URL(request.url).searchParams.get('page')??'0';
  if(!/^\d{1,6}$/.test(page))return new Response(null,{status:400});
  if(base)try{
    const response=await fetch(new URL('/api/reviews?page='+page,base),{
      cache:'no-store',redirect:'error',signal:AbortSignal.any([request.signal,AbortSignal.timeout(50_000)])
    });
    if(response.ok)return Response.json(await response.json(),{headers:{'Cache-Control':'no-store'}});
  }catch{/* The review list can be retried without submitting again. */}
  return new Response(null,{status:503});
}
