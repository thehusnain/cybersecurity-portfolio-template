import {createHmac} from 'node:crypto';
import {BlockList,isIP} from 'node:net';
import {inboxBase} from '@/lib/inbox-proxy';

// Cloudflare fronts the custom domain. Trust its header only from its own edges.
// https://www.cloudflare.com/ips-v4 and https://www.cloudflare.com/ips-v6
const edges=new BlockList();
for(const cidr of [
  '173.245.48.0/20','103.21.244.0/22','103.22.200.0/22','103.31.4.0/22','141.101.64.0/18',
  '108.162.192.0/18','190.93.240.0/20','188.114.96.0/20','197.234.240.0/22','198.41.128.0/17',
  '162.158.0.0/15','104.16.0.0/13','104.24.0.0/14','172.64.0.0/13','131.0.72.0/22',
  '2400:cb00::/32','2606:4700::/32','2803:f800::/32','2405:b500::/32','2405:8100::/32',
  '2a06:98c0::/29','2c0f:f248::/32'
]){
  const [network,prefix]=cidr.split('/');
  edges.addSubnet(network,Number(prefix),network.includes(':')?'ipv6':'ipv4');
}
function sourceAddress(headers:Headers,local:boolean){
  if(process.env.VERCEL!=='1')return local?'127.0.0.1':undefined;
  const peer=headers.get('x-vercel-forwarded-for')?.trim();
  if(!peer||!isIP(peer))return;
  if(!edges.check(peer,peer.includes(':')?'ipv6':'ipv4'))return peer;
  return headers.get('cf-connecting-ip')?.trim();
}

export async function POST(request:Request){
  const url=new URL(request.url),base=inboxBase(),key=process.env.PORTFOLIO_VISIT_KEY;
  let origin:URL;
  try{origin=new URL(request.headers.get('origin')??'')}catch{return new Response(null,{status:403})}
  if(!['http:','https:'].includes(origin.protocol)||origin.host!==request.headers.get('host'))return new Response(null,{status:403});
  const local=process.env.NODE_ENV!=='production'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname);
  if(!base||(!key&&!local))return new Response(null,{status:503});

  // Only use the deployment provider's address. Never forward the request headers.
  const address=sourceAddress(request.headers,local);
  const browser=request.headers.get('x-browser-day');
  const headers=new Headers({'x-visit-key':key??''});
  const day=new Date().toISOString().slice(0,10);
  const token=(kind:string,value:string)=>createHmac('sha256',key??'local').update([day,kind,value].join('|')).digest('hex');
  if(address&&isIP(address))headers.set('x-visit-network',token('network',address));
  if(browser&&/^[a-f0-9]{64}$/.test(browser))headers.set('x-visit-browser',token('browser',browser));
  try{
    const r=await fetch(new URL('/api/visit',base),{method:'POST',headers,redirect:'error',signal:AbortSignal.timeout(7000)});
    return new Response(null,{status:r.ok?204:503});
  }catch{return new Response(null,{status:503})}
}
