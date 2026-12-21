import {readdirSync} from 'node:fs';
import {PortfolioContent} from '@/components/portfolio/PortfolioContent';
import {Portfolio} from '@/components/portfolio/portfolio';
import {SplashEntry} from '@/components/portfolio/SplashEntry';

function priority(url:string){
  if(url.includes('/cursors/'))return -1;
  if(url.includes('/cats/'))return 0;
  if(url.includes('/journal'))return 1;
  if(url.endsWith('-4k.webp')||url.endsWith('.png'))return 3;
  return 2;
}

export default function Home() {
  // Refresh the preload list on dev requests and at build time for production.
  const media=readdirSync('public/assets',{recursive:true,encoding:'utf8'})
    .filter(file=>/\.(?:webp|avif|jpe?g|png|svg|gif|mp4|webm|mov)$/i.test(file))
    .filter(file=>!/(?:firefly-(?:working|still)|operator-pass)\.png$/.test(file))
    .map(file=>'/assets/'+file.replaceAll('\\','/'))
    .sort((a,b)=>priority(a)-priority(b));
  return <PortfolioContent><SplashEntry media={media}><Portfolio /></SplashEntry></PortfolioContent>;
}
