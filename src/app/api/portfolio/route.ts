import {inboxBase} from '@/lib/inbox-proxy';

// The desktop already has bundled projects. Let the background refresh survive a cold start.
export const maxDuration=90;
export async function GET(request:Request){
  const base=inboxBase();
  if(base)try{
    const signal=AbortSignal.any([request.signal,AbortSignal.timeout(75_000)]);
    const r=await fetch(new URL('/api/portfolio',base),{cache:'no-store',signal});
    if(r.ok)return Response.json(await r.json(),{headers:{'Cache-Control':'no-store'}});
    console.warn('Portfolio refresh returned HTTP',r.status);
  }catch(error){
    if(!request.signal.aborted)console.warn(error instanceof Error&&error.name==='TimeoutError'
      ? 'Portfolio refresh timed out.' : 'Portfolio refresh failed to load valid data.');
  }
  return Response.json({entries:[],logging:false},{status:503,headers:{'Cache-Control':'no-store'}});
}
