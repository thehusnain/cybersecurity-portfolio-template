'use client';

import {useState} from 'react';
import {FaSpider} from 'react-icons/fa';
import {ArrowRight,RotateCcw,Undo2} from 'lucide-react';
import './web-weaver.css';

// Each route visits every undirected thread once. Players can discover any valid route.
const stages=[
  {points:[[50,10],[88,64],[12,64],[50,90]],route:[1,0,2,1,3,2]},
  {points:[[50,9],[82,39],[82,88],[18,88],[18,39]],route:[2,1,0,4,1,3,2,4,3]},
  {points:[[50,8],[87,28],[87,72],[50,92],[13,72],[13,28],[50,50]],route:[0,1,2,3,4,5,0,6,1,5,6,2,4,6,3]},
  {points:[[50,8],[80,20],[92,50],[80,80],[50,92],[20,80],[8,50],[20,20],[50,50]],route:[0,1,2,3,4,5,6,7,0,8,1,7,8,2,4,8,6,3,8,5]},
];
const keyFor=(a:number,b:number)=>[a,b].sort().join('-');

export function WebWeaver(){
  const [level,setLevel]=useState(0);
  const {points,route}=stages[level];
  const [path,setPath]=useState<number[]>([stages[0].route[0]]);
  const edges=route.slice(1).map((end,i)=>[route[i],end]);
  const traced=new Set(path.slice(1).map((end,i)=>keyFor(path[i],end)));
  const current=path[path.length-1];
  const choices=edges.filter(([a,b])=>!traced.has(keyFor(a,b))&&(a===current||b===current))
    .map(([a,b])=>a===current?b:a);
  const won=traced.size===edges.length;
  const last=level===stages.length-1;
  function start(i:number){
    setLevel(i);setPath([stages[i].route[0]]);
  }
  return <div className="weaver">
    <div className="weaver-count"><span>Web {level+1} of {stages.length}</span><span>{traced.size} / {edges.length} threads</span></div>
    <p role="status">{won?last?'All four webs woven!':'Web complete!':!choices.length?'A dead end! Undo a move and try a different thread.':'Follow the glowing dots. Trace each thread once.'}</p>
    <div className="weaver-board">
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {edges.map(([a,b])=>{
          const id=keyFor(a,b);
          return <line key={id} x1={points[a][0]} y1={points[a][1]} x2={points[b][0]} y2={points[b][1]} data-traced={traced.has(id)}/>;
        })}
      </svg>
      {points.map(([x,y],i)=><button style={{left:x+'%',top:y+'%'}} key={i}
        aria-label={'Point '+(i+1)} disabled={!choices.includes(i)}
        aria-current={current===i} onClick={()=>setPath([...path,i])}>
        {current===i?<FaSpider/>:i+1}
      </button>)}
    </div>
    <div className="record-actions">
      {won?<button onClick={()=>start(last?0:level+1)}>{last?'Play again':'Next web'}<ArrowRight/></button>:
        <button disabled={path.length===1} onClick={()=>setPath(path.slice(0,-1))}><Undo2/>Undo</button>}
      <button onClick={()=>start(level)}><RotateCcw/>Restart</button>
    </div>
  </div>;
}
