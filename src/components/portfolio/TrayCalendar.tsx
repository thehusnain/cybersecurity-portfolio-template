'use client';
import {useState} from 'react';
import {ChevronLeft,ChevronRight} from 'lucide-react';

const weekdays=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const bars=[[1,0,5,1],[6,1,1,4],[6,6,1,4],[1,10,5,1],[0,6,1,4],[0,1,1,4],[1,5,5,1]];
const digits=['012345','12','01643','01623','5612','05623','056423','012','0123456','015623'];

export function ClockFace({date}:{date:Date}){
  const pairs=[date.getHours(),date.getMinutes(),date.getSeconds()].map(n=>String(n).padStart(2,'0'));
  return <time dateTime={date.toISOString()} className="tray-time">
    <span className="sr-only">{pairs.join(':')}</span>
    <svg viewBox="0 0 62 11" aria-hidden="true">
      {pairs.map((pair,i)=><g key={i} transform={'translate('+i*22+' 0)'} opacity={i===2?.8:1}>
        {[...pair].map((digit,j)=><g key={j} transform={'translate('+j*9+' 0)'}>
          {bars.map(([x,y,width,height],k)=><rect key={k} {...{x,y,width,height}} opacity={digits[Number(digit)].includes(String(k))?1:.09}/>)}
        </g>)}
        {i<2&&<path d="M18 3h1.6v1.6H18zm0 4h1.6v1.6H18z"/>}
      </g>)}
    </svg>
  </time>;
}
export function TrayCalendar({today}:{today:Date}){
  const [offset,setOffset]=useState(0);
  const first=new Date(today.getFullYear(),today.getMonth()+offset,1);
  const days=new Date(first.getFullYear(),first.getMonth()+1,0).getDate();
  const weeks=Math.ceil((first.getDay()+days)/7);
  const month=first.toLocaleDateString('en-US',{month:'long',year:'numeric'});
  return <section className="tray-pop tray-calendar" aria-label="Calendar">
    <header><h2 aria-live="polite">{month}</h2><div>
      <button aria-label="Previous month" onClick={()=>setOffset(offset-1)}><ChevronLeft/></button>
      <button aria-label="Next month" onClick={()=>setOffset(offset+1)}><ChevronRight/></button>
    </div></header>
    <table aria-label={month}><thead><tr>{weekdays.map(d=><th key={d} scope="col" abbr={d}>{d.slice(0,2)}</th>)}</tr></thead>
      <tbody>{Array.from({length:weeks},(_,w)=><tr key={w}>{weekdays.map((d,k)=>{
        const n=w*7+k+1-first.getDay();
        return <td key={d}>{n>0&&n<=days&&<span aria-current={!offset&&n===today.getDate()?'date':undefined}>{n}</span>}</td>;
      })}</tr>)}</tbody>
    </table>
    <footer><span>{today.toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'})}</span><button onClick={()=>setOffset(0)} disabled={offset===0}>Today</button></footer>
  </section>;
}
