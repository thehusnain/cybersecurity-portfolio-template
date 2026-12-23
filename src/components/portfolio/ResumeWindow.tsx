'use client';

import Image from 'next/image';
import {useState} from 'react';
import {ArrowUpRight,Download} from 'lucide-react';
import {asset} from './data';
import {catFolder} from './CatReaction';
import './resume-window.css';

const pdf=asset('desktop/Husnain-Fiaz.pdf')+'?v=077c5a08';

export function ResumeWindow(){
  const [downloaded,setDownloaded]=useState(false);
  return <div className="resume-body">
    <aside className="resume-actions">
      <Image src={catFolder+(downloaded?'job.jpeg':'hire.jpeg')} alt={downloaded?'Cat holding a job application':'Kitten in a black beanie'} width={184} height={204} unoptimized loading="eager"/>
      <p aria-live="polite">{downloaded?'I’ve done the paperwork. You handle the interview.':'Give this human a job. My tuna habit is getting expensive.'}</p>
      <nav aria-label="Résumé actions">
        <a download="Husnain-Fiaz.pdf" href={pdf} onClick={()=>setDownloaded(true)}><Download/> Download PDF</a>
        <a href={pdf} target="_blank" rel="noopener noreferrer">Open PDF <ArrowUpRight/></a>
      </nav>
    </aside>
    <a className="resume-paper" href={pdf} target="_blank" rel="noopener noreferrer" aria-label="View Husnain Fiaz’s full résumé in a new tab">
      <Image src={asset('desktop/resume-077c5a08.webp')} alt="Husnain Fiaz’s résumé" width={1273} height={1800} unoptimized loading="eager"/>
    </a>
  </div>;
}
