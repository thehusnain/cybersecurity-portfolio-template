import {readdirSync} from 'node:fs';
import {PortfolioContent} from '@/components/portfolio/PortfolioContent';
import {Portfolio} from '@/components/portfolio/portfolio';
import {SplashEntry} from '@/components/portfolio/SplashEntry';

// Build the list when Next prerenders the home page. Load the big originals last.
const media=readdirSync('public/assets',{recursive:true,encoding:'utf8'})
  .filter(file=>/\.(?:webp|avif|jpe?g|png|svg|gif|mp4|webm|mov)$/i.test(file))
  .map(file=>'/assets/'+file.replaceAll('\\','/'));

function priority(url:string){
  if(url.includes('/cats/'))return 0;
  if(url.includes('/journal'))return 1;
  if(url.endsWith('-4k.webp')||url.endsWith('.png'))return 3;
  return 2;
}
media.sort((a,b)=>priority(a)-priority(b));

export default function Home() {
  return <PortfolioContent><SplashEntry media={media}><Portfolio /></SplashEntry></PortfolioContent>;
}
