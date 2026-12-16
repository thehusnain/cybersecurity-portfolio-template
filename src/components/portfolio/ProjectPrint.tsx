// Original pen-and-ink scenes for the project directory.
const cream='#fffdf4',blue='#91c6e9',teal='#81d6bf',gold='#ffd378',ink='#203c55';

function Laptop({children}:{children:React.ReactNode}){
  return <g transform="translate(85 21) rotate(-2 80 54)">
    <rect x="8" y="3" width="158" height="101" rx="9" fill="#547e9c"/>
    <rect x="4" width="158" height="101" rx="8" fill={blue}/>
    <rect x="13" y="10" width="140" height="82" rx="3" fill={cream}/>
    <path d="M4 100h162l12 10q0 8-8 8H-5q-7 0-7-8Z" fill="#d6e7f4"/>
    <path d="M-11 110h188M62 105h41M23 6h27" strokeWidth="2"/>
    {children}
  </g>;
}

const prompt=<path d="m32 35 12 10-12 10m21 0h24M32 72h46m10 0h26" strokeWidth="4"/>;
const letter=<g transform="translate(188 70) rotate(8 50 30)">
  <rect width="101" height="63" rx="5" fill={cream}/>
  <path d="M3 59 45 23q5-4 10 0l42 36" fill="#e0eff8"/>
  <path d="m2 3 44 35q5 4 10 0L99 3" fill={blue}/>
  <circle cx="51" cy="36" r="9" fill={gold}/>
</g>;
const documentSheet=<g transform="rotate(-5 174 82)">
  <path fill="#bdcddd" d="M127 21h112v118H127z"/>
  <path fill={cream} d="M119 13h84l28 26v93H119z"/>
  <path fill={blue} d="M203 13v27h28"/>
  <path d="M137 41h39m-39 19h74m-74 13h50m-50 14h62m-62 14h45" strokeWidth="3.5"/>
  <path d="M146 26V12c0-12 17-12 17 0v14c0 6-9 6-9 0V14"/>
</g>;
const lens=<g transform="rotate(-9 216 81)">
  <path d="m238 104 30 31" strokeWidth="17"/>
  <path d="m238 104 30 31" stroke={gold} strokeWidth="11"/>
  <circle cx="215" cy="81" r="38" fill={blue}/>
  <circle cx="215" cy="81" r="30" fill="#e7f8ff"/>
  <path d="M194 75q5-14 18-15" stroke="white" strokeWidth="6"/>
</g>;
const shield=<g transform="translate(205 54) rotate(7 37 40)">
  <path d="M0 13Q22 11 37 0q17 12 37 13Q75 69 37 86 0 68 0 13Z" fill={teal}/>
  <path d="M9 21Q24 19 37 10q11 9 28 11Q63 60 37 75 11 60 9 21Z" fill="#dcf9eb"/>
  <path d="m23 42 10 10 18-23" strokeWidth="5"/>
</g>;
const scenes={
  whatsinfo:<>
    <Laptop>{prompt}</Laptop>
    <g transform="rotate(7 253 84)">
      <rect x="221" y="30" width="64" height="110" rx="10" fill={teal}/>
      <rect x="227" y="39" width="51" height="87" rx="5" fill={cream}/>
      <path d="M248 133h10"/>
      <circle cx="253" cy="64" r="9" fill={gold}/>
      <path d="M238 88q15-26 30 0Z" fill={gold}/>
      <path d="M238 102h27m-27 10h15"/>
    </g>
    <path fill="#b4eed1" d="M74 32q-6 0-6 7v31q0 6 7 6h13l12 11V76h12q7 0 7-7V38q0-6-6-6Z"/>
    <path d="M82 54h.1m11 0h.1m11 0h.1" strokeWidth="5"/>
  </>,
  venuerelay:<>
    <path d="M81 137v-36m202 36v-36M82 108h200" strokeWidth="5"/>
    <path d="M105 134V60h145v74h-24V82h-97v52Z" fill={gold}/>
    <path d="M102 61v-34m151 34V27" strokeWidth="3.5"/>
    <path d="m102 26 24 8-24 8Zm151 0 24 8-24 8Z" fill={blue}/>
    <path d="M103 34Q180 64 252 34M133 45l6 14 11-11m48 0 12 12 6-16" fill={teal}/>
    <path d="M178 126Q143 90 143 65a35 35 0 1 1 70 0q0 25-35 61Z" fill={teal}/>
    <circle cx="178" cy="64" r="14" fill={cream}/>
    <path d="m148 139 14-21m44 21-11-21" strokeDasharray="5 6"/>
  </>,
  cryptoracle:<>
    <g transform="rotate(-15 148 78)">
      <circle cx="148" cy="78" r="62" fill={gold}/>
      <circle cx="148" cy="78" r="54" fill={cream}/>
      <circle cx="148" cy="78" r="33" fill={blue}/>
      {Array.from('AESJCPYZWNKL').map((c,i)=><text key={c} transform={'rotate('+i*30+' 148 78)'} x="148" y="40" fill={ink} stroke="none" textAnchor="middle" fontWeight="700" fontSize="16">{c}</text>)}
      <path d="m149 52 8 18 17 8-17 8-8 18-9-18-18-8 18-8Z" fill={cream}/>
      <circle cx="148" cy="78" r="5" fill={gold}/>
    </g>{letter}
  </>,
  writeupforge:<>
    <path d="m85 45 131-22 17 100-132 21Z" fill={teal}/>{documentSheet}
    <g transform="rotate(33 235 78)">
      <path d="M223 21h23v91l-11 23-12-23Z" fill={gold}/>
      <path d="M223 43h23V26q0-8-7-8h-10q-6 0-6 8Z" fill={blue}/>
      <path d="m223 112 11-4 12 4-11 23Z" fill={cream}/>
      <path d="M235 109V44m-5 82h9"/>
    </g>
  </>,
  thelastevidence:<>
    <path fill="#d99946" d="M82 129V41h62l13 13h102v75Z"/>
    {documentSheet}
    <path d="m83 133-12-59 184-4 12 62Z" fill={gold}/>
    <path d="M98 96h58m-56 11h39"/>
    {lens}
    <path d="M198 81c0-22 32-22 32 0q0 10-4 14m-22 0q4-6 3-16c0-9 15-11 15 1q0 12-6 18m-2-18-1 9" strokeWidth="2"/>
  </>,
  securewall:<>
    <rect x="86" y="28" width="160" height="100" rx="5" fill="#f6b778"/>
    <path d="M86 53h160M86 78h160M86 103h160M135 28v25m58-25v25m-85 0v25m59-25v25m56-25v25m-88 0v25m58-25v25m-85 0v25m59-25v25"/>
    <path d="M94 37h26m-2 25h24" stroke={cream} strokeWidth="4"/>{shield}
  </>,
  ecommerce:<>
    <path d="M104 110V35h116v75Z" fill={blue}/>
    <path d="M149 35h25v27l-13-6-12 6Z" fill={cream}/>
    <path d="M79 129V80h78v49Z" fill={gold}/>
    <path d="M107 80h21v17h-21Z" fill={cream}/>
    <path d="M163 129V66h105v63Z" fill={teal}/>
    <path d="M205 66h21v24h-21Z" fill={cream}/>
    <path d="M177 114h33m-33-9h12M91 117h20M67 137h212"/>
  </>,
  iptracker:<Laptop>
    <path d="M28 78h110M32 68l25-24 19 9 31-27 22 8" strokeWidth="4"/>
    {[17,26,12,35,30].map((height,i)=><rect key={i} x={40+i*19} y={77-height} width="11" height={height} fill={i%2?gold:teal}/>)}
  </Laptop>,
  webrekon:<><Laptop>{prompt}</Laptop>{lens}<path d="m207 76-7 6 7 6m15-12 7 6-7 6m-5-15-5 17"/></>,
  vulnspectra:<><Laptop><path d="M14 27h136M26 18h1m8 0h1m8 0h1M33 46h71M33 60h50M33 74h62" strokeWidth="3.5"/></Laptop>{shield}</>,
};

function sceneFor(title:string){
  const key=title.toLowerCase().replace(/[^a-z]/g,'');
  return (Object.keys(scenes) as Array<keyof typeof scenes>).find(name=>key.startsWith(name));
}

export function ProjectPrint({title}:{title:string}){
  const name=sceneFor(title);
  return <div className="project-print" aria-hidden="true" data-scene={name}>
    <svg viewBox="0 0 360 160" fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="179" cy="139" rx="123" ry="8" stroke="none" fill={ink} opacity=".13"/>
      <path d="M8 89C77 74 53 151 30 117S104 81 129 80M242 60c84 34 79-22 60-9s16 44 50 25" strokeDasharray="4 6" opacity=".52" strokeWidth="1.7"/>
      <path fill={gold} d="M45 26q0 14 12 15-12 1-12 16-1-14-12-16 11-2 12-15Zm266 68q0 12 10 13-10 1-10 13-1-11-11-13 10-2 11-13Z"/>
      <path d="m72 99-8 3m11 4-4 7m205-81 7-9m0 15 11-3"/>
      {name?scenes[name]:<Laptop>{prompt}</Laptop>}
    </svg>
  </div>;
}
