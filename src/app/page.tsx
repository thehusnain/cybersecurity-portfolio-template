import {readdirSync} from 'node:fs';
import cherry from '../../public/assets/desktop/mochi/robin-cherry-linked.webp';
import {asset,certificates,ctfs,internships} from '@/components/portfolio/data';
import {PortfolioContent} from '@/components/portfolio/PortfolioContent';
import {Portfolio} from '@/components/portfolio/portfolio';
import {SplashEntry} from '@/components/portfolio/SplashEntry';

// Use the actual preview URLs (including version queries). Originals stay on demand.
const desktop=readdirSync('public/assets/desktop',{recursive:true,encoding:'utf8'})
  .map(file=>file.replaceAll('\\','/'))
  .filter(file=>/\.(webp|avif|jpe?g|png|svg|gif|mp4|webm|mov)$/i.test(file))
  .filter(file=>!file.startsWith('loading-cat')&&!file.startsWith('wallpapers/'))
  .map(file=>file==='mochi/robin-cherry-linked.webp'?cherry.src:asset('desktop/'+file));
const media=Array.from(new Set([
  ...desktop,
  asset('achievements/new-ignite.png'),
  ...certificates.map(item=>asset(item.image)),
  ...internships.map(item=>asset(item.image)),
  ...ctfs.flatMap(item=>[
    item.image,...(item.gallery??[]),...(item.certificate?[item.certificate.image]:[])
  ].map(asset)),
]));

export default function Home(){
  return <PortfolioContent>
    <link rel="preload" as="image" href={cherry.src} fetchPriority="high"/>
    <link rel="preload" as="image" href={asset('desktop/mochi/robin.webp')}/>
    <SplashEntry media={media}><Portfolio /></SplashEntry>
  </PortfolioContent>;
}
