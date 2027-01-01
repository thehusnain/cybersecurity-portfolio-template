import {Award,Flag,Target,Trophy} from 'lucide-react';

export type ResultKind='Ranked'|'Solves'|'Badges'|'Participation';

const marks={Ranked:Trophy,Solves:Target,Badges:Award,Participation:Flag};

export function ContestMark({kind}:{kind:ResultKind}){
  const Mark=marks[kind];
  return <Mark aria-hidden="true" className="contest-mark" size={24} strokeWidth={1.8}/>;
}

function Star(){
  return <path fill="#fff7da" d="m80 43 5.6 11.3 12.4 1.8-9 8.8 2.1 12.3L80 71.4l-11.1 5.8L71 65l-9-8.8 12.4-1.8Z"/>;
}

function Cup(){
  return <>
    <path fill="#ffb648" fillRule="evenodd" d="M48 36H29q-6 0-5 6 3 36 36 37l-1-9Q37 68 34 46h14Zm64 0h19q6 0 5 6-3 36-36 37l1-9q22-2 25-24h-14Z"/>
    <path fill="#ffbf4a" d="M72 86q5 18-9 20v5h34v-5Q83 104 88 86Z"/>
    <path fill="#ffda68" d="M45 34h70c-1 36-13 59-35 59S46 70 45 34Z"/>
    <path fill="#f79b32" stroke="none" d="M106 36c-2 35-16 53-38 52 27 13 44-13 45-52Z"/>
    <path stroke="#fff9cf" strokeWidth="6" d="M55 45q1 10 4 16"/>
    <rect x="40" y="26" width="80" height="11" rx="5" fill="#ffca53"/>
    <path stroke="#fff9cf" d="M47 31h17"/>
    <Star/>
    <path fill="#427792" d="m57 106-5 13h56l-5-13Z"/>
    <rect x="48" y="117" width="64" height="7" rx="3" fill="#234661"/>
    <path stroke="#ffe29c" d="M72 112h16"/>
  </>;
}

function Medal(){
  return <>
    <path fill="#ef7460" d="m53 70-16 46 21-6 13 16 10-44 11 44 12-16 21 6-17-47Z"/>
    <circle cx="80" cy="59" r="39" fill="#fff4d4"/>
    <circle cx="80" cy="59" r="31" fill="#ffc34d"/>
    <Star/>
  </>;
}

function Pennant(){
  return <g transform="rotate(10 80 76)">
    <path d="M52 120V26" strokeWidth="7"/>
    <path d="M52 117V25" stroke="#ffe9bc"/>
    <path fill="#ff8468" d="M53 32c22-18 43 13 76-1l-12 25 12 18C94 89 78 59 53 78Z"/>
    <path fill="#faf6de" d="M82 49a8 8 0 1 1 9 8l3 9-12-3 4-7q-4-2-4-7Z"/>
    <circle cx="52" cy="22" r="6" fill="#ffd666"/>
  </g>;
}

export function ContestArt({kind}:{kind:ResultKind}){
  return <svg aria-hidden="true" className="contest-art" viewBox="0 0 160 142" fill="none"
    stroke="#19364b" strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="80" cy="128" rx="44" ry="5" fill="#183c56" opacity=".13" stroke="none"/>
    <g strokeWidth="2.4">
      <path fill="#fffbee" d="m19 12 3 9 8 3-8 3-3 9-3-9-8-3 8-3ZM130 86l3 9 8 3-8 3-3 9-3-9-8-3 8-3Z"/>
      <path stroke="#257a81" d="m39 89-9 8m5-15-14 2M122 18l7-8m1 15 12-4"/>
      <path stroke="#dc503d" d="M43 13q9-6 14 1M144 66l6 4-5 6m-116 36 5 6"/>
    </g>
    <g className="contest-prize">
      {kind==='Ranked'?<Cup/>:kind==='Participation'?<Pennant/>:<Medal/>}
    </g>
  </svg>;
}
