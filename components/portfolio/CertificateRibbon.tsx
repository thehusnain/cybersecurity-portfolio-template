'use client';
/* eslint-disable @next/next/no-img-element -- The ring displays the original certificate previews. */

import {useLayoutEffect, useRef, useState, type CSSProperties} from 'react';
import {asset, certificates, type Evidence} from './data';
import {createCertificateRing} from './certificate-ring-motion';
import './certificate-ribbon.css';

type Props = {onEvidence:(record:Evidence)=>void};

export function CertificateRibbon(props:Props) {
  const [category,setCategory]=useState('All');
  const records=category==='All'?certificates:certificates.filter(item=>item.category===category);
  return <section id="certifications" className="archive-track" style={{'--intervals':records.length-1} as CSSProperties} aria-labelledby="cert-ring-title">
    <div className="cert-ring archive-stage"><header className="cert-ring-header"><h2 id="cert-ring-title">Certificates.</h2>
      <div className="cert-count"><strong>{records.length}</strong><span>Certificates</span></div>
    </header>
    <CertificateRing key={category} {...props} records={records} category={category} setCategory={setCategory}/>
    </div>
  </section>;
}

function CertificateRing({records,category,setCategory,onEvidence}:Props&{
  records:typeof certificates; category:string; setCategory:(category:string)=>void;
}) {
  const panel=useRef<HTMLDivElement>(null);
  const ring=useRef<ReturnType<typeof createCertificateRing>|null>(null);
  const [center,setCenter]=useState(0);

  useLayoutEffect(()=>{
    const instance=createCertificateRing(panel.current!,setCenter);
    ring.current=instance;
    return()=>{instance.dispose();ring.current=null;};
  },[]);
  return <>
    <div className="cert-ring-panel" ref={panel} data-archive-wall aria-label="Certificate ring">
      <div className="cert-lens"><div className="cert-cylinder">{records.map((record,index)=>
        <button key={record.image} className="cert-ring-card" aria-label={'View '+record.title} onClick={()=>index===center?onEvidence(record):ring.current?.go(index)}>
          <span className="cert-tilt"><span className="cert-face">
            <img src={asset(record.image)} alt="" draggable={false}/>
            <span className="cert-chip">No. {String(index+1).padStart(2,'0')}</span>
            <span className="cert-hover-label"><small>{record.category}</small><b>{record.title}</b><i>↗</i></span>
          </span></span>
        </button>)}</div></div>
    </div>
    <div className="archive-ruler" aria-hidden="true"/><div className="cert-ring-toolbar">
      <button className="cert-current" onClick={()=>onEvidence(records[center])}><span className="archive-folio">{String(center+1).padStart(2,'0')} / {String(records.length).padStart(2,'0')}</span>{records[center].title} ↗<small>{records[center].meta}</small></button>
      <div className="cert-ring-controls"><select aria-label="Certificate collection" value={category} onChange={e=>{ring.current?.go(0);setCategory(e.target.value);}}>
        <option value="All">All certificates</option>{['Awards','Training','CTF certificates','Internships'].map(group=><option key={group}>{group}</option>)}
      </select></div>
      <div className="cert-ring-controls">
        <button aria-label="Previous certificate" disabled={center===0} onClick={()=>ring.current?.go(center-1)}>←</button>
        <select aria-label="Choose a certificate" value={center} onChange={e=>ring.current?.go(Number(e.target.value))}>{records.map((r,i)=><option key={r.image} value={i}>{r.title}</option>)}</select>
        <button aria-label="Next certificate" disabled={center===records.length-1} onClick={()=>ring.current?.go(center+1)}>→</button>
      </div>
    </div>
  </>;
}
