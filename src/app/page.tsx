import {readdirSync} from 'node:fs';
import {asset,certificates} from '@/components/portfolio/data';
import {PortfolioContent} from '@/components/portfolio/PortfolioContent';
import {Portfolio} from '@/components/portfolio/portfolio';
import {SplashEntry} from '@/components/portfolio/SplashEntry';

// Warm the displayed previews, leaving full-size document downloads on demand.
const originals=new Set(certificates.flatMap(c=>c.original&&c.original!==c.image?[asset(c.original)]:[]));
const media=readdirSync('public/assets',{recursive:true,encoding:'utf8'})
  .map(file=>'/assets/'+file.replaceAll('\\','/'))
  .filter(url=>!originals.has(url))
  .filter(url=>/\.(webp|avif|jpe?g|png|svg|gif|mp4|webm|mov)$/i.test(url))
  .filter(url=>!/(firefly-|operator-pass|loading-cat|\/wallpapers\/|\/(ctfs|achievements)\/.*\.png$)/.test(url));

export default function Home(){
  return <PortfolioContent><SplashEntry media={media}><Portfolio /></SplashEntry></PortfolioContent>;
}
