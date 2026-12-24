'use client';
/* eslint-disable @next/next/no-img-element -- Document thumbnails use the original local files. */
import {useEffect,useRef,useState} from 'react';
import {FaGithub} from 'react-icons/fa';
import {usePortfolioContent} from './PortfolioContent';
import {asset,certificates,ctfs,deferredPlacementCertificateTitles,internships,type Evidence} from './data';
import './archive-apps.css';
import {ArrowUpRight,Award,BadgeCheck,ChevronLeft,ChevronRight,Crosshair,Flag,Search,ZoomIn,Trophy} from 'lucide-react';
import {CatReaction} from './CatReaction';
import {ProjectPrint} from './ProjectPrint';

type Inspect=(record:Evidence,collection?:Evidence[])=>void;

const categories=['All','Recognition','Training','CTF certificates','Internships'] as const;
const available=certificates.filter(c=>!deferredPlacementCertificateTitles.has(c.title));

function FilterBar({options,category,select,count,query,search,placeholder}:{
  options:readonly string[];category:string;select:(value:string)=>void;count:number;
  query:string;search:(value:string)=>void;placeholder:string;
}){
  return <div className="archive-filter">
    <div role="group" aria-label="Categories">
      {options.map(option=><button key={option} aria-pressed={category===option} onClick={()=>select(option)}>
        {option==='CTF certificates'?'CTFs':option}
        {category===option&&<span aria-live="polite">{count}</span>}
      </button>)}
    </div>
    <label><Search size={17}/><input type="search" value={query} placeholder={placeholder}
      aria-label={placeholder} onChange={e=>search(e.target.value)}/></label>
  </div>;
}

function Empty({reset}:{reset:()=>void}){
  return <div className="archive-empty" role="status">No matching records.<button onClick={reset}>Clear filters</button></div>;
}

export function EvidencePreview({record,thumbnail=false}:{record:Evidence;thumbnail?:boolean}){
  const form=record.collegeForm;
  if(!form)return <img src={asset(record.image)} alt={thumbnail?'':record.title} loading={thumbnail?'lazy':'eager'}/>;

  // Match the scan's coordinate system so the fields scale with the form at every zoom.
  return <svg className="college-form" viewBox="0 0 1247 935" role="img" aria-hidden={thumbnail}
    aria-label={`Self-filled preview for ${form.recipient}, ${form.service}, session ${form.session}`}>
    <image href={asset(record.image)} width="1247" height="935"/>
    <g fill="#193e72" textAnchor="middle" fontFamily="var(--font-script)">
      <text x="700" y="413" fontSize="46">{form.recipient}</text>
      <text x="610" y="514" fontSize="33">{form.service}</text>
      <text x="680" y="610" fontSize="35">{form.session}</text>
    </g>
    <text x="623" y="803" textAnchor="middle" fontSize="20" fill="#54645e">Self-filled portfolio preview</text>
  </svg>;
}

export function Credentials({inspect}:{inspect:Inspect}){
  const [category,setCategory]=useState('All');
  const [query,setQuery]=useState('');
  const records=available.filter(c=>(category==='All'||c.category===category)
    && (c.title+' '+c.meta).toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <FilterBar options={categories} category={category} select={setCategory} count={records.length}
      query={query} search={setQuery} placeholder="Search certificates"/>
    <section key={category+query} className="certificate-gallery archive-scroll" aria-label="Certificate gallery">
      {records.map(record=><button data-opening-sound className="certificate-card" key={record.title}
        onClick={()=>inspect(record,records)}>
        <span className="certificate-print">
          <EvidencePreview record={record} thumbnail/>
        </span>
        <span className="certificate-info">
          <span className="certificate-kind" data-kind={record.category}>
            {record.category==='CTF certificates'?<Flag/>:record.category==='Internships'?<BadgeCheck/>:<Award/>}
            {record.category==='CTF certificates'?'CTF':record.category==='Internships'?'Internship':record.category}
          </span>
          <strong>{record.title}</strong>
          <span>{record.meta}</span>
        </span>
      </button>)}
      {!records.length&&<Empty reset={()=>{setCategory('All');setQuery('')}}/>}
    </section>
  </>;
}

function resultType(result:string){
  if(/place|rank|division|top\s*\d|\d+(st|nd|rd|th)/i.test(result))return {label:'Ranked',Icon:Trophy};
  if(/solve|score/i.test(result))return {label:'Solves',Icon:Crosshair};
  if(/badge/i.test(result))return {label:'Badges',Icon:BadgeCheck};
  return {label:'Participation',Icon:Flag};
}
const featured=['Pointer Overflow CTF','PINK+ CTF','L3m0n CTF 2026','Hack4Bug CTF'];
const highlights=['PINK+ CTF','Pointer Overflow CTF','Hack4Bug CTF']
  .flatMap(title=>ctfs.filter(event=>event.title===title));

function ContestHighlights({inspect}:{inspect:Inspect}){
  const [index,setIndex]=useState(0);
  const event=highlights[index];
  if(!event)return null;
  const proof=event.certificate??event;
  const turn=(step:number)=>setIndex(current=>(current+step+highlights.length)%highlights.length);
  return <section className="contest-highlights" aria-label="Competition highlights">
    <button className="contest-print" onClick={()=>inspect(proof)} aria-label={'Enlarge '+proof.title}>
      <img key={event.image} src={asset(proof.image)} alt=""/>
    </button>
    <div className="contest-caption" aria-live="polite">
      <small><Trophy size={16}/> Event highlights</small>
      <h3>{event.title}</h3>
      <p><strong>{event.result}</strong> · {event.team}</p>
      <button onClick={()=>inspect(proof)}>{event.title==='Hack4Bug CTF'?'View badge':'View certificate'} <ArrowUpRight size={15}/></button>
    </div>
    <div className="contest-turn">
      <button aria-label="Previous highlight" onClick={()=>turn(-1)}><ChevronLeft/></button>
      <span>{index+1} / {highlights.length}</span>
      <button aria-label="Next highlight" onClick={()=>turn(1)}><ChevronRight/></button>
    </div>
  </section>;
}
const contests=[...ctfs.filter(c=>featured.includes(c.title)),...ctfs.filter(c=>!featured.includes(c.title))];
export function Competitions({inspect}:{inspect:Inspect}){
  const [filter,setFilter]=useState('All');
  const [query,setQuery]=useState('');
  const records=contests.filter(c=>(filter==='All'||filter===resultType(c.result).label)
    && [c.title,c.team,c.result,c.meta].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <FilterBar options={['All','Ranked','Solves','Badges','Participation']} category={filter} select={setFilter}
      count={records.length} query={query} search={setQuery} placeholder="Find events or teams"/>
    <section className="contest-list archive-scroll" key={filter+query} aria-label="Competition results">
      {filter==='All'&&!query.trim()&&<ContestHighlights inspect={inspect}/>}
      {records.map(record=>{
        const {Icon,label}=resultType(record.result);
        const proof=record.certificate??record;
        const exhibits=[proof,...(record.gallery??[]).filter(image=>image!==proof.image).map((image,i)=>({
          ...record,title:record.title+' · Exhibit '+(i+1),image,original:image
        }))];
        return <details key={record.title} data-result={label}>
          <summary data-opening-sound>
            <span className="contest-mark"><Icon size={20}/></span>
            <span><strong>{record.title}</strong>
              <small>{record.meta}{!record.meta.toLowerCase().includes(record.team.toLowerCase())&&' · '+record.team}</small>
            </span>
            <span className="contest-result">{record.result}</span><ChevronRight className="contest-arrow" size={18}/>
          </summary>
          <div className="contest-proof">
            <button onClick={()=>inspect(proof,exhibits)} aria-label={'Enlarge '+proof.title}><img src={asset(proof.image)} alt="" loading="lazy"/></button>
            <div><p>{record.description??record.meta}</p>
              <div className="record-actions">
                {exhibits.map((item,i)=><button key={item.image} onClick={()=>inspect(item,exhibits)}>
                  {i===0?<><ZoomIn/>{record.title==='Hack4Bug CTF'||label==='Badges'?'View badge':record.certificate?'View certificate':'View evidence'}</>:'Exhibit '+i}
                </button>)}
              </div>
            </div>
          </div>
        </details>;
      })}
      {!records.length&&<div className="contest-empty" role="status">
        <CatReaction cat="stare"/><div><strong>No flags here. I checked twice.</strong>
        <button onClick={()=>{setFilter('All');setQuery('')}}>Show all competitions</button></div>
      </div>}
    </section>
  </>;
}

export function Work(){
  const {projects}=usePortfolioContent();
  const [selected,setSelected]=useState('');
  const project=projects.find(p=>p.id===selected)??projects[0];
  const explorer=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const root=explorer.current;
    root?.querySelector('article')?.scrollTo(0,0);
    root?.querySelector('button[aria-pressed=true]')?.scrollIntoView({block:'nearest'});
  },[project?.id]);
  if(!project)return <p className="archive-empty">No projects on file.</p>;
  const index=projects.indexOf(project);
  function step(direction:number){
    const next=(index+direction+projects.length)%projects.length;
    setSelected(projects[next].id);
  }
  return <div className="project-explorer" ref={explorer}>
    <nav className="archive-scroll" aria-label="Choose a project">
      <header>Project index <span>{projects.length}</span></header>
      {projects.map((item,i)=><button key={item.id} aria-pressed={project.id===item.id} onClick={()=>setSelected(item.id)}>
        <span aria-hidden="true">{String(i+1).padStart(2,'0')}</span>
        <span>{item.title}<small>{item.type}</small></span>
      </button>)}
    </nav>
    <label className="project-picker">Project
      <select value={project.id} onChange={e=>setSelected(e.target.value)}>
        {projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}
      </select>
    </label>
    <article className="archive-scroll" aria-label={project.title}>
      <ProjectPrint key={project.id} title={project.title}/>
      <header>
        <small>{project.type}</small>
        {projects.length>1&&<div className="project-stepper">
          <button aria-label="Previous project" onClick={()=>step(-1)}><ChevronLeft/></button>
          {index+1} / {projects.length}
          <button aria-label="Next project" onClick={()=>step(1)}><ChevronRight/></button>
        </div>}
      </header>
      <h3 aria-live="polite">{project.title}</h3>
      <strong>{project.short}</strong>
      <p>{project.description}</p>
      {!!project.stack.length&&<ul className="record-tags" aria-label="Technologies">{project.stack.map(tool=><li key={tool}>{tool}</li>)}</ul>}
      {project.github&&<div className="record-actions"><a href={project.github} target="_blank" rel="noreferrer">
        <FaGithub/> {project.github.includes('github.com/')?'View on GitHub':'Visit project'} <ArrowUpRight/>
      </a></div>}
    </article>
  </div>;
}

export function Internships({inspect}:{inspect:Inspect}){
  return <section className="internship-list archive-scroll" aria-label="Internship experience">
    {internships.map(job=>{
      const show=()=>inspect({title:job.title,meta:job.role,image:job.image});
      return <article key={job.title}>
        <button className="certificate-print" aria-label={'Enlarge '+job.title+' certificate'} onClick={show}>
          <img src={asset(job.image)} alt=""/>
        </button>
        <div>
          <small>{job.date}</small>
          <h3>{job.title}</h3>
          <strong>{job.role}</strong>
          <p>{job.description}</p>
          <ul className="record-tags" aria-label="Skills">{job.skills.map(skill=><li key={skill}>{skill}</li>)}</ul>
          <div className="record-actions">
            <button onClick={show}><Award/> Certificate</button>
            <a href={job.github} target="_blank" rel="noreferrer">Work log <ArrowUpRight/></a>
          </div>
        </div>
      </article>;
    })}
  </section>;
}
