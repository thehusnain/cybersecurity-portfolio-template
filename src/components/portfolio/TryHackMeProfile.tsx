import Image from 'next/image';
import {useEffect,useRef,useState} from 'react';
import {DesktopGlyph} from './DesktopGlyph';

const profileUrl='https://tryhackme.com/p/thehusnain';
const highlights=[
  {label:'Ranking',value:'Top 1%'},
  {label:'Highest league',value:'Platinum'},
  {label:'Highest streak',value:'45'},
  {label:'Capability score',value:'77'},
];
const tools=[
  {name:'Linux',icon:'linux'},
  {name:'Burp Suite',icon:'burp-suite'},
  {name:'Wireshark',icon:'wireshark'},
];

export function TryHackMeProfile(){
  const badge=useRef<HTMLIFrameElement>(null);
  const [badgeHeight,setBadgeHeight]=useState<number>();

  useEffect(()=>{
    function resizeBadge(event:MessageEvent){
      if(event.source!==badge.current?.contentWindow||event.data?.type!=='portfolio:tryhackme-badge-size')return;
      const height=event.data.height;
      if(Number.isInteger(height)&&height>=72&&height<=1000)setBadgeHeight(height);
    }
    window.addEventListener('message',resizeBadge);
    return ()=>window.removeEventListener('message',resizeBadge);
  },[]);

  return <article className="tryhackme-app">
    <iframe ref={badge} src="/assets/desktop/tryhackme-thehusnain-profile.html?v=3"
      title="Live TryHackMe badge for thehusnain" sandbox="allow-scripts"
      style={badgeHeight===undefined?undefined:{height:badgeHeight}}
      onLoad={event=>event.currentTarget.contentWindow?.postMessage('portfolio:measure-tryhackme-badge','*')}
      onPointerEnter={()=>document.documentElement.classList.add('fly-over-iframe')}
      onPointerLeave={()=>document.documentElement.classList.remove('fly-over-iframe')}/>
    <div className="tryhackme-profile">
      <header className="tryhackme-identity">
        <DesktopGlyph name="tryhackme"/>
        <div><h2>thehusnain</h2><p>Hands-on cybersecurity labs on TryHackMe</p></div>
      </header>
      <section aria-labelledby="tryhackme-highlights">
        <h3 id="tryhackme-highlights">Profile highlights <small>December 2026</small></h3>
        <dl className="tryhackme-highlights">
          {highlights.map(({label,value})=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </section>
      <div className="tryhackme-details">
        <section aria-labelledby="tryhackme-path">
          <h3 id="tryhackme-path">Completed path</h3>
          <p className="tryhackme-path"><Image src="/assets/desktop/icons/tryhackme-pre-security.svg" width={36} height={36}
            alt="" unoptimized/> Pre Security</p>
        </section>
        <section aria-labelledby="tryhackme-tools">
          <h3 id="tryhackme-tools">Tools used in labs</h3>
          <ul className="tryhackme-tools">{tools.map(({name,icon})=><li key={icon}>
            <Image src={`/assets/desktop/toolkit/${icon}.png`} width={20} height={20} alt="" unoptimized/>{name}
          </li>)}</ul>
        </section>
      </div>
      <a className="tryhackme-link" href={profileUrl} target="_blank" rel="noreferrer">View full TryHackMe profile <span aria-hidden="true">↗</span></a>
    </div>
  </article>;
}
