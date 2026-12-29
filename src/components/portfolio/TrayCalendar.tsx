'use client';
import {useState} from 'react';
import {CalendarDays,ChevronDown,ChevronLeft,ChevronRight} from 'lucide-react';
import {ClockFace} from './TrayArt';

const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const localDate=new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric'});
const clocks=['en-US','en-GB'].map(locale=>new Intl.DateTimeFormat(locale,{
  hour:'numeric',minute:'2-digit',second:'2-digit',hour12:locale==='en-US',
}));

export function formatTime(date:Date,fullDay:boolean){
  return clocks[fullDay?1:0].format(date);
}

export function TrayCalendar({today,fullDay,toggleFormat}:{today:Date;fullDay:boolean;toggleFormat:()=>void}){
  const [expanded,setExpanded]=useState(false);
  return <>
    <header className="tray-feature">
      <ClockFace date={today}/>
      <div>
        <time dateTime={today.toISOString()}>{formatTime(today,fullDay)}</time>
        <p>{localDate.format(today)}</p>
      </div>
    </header>
    <div className="tray-actions">
      <button className="tray-action" type="button" onClick={()=>setExpanded(!expanded)} aria-expanded={expanded}>
        <CalendarDays size={17}/> Calendar <ChevronDown className="calendar-arrow" size={15}/>
      </button>
      <button className="tray-format" type="button" title={'Switch to '+(fullDay?'12':'24')+'-hour time'}
        aria-label="24-hour time" aria-pressed={fullDay} onClick={toggleFormat}>24 h</button>
    </div>
    {expanded&&<Month today={today}/>}
  </>;
}

function Month({today}:{today:Date}){
  const [offset,setOffset]=useState(0);
  const first=new Date(today.getFullYear(),today.getMonth()+offset,1);
  const days=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  const weeks=Math.ceil((first.getDay()+days)/7);
  const month=first.toLocaleDateString('en-US',{month:'long',year:'numeric'});
  return <section className="tray-calendar" aria-label="Month view">
    <header>
      <button type="button" aria-label="Previous month" onClick={()=>setOffset(offset-1)}><ChevronLeft size={18}/></button>
      <h2 aria-live="polite">{month}</h2>
      <button type="button" aria-label="Next month" onClick={()=>setOffset(offset+1)}><ChevronRight size={18}/></button>
    </header>
    <table aria-label={month}><thead><tr>{weekdays.map(d=><th key={d} scope="col" abbr={d}>{d.slice(0,2)}</th>)}</tr></thead>
      <tbody>{Array.from({length:weeks},(_,w)=><tr key={w}>{weekdays.map((d,k)=>{
        const n=w*7+k+1-first.getDay();
        return <td key={d}>{n>0&&n<=days&&<span aria-current={!offset&&n===today.getDate()?'date':undefined}>{n}</span>}</td>;
      })}</tr>)}</tbody>
    </table>
    {offset!==0&&<button className="tray-action" type="button" onClick={()=>setOffset(0)}>Back to today</button>}
  </section>;
}
