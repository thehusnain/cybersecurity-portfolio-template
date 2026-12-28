'use client';
import {useEffect,useRef,useState} from 'react';
import Image from 'next/image';
import {FcLinux} from 'react-icons/fc';
import {CatReaction,catFolder} from './CatReaction';

const about='Husnain Fiaz · BSCS undergraduate · Web security and red teaming';
const unknown='Command not found. Type help to see available commands.';
const shortcuts=['help','whoami','projects','ctf','map','meow','clear'];
const commands=[...shortcuts,'ls','pwd','uname','cat about.txt','echo','history','neofetch'];
const meows=['A flawless command. Take a victory lap.','You have my full attention. For now.','You called? I was debugging the mouse.'];
const help='Explore   whoami  projects  ctf  map  meow  neofetch\nShell     ls  pwd  cat about.txt  uname  echo  history  clear\nUse ↑ and ↓ for history, or Tab to finish a command.';
type Entry={command:string;output:string;reaction?:'watch'|'repeat'|'dance'};

export function Terminal({visit}:{visit:(id:'projects'|'ctfs'|'map')=>void}){
  const [ready,setReady]=useState(false);
  const [lines,setLines]=useState<Entry[]>([]);
  const [command,setCommand]=useState('');
  const history=useRef<string[]>([]);
  const cursor=useRef(0);
  const draft=useRef('');
  const input=useRef<HTMLInputElement>(null);
  const log=useRef<HTMLDivElement>(null);
  const [showInfo,setShowInfo]=useState(true);
  const completion=command?commands.find(c=>c.startsWith(command.toLowerCase())&&c!==command.toLowerCase()):undefined;

  useEffect(()=>{
    if(ready){
      if(matchMedia('(pointer:fine)').matches)input.current?.focus({preventScroll:true});
      return;
    }
    const timer=setTimeout(()=>setReady(true),matchMedia('(prefers-reduced-motion:reduce)').matches?2300:4550);
    return ()=>clearTimeout(timer);
  },[ready]);

  useEffect(()=>{
    if(log.current)log.current.scrollTop=log.current.scrollHeight;
  },[lines]);

  function run(value:string){
    const text=value.trim();
    const cmd=text.toLowerCase();
    setCommand('');
    input.current?.focus();
    if(!cmd)return;
    history.current=[...history.current.slice(-49),text];
    cursor.current=history.current.length;
    draft.current='';
    if(cmd==='clear'){setShowInfo(false);setLines([]);return}
    if(cmd==='projects'||cmd==='map')return visit(cmd);
    if(cmd==='ctf')return visit('ctfs');
    let output:string;
    let reaction:Entry['reaction'];
    switch(cmd){
      case 'neofetch':setShowInfo(true);setLines([]);return;
      case 'meow':
        reaction='dance';
        window.dispatchEvent(new Event('portfolio:cat-meow'));
        output=meows[(history.current.filter(c=>c.toLowerCase()==='meow').length-1)%meows.length];
        break;
      case 'help':output=help;break;
      case 'whoami':case 'cat about.txt':output=about;break;
      case 'ls':output='about.txt   projects/   ctf/   map/';break;
      case 'pwd':output='/home/visitor';break;
      case 'uname':case 'uname -a':output='Linux · Husnain’s portfolio shell (simulation)';break;
      case 'history':output=history.current.map((line,i)=>`${i+1}  ${line}`).join('\n');break;
      case 'echo':output='';break;
      default:
        if(cmd.startsWith('echo '))output=text.slice(5);
        else{
          // History already contains this attempt. Only tease a repeated command.
          const repeated=history.current.at(-2)?.toLowerCase()===cmd;
          const thirdAttempt=repeated&&history.current.at(-3)?.toLowerCase()===cmd;
          reaction=thirdAttempt?'repeat':'watch';
          const suggestion=commands.find(item=>item.startsWith(cmd));
          output=suggestion?'Did you mean '+suggestion+'? Press Tab to complete a command.':
            repeated?'Still no match. Type help or choose a shortcut below.':unknown;
        }
    }
    setLines(old=>[...old.slice(-29),{command:text,output,reaction}]);
  }

  return <div className="toy-terminal">
    {!ready?<div className="linux-welcome" role="status" tabIndex={-1}>
      <header className="boot-header"><FcLinux size={27}/> Husnain OS <span>tty1</span></header>
      <div className="shell-scene">
        <figure>
          <Image src="/assets/desktop/journal/linuxlab.jpeg" alt="Kitten typing at a tiny computer" width={240} height={220} unoptimized priority/>
          <figcaption>On keyboard duty</figcaption>
          <svg viewBox="0 0 230 210" fill="none" stroke="#19374b" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
            <path d="M14 28L4 19M22 19L18 5M9 38L1 36"/>
            <path d="M204 123Q207 142 219 144Q207 148 204 165Q201 146 189 144Q202 143 204 123ZM218 99Q220 109 227 110Q220 111 218 121Q216 111 209 110Q216 109 218 99Z" fill="#ffd067"/>
          </svg>
        </figure>
        <div className="boot-title">
          <h2>Welcome to <span>Linux</span></h2>
          <p>No menus. No mouse.<br/>Just the command line.</p>
          <div className="boot-prompt" aria-hidden="true"><b>$</b> start shell<i/></div>
        </div>
      </div>
      <div className="boot-line" aria-hidden="true"/>
    </div>:<>
      <div className="shell-scroll" ref={log}>
        {showInfo&&<div className="shell-info">
          <FcLinux aria-hidden="true"/>
          <div><strong>visitor@husnain</strong>
            <p><b>OS</b> Linux · Portfolio edition</p>
            <p><b>Shell</b> Bash simulator</p>
            <p><b>Guide</b> Type <strong>help</strong> or try <strong>meow</strong></p>
            <span aria-hidden="true" className="shell-swatches"/>
          </div>
        </div>}
        <div role="log" aria-label="Command history">
          {lines.map(({command,output,reaction},i)=><div key={i} className="shell-line">
            <div><strong>$ </strong>{command}</div>
            {reaction&&i===lines.length-1?
              <div className="terminal-mistake">
                {reaction==='repeat'?
                  <Image className="shell-hint-cat" src={catFolder+'dropped-this.jpeg'} width={736} height={801}
                    alt="A cat offering a brain and saying “Hey, you dropped this.”" unoptimized loading="eager"/>:
                  <CatReaction cat={reaction}/>}
                <span>{output}</span>
              </div>:<div>{output}</div>}
          </div>)}
        </div>
        <form onSubmit={e=>{e.preventDefault();run(command)}}>
          <label htmlFor="toy-command">visitor<span>@husnain</span>:~$</label>
          <span className="shell-prompt">
            {completion&&<span aria-hidden="true">{command+completion.slice(command.length)}</span>}
            <input id="toy-command" ref={input} aria-label="Terminal command" autoComplete="off" autoCapitalize="off" spellCheck={false}
              value={command} maxLength={120} onChange={e=>setCommand(e.target.value)} onKeyDown={e=>{
                if(e.key==='Tab'&&!e.shiftKey&&completion){e.preventDefault();setCommand(completion)}
                if(e.ctrlKey&&e.key==='l'){e.preventDefault();run('clear')}
                if(e.ctrlKey&&e.key==='c'&&e.currentTarget.selectionStart===e.currentTarget.selectionEnd){e.preventDefault();setCommand('')}
                if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
                e.preventDefault();
                if(cursor.current===history.current.length)draft.current=command;
                cursor.current=Math.max(0,Math.min(history.current.length,cursor.current+(e.key==='ArrowUp'?-1:1)));
                setCommand(history.current[cursor.current]??draft.current);
              }}/>
          </span>
          <button>Run</button>
        </form>
      </div>
      <div className="prompt-keys">{shortcuts.map(key=><button key={key} onClick={()=>run(key)}>{key}</button>)}</div>
    </>}
  </div>;
}
