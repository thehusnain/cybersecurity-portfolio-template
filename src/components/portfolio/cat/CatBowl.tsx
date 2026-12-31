'use client';
import {useEffect,useState} from 'react';
import {Milk} from 'lucide-react';
import {pouringAt} from './cat-lick';

function MilkCarton({time}:{time:number}){
  const {tip,start,end,level}=pouringAt(time);
  const x=63+12*tip,y=-60+39*tip;
  const stream=`M${x} ${y} Q87 ${y+3} 87 ${26-4.2*level}`;
  return <g opacity={Math.min(1,time*9,(1-time)*9)} strokeLinejoin="round">
    {end>start&&<g strokeLinecap="round" strokeDasharray={`${end-start} 2`} strokeDashoffset={-start}>
      <path d={stream} pathLength="1" stroke="#a3bccd" strokeWidth="6"/>
      <path d={stream} pathLength="1" stroke="#fffef7" strokeWidth="4"/>
    </g>}
    <g transform={`translate(${x} ${y}) rotate(${-8+71*tip})`} stroke="#182e42" strokeWidth="1.8">
      <path d="M-39 9L-29 -4H-4L-11 9V47H-39Z" fill="#fffaf0"/>
      <path d="M-11 9L-4 -4L-1 7V44L-11 47Z" fill="#72abc9"/>
      <path d="M-39 9L-29 -4H-4L-11 9Z" fill="#badff3"/>
      <path d="M-29 -4V-8H-4V-4Z" fill="#fffaf0"/>
      <path d="M-39 36Q-32 30 -25 35T-11 34V47H-39Z" fill="#8bc8e8" stroke="none"/>
      <path d="M-39 9H-11V47H-39Z"/>
      <path d="M-7 -1L0 0L-2 5L-9 4Z" fill="#fffaf0"/>
      <text x="-25" y="21" fill="#19374c" stroke="none" textAnchor="middle" fontFamily="var(--font-site)" fontWeight="700" fontSize="11">MILK</text>
      <g fill="#e88581" stroke="none">
        <ellipse cx="-25" cy="29" rx="3.3" ry="2.6"/>
        <circle cx="-29" cy="26" r="1.25"/><circle cx="-25.5" cy="24.5" r="1.25"/><circle cx="-22" cy="25.4" r="1.25"/>
      </g>
    </g>
  </g>;
}

/**
 * Hand-drawn ceramic cat meal & milk bowl sitting on the desktop floor.
 * Clicking "Add milk" fills the bowl and immediately calls Tommy over to lap it up.
 */
export function CatBowl(){
  const [progress,setProgress]=useState({level:0,drinking:false,ripple:0,pour:1});
  const {level:milkLevel,drinking,ripple,pour}=progress;
  const pouring=pour<1;

  useEffect(()=>{
    const onProgress=(e:Event)=>{
      const detail=(e as CustomEvent<typeof progress>).detail;
      if(!detail)return;
      setProgress(detail);
    };
    window.addEventListener('portfolio:cat-milk-progress',onProgress);
    return ()=>window.removeEventListener('portfolio:cat-milk-progress',onProgress);
  },[]);

  function addMilk(){
    window.dispatchEvent(new Event('portfolio:cat-milk'));
  }

  const hasMilk=milkLevel>0.03;

  return <div className="cat-station" data-cat-bowl="true">
    <button
      type="button"
      className="cat-bowl-action"
      onClick={addMilk}
      disabled={pouring||hasMilk||drinking}
      hidden={pouring}
      aria-label={pouring?'Pouring milk':drinking?'Tommy is drinking milk':hasMilk?'Milk bowl is full':'Add milk to Tommy’s bowl'}>
      <Milk size={13} aria-hidden="true"/>
      <span>{drinking?'Drinking…':hasMilk?'Milk ready':'Add milk'}</span>
    </button>

    <svg className="cat-station-svg" viewBox="0 0 118 46" fill="none" overflow="visible" aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="59" cy="40" rx="52" ry="5" fill="#2b241c" opacity="0.16"/>

      {/* Tiny side dish with crunchy cat meal / kibble */}
      <g transform="translate(6, 12)">
        <ellipse cx="22" cy="18" rx="18" ry="6.5" fill="#d9a066" stroke="#182e42" strokeWidth="2"/>
        {/* Little kibble pellets */}
        <circle cx="14" cy="16.5" r="3" fill="#7c4a2d" stroke="#182e42" strokeWidth="1"/>
        <circle cx="20" cy="14.5" r="3.2" fill="#925834" stroke="#182e42" strokeWidth="1"/>
        <circle cx="27" cy="16" r="2.8" fill="#6f4026" stroke="#182e42" strokeWidth="1"/>
        <circle cx="23" cy="18.2" r="2.6" fill="#884f2f" stroke="#182e42" strokeWidth="1"/>
        <circle cx="17.5" cy="18.5" r="2.4" fill="#6f4026" stroke="#182e42" strokeWidth="1"/>
        {/* Bowl rim and body */}
        <path d="M3 18 L7 29 Q22 33 37 29 L41 18 Q22 25 3 18 Z" fill="#f3c583" stroke="#182e42" strokeWidth="2" strokeLinejoin="round"/>
        <ellipse cx="22" cy="18" rx="19" ry="6.5" fill="none" stroke="#182e42" strokeWidth="2"/>
        {/* Tiny fish emblem */}
        <path d="M18 25.5 Q22 23 26 25.5 Q22 28 18 25.5 Z M26 25.5 L28.5 23.8 L28.5 27.2 Z" fill="#182e42" opacity="0.65"/>
      </g>

      {/* Main ceramic milk bowl */}
      <g transform="translate(50, 4)">
        {/* Bowl interior */}
        <ellipse cx="32" cy="18" rx="26" ry="9" fill="#dce7f0" stroke="#182e42" strokeWidth="2.2"/>

        {/* Animated milk surface */}
        {hasMilk&&<g>
          <ellipse
            cx="32"
            cy={18+(1-milkLevel)*4.2}
            rx={17+milkLevel*7}
            ry={4.6+milkLevel*3.2}
            fill="#fffef9"
            stroke="#e8e2d5"
            strokeWidth="1.1"/>
          <ellipse
            cx={drinking?26:28}
            cy={16.8+(1-milkLevel)*4.2}
            rx={drinking?5.5:7}
            ry={1.6}
            fill="#ffffff"
            opacity="0.9"/>
          {ripple>0&&<ellipse
            opacity={1-ripple}
            cx="37"
            cy={18+(1-milkLevel)*4.2}
            rx={3+11*ripple}
            ry={1+2.4*ripple}
            fill="none"
            stroke="#c9d7e3"
            strokeWidth="1.2"/>}
        </g>}

        {/* Bowl front wall */}
        <path
          d="M5 18 L10 34 Q32 41 54 34 L59 18 Q32 27 5 18 Z"
          fill="#8eb9d4"
          stroke="#182e42"
          strokeWidth="2.2"
          strokeLinejoin="round"/>
        {/* Rim highlight */}
        <path d="M9 19 Q32 27 55 19" stroke="#d5ebf7" strokeWidth="1.8" strokeLinecap="round" opacity="0.7"/>
        {/* Cute paw emblem */}
        <circle cx="32" cy="30.5" r="2.7" fill="#fffaf1" stroke="#182e42" strokeWidth="0.9"/>
        <circle cx="28" cy="27.2" r="1.35" fill="#fffaf1" stroke="#182e42" strokeWidth="0.8"/>
        <circle cx="32" cy="26.1" r="1.35" fill="#fffaf1" stroke="#182e42" strokeWidth="0.8"/>
        <circle cx="36" cy="27.2" r="1.35" fill="#fffaf1" stroke="#182e42" strokeWidth="0.8"/>
      </g>
      {pouring&&<MilkCarton time={pour}/>}
    </svg>
  </div>;
}
