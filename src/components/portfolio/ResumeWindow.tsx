'use client';

import {ArrowUpRight,Download} from 'lucide-react';
import {asset} from './data';
import {ResumeSheet} from './ResumeSheet';
import './resume-window.css';
import './resume-sheet.css';

const pdf=asset('desktop/Tommy.pdf');

export function ResumeWindow(){
  return <div className="resume-body">
    <ResumeSheet actions={
      <nav className="resume-actions" aria-label="Résumé actions">
        <a href={pdf} target="_blank" rel="noopener noreferrer">Open PDF <ArrowUpRight/></a>
        <a download="Tommy.pdf" href={pdf}><Download/> Download PDF</a>
      </nav>
    }/>
  </div>;
}
