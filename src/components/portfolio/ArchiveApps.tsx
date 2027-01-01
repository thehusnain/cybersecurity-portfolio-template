'use client';
/* eslint-disable @next/next/no-img-element -- Document thumbnails use the original local files. */
import {useEffect,useRef,useState} from 'react';
import {FaGithub} from 'react-icons/fa';
import {usePortfolioContent} from './PortfolioContent';
import {asset,certificates,ctfs,deferredPlacementCertificateTitles,internships,type Ctf,type Evidence} from './data';
import './archive-apps.css';
import './contest-log.css';
import {ContestArt,ContestMark,type ResultKind} from './ContestArt';
import {ArrowUpRight,Award,BadgeCheck,ChevronLeft,ChevronRight,Dices,Flag,ListFilter,Search,Star,ZoomIn} from 'lucide-react';
import {ProjectPrint} from './ProjectPrint';

type Inspect=(record:Evidence,collection?:Evidence[])=>void;

const categories=['All','Recognition','Training','CTF certificates','Internships'] as const;
const available=certificates.filter(c=>!deferredPlacementCertificateTitles.has(c.title));
const newCertificateWindow=7*24*60*60*1000;

function recentlyAdded(addedOn:string|undefined,now:number){
  if(!addedOn)return false;
  const age=now-Date.parse(addedOn);
  return age>=0&&age<newCertificateWindow;
}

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
  const [openedAt]=useState(Date.now);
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
            {recentlyAdded(record.addedOn,openedAt)&&<span className="certificate-new">
              <Star aria-hidden="true" fill="currentColor"/>New
            </span>}
          </span>
          <strong>{record.title}</strong>
          <span>{record.meta}</span>
        </span>
      </button>)}
      {!records.length&&<Empty reset={()=>{setCategory('All');setQuery('')}}/>}
    </section>
  </>;
}

function resultType(result:string):ResultKind{
  if(/place|rank|division|top\s*\d|\d+(st|nd|rd|th)/i.test(result))return 'Ranked';
  if(/solve|score/i.test(result))return 'Solves';
  if(/badge/i.test(result))return 'Badges';
  return 'Participation';
}

const highlights=['Pointer Overflow CTF','PINK+ CTF','Hack4Bug CTF','L3m0n CTF 2026']
  .flatMap(title=>ctfs.filter(event=>event.title===title));
const contests=[...highlights,...ctfs.filter(event=>!highlights.includes(event))];

function proofLabel(event:Ctf){
  if(event.certificate?.title==='Hack4Bug CTF Player'||resultType(event.result)==='Badges')return 'View badge';
  return event.certificate?'View certificate':'View scoreboard';
}

function exhibitName(image:string,index:number){
  if(image.includes('overall-scoreboard'))return 'Overall scoreboard';
  if(image.includes('hs-divison'))return 'HS scoreboard';
  if(image.includes('scoreboard'))return 'Scoreboard';
  if(image.includes('performance'))return 'Performance';
  if(image.includes('team'))return 'Team';
  return 'Exhibit '+(index+1);
}

function ContestTicket({record,inspect}:{record:Ctf;inspect:Inspect}){
  const proof=record.certificate??record;
  const extra=(record.gallery??[]).filter(image=>image!==proof.image).map((image,i)=>{
    const label=exhibitName(image,i);
    return {label,title:record.title+' · '+label,meta:record.meta,image,original:image};
  });
  const exhibits=[proof,...extra];
  const number=String(contests.indexOf(record)+1).padStart(3,'0');
  const kind=resultType(record.result);
  return <article className="contest-ticket" data-result={kind} aria-label={record.title}>
    <header>
      <div className="contest-strip">
        <Flag size={16} fill="currentColor"/> Capture the Flag
        <span className="contest-checks" aria-hidden="true"/>
        <span>No. {number}</span>
      </div>
      <div className="contest-face">
        <div>
          <h3>{record.title}</h3>
          <span>{record.meta}</span>
        </div>
        <ContestArt kind={kind}/>
      </div>
    </header>
    <div className="contest-notes">
      <dl>
        <div><dt>Result</dt><dd>{record.result}</dd></div>
        <div><dt>Team / Player</dt><dd>{record.team}</dd></div>
        {record.solves!==undefined&&<div><dt>Solves</dt><dd>{record.solves}</dd></div>}
      </dl>
      <p>{record.description??`I competed in ${record.title} with ${record.team}.`}</p>
      {!!extra.length&&<div className="contest-exhibits">
        {extra.map(item=><button key={item.image} onClick={()=>inspect(item,exhibits)}>{item.label}<ArrowUpRight size={15}/></button>)}
      </div>}
    </div>
    <div className="contest-perforation" aria-hidden="true"/>
    <button className="contest-stub" data-opening-sound onClick={()=>inspect(proof,exhibits)}>
      <img src={asset(proof.image)} alt=""/>
      <span>{proofLabel(record)} <ZoomIn size={17}/></span>
      <span className="contest-barcode" aria-hidden="true"/>
    </button>
  </article>;
}

export function Competitions({inspect}:{inspect:Inspect}){
  const [filter,setFilter]=useState('All');
  const [query,setQuery]=useState('');
  const [index,setIndex]=useState(0);
  const [browsing,setBrowsing]=useState(false);
  const list=useRef<HTMLElement>(null);
  const preview=useRef<HTMLDivElement>(null);
  const browse=useRef<HTMLButtonElement>(null);
  const touch=useRef<{x:number;y:number}|null>(null);
  const term=query.trim().toLowerCase();
  const records=contests.filter(c=>(filter==='All'||filter===resultType(c.result)||(filter==='Solves'&&c.solves!==undefined))
    && [c.title,c.team,c.result,c.meta,c.solves!==undefined?c.solves+' solves':''].join(' ').toLowerCase().includes(term));
  const active=records[index];

  useEffect(()=>{
    list.current?.querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});
    preview.current?.scrollTo(0,0);
  },[active,browsing]);

  function update(category:string,text:string){
    setFilter(category);
    setQuery(text);
    setIndex(0);
  }
  function turn(step:number){
    if(records.length>1)setIndex(i=>(i+step+records.length)%records.length);
  }
  function select(i:number){
    setIndex(i);
    setBrowsing(false);
    browse.current?.focus({preventScroll:true});
  }
  return <section className="contest-log" aria-label="Competition results" data-browsing={browsing}
    onKeyDown={e=>{
      if(e.target instanceof HTMLInputElement||e.altKey||e.metaKey||e.ctrlKey)return;
      const inList=list.current?.contains(e.target as Node);
      const keys=inList?['ArrowUp','ArrowDown']:['ArrowLeft','ArrowRight'];
      if(!keys.includes(e.key)||!records.length)return;
      e.preventDefault();
      const step=e.key===keys[0]?-1:1;
      turn(step);
      if(inList)list.current?.querySelectorAll('button')[(index+step+records.length)%records.length].focus();
    }}>
    <button className="contest-browse" ref={browse} aria-expanded={browsing} onClick={()=>setBrowsing(!browsing)}>
      {browsing?<><ChevronLeft size={18}/> Back to ticket</>:<><ListFilter size={18}/> Events</>}
    </button>
    <FilterBar options={['All','Ranked','Solves','Badges','Participation']} category={filter}
      select={value=>update(value,query)} count={records.length} query={query}
      search={value=>update(filter,value)} placeholder="Event or team"/>
    {active?<>
      <nav className="contest-index archive-scroll" aria-label="Choose an event" ref={list}>
        {records.map((record,i)=>{
          const kind=resultType(record.result);
          return <button key={record.title} data-result={kind} aria-current={i===index} tabIndex={i===index?0:-1} onClick={()=>select(i)}>
            <ContestMark kind={kind}/>
            <span><strong>{record.title}</strong><small>{filter==='Solves'?record.solves+' solves':record.team}</small></span>
            {kind==='Ranked'?<b>{record.result.split(' ')[0]}</b>:<ChevronRight size={17}/>}
          </button>;
        })}
      </nav>
      <div className="contest-deck archive-scroll" ref={preview}
        onTouchStart={e=>{
          const finger=e.touches[0];
          touch.current=finger&&e.touches.length===1?{x:finger.clientX,y:finger.clientY}:null;
        }}
        onTouchCancel={()=>{touch.current=null}}
        onTouchEnd={e=>{
          const start=touch.current;
          touch.current=null;
          const end=e.changedTouches[0];
          if(!start||!end)return;
          const dx=end.clientX-start.x;
          const dy=end.clientY-start.y;
          if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*2)turn(dx<0?1:-1);
        }}>
        <div className="contest-stack">
          <ContestTicket key={active.title} record={active} inspect={inspect}/>
        </div>
      </div>
      <div className="contest-turn" role="group" aria-label="Browse tickets">
        <button aria-label="Previous event" disabled={records.length<2} onClick={()=>turn(-1)}><ChevronLeft/></button>
        <span aria-live="polite" aria-atomic="true"><span className="sr-only">{active.title}, </span>{index+1} / {records.length}</span>
        <button aria-label="Next event" disabled={records.length<2} onClick={()=>turn(1)}><ChevronRight/></button>
        <button aria-label="Shuffle events" disabled={records.length<2} onClick={()=>turn(1+Math.floor(Math.random()*(records.length-1)))}>
          <Dices/> <span>Shuffle</span>
        </button>
      </div>
    </>:<div className="contest-empty" role="status">
      <Flag size={32}/> No matching events.
      <button onClick={()=>update('All','')}>Show all events</button>
    </div>}
  </section>;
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
