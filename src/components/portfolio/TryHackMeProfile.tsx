import Image from 'next/image';
import {InkIcon} from './Drawings';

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
  return <article className="tryhackme-app">
    <div className="tryhackme-profile">
      <header className="tryhackme-identity">
        <InkIcon name="tryhackme" className="desktop-glyph"/>
        <div><h2>Husnain Fiaz</h2><p>Hands-on cybersecurity labs on TryHackMe</p></div>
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
          <p className="tryhackme-path"><Image src="/assets/desktop/icons/tryhackme-pre-security.svg" width={36} height={21}
            alt="" unoptimized/> Pre Security</p>
        </section>
        <section aria-labelledby="tryhackme-tools">
          <h3 id="tryhackme-tools">Tools used in labs</h3>
          <ul className="tryhackme-tools">{tools.map(({name,icon})=><li key={icon}>
            <Image src={`/assets/desktop/toolkit/${icon}.png`} width={20} height={20} alt="" unoptimized/>{name}
          </li>)}</ul>
        </section>
      </div>
    </div>
  </article>;
}
