'use client';

import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import './terminal-intro.css';

const command='cat about.txt';
const name='Husnain.';
const bioIntro='I’m a BSCS student interested in cybersecurity. I explore web security and play CTFs with ';
const teamName='Fsociety pk';
const biography=bioIntro+teamName+'.';

export function TerminalIntro({playTypingKey,typingEnabled,stopTypingSounds}:{playTypingKey:()=>void;typingEnabled:boolean;stopTypingSounds:()=>void}){
  const [commandLength,setCommandLength]=useState(0);
  const [outputStarted,setOutputStarted]=useState(false);
  const [nameLength,setNameLength]=useState(0);
  const [bioLength,setBioLength]=useState(0);
  const typingSound=useRef(playTypingKey);
  const soundEnabled=useRef(typingEnabled);

  useEffect(()=>{typingSound.current=playTypingKey},[playTypingKey]);
  useLayoutEffect(()=>{
    soundEnabled.current=typingEnabled;
    if(!typingEnabled)stopTypingSounds();
  },[typingEnabled,stopTypingSounds]);
  useEffect(()=>{
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    let timer=0,alive=true,commandIndex=0,nameIndex=0,bioIndex=0;
    const finish=()=>{
      window.clearTimeout(timer);
      setCommandLength(command.length);setOutputStarted(true);
      setNameLength(name.length);setBioLength(biography.length);
    };
    if(motion.matches){finish();return}
    const typeBio=()=>{
      if(!alive)return;
      bioIndex++;setBioLength(bioIndex);if(soundEnabled.current)typingSound.current();
      if(bioIndex<biography.length)timer=window.setTimeout(typeBio,33);
    };
    const typeName=()=>{
      if(!alive)return;
      nameIndex++;setNameLength(nameIndex);if(soundEnabled.current)typingSound.current();
      if(nameIndex<name.length)timer=window.setTimeout(typeName,78);
      else timer=window.setTimeout(typeBio,190);
    };
    const startOutput=()=>{
      if(!alive)return;
      setOutputStarted(true);timer=window.setTimeout(typeName,140);
    };
    const typeCommand=()=>{
      if(!alive)return;
      commandIndex++;setCommandLength(commandIndex);if(soundEnabled.current)typingSound.current();
      if(commandIndex<command.length)timer=window.setTimeout(typeCommand,66);
      else timer=window.setTimeout(startOutput,360);
    };
    const onMotionChange=()=>{if(motion.matches)finish()};
    motion.addEventListener('change',onMotionChange);
    timer=window.setTimeout(typeCommand,250);
    return ()=>{alive=false;window.clearTimeout(timer);motion.removeEventListener('change',onMotionChange)};
  },[]);

  const typingBio=bioLength<biography.length;
  const currentName=nameLength<name.length?nameLength:-1;
  return <section className="desktop-intro" id="home" aria-label="Husnain Fiaz introduction">
    <div className="desk-copy">
      <span className="sr-only">The command cat about.txt displays Husnain’s introduction.</span>
      <p className="terminal-command" aria-hidden="true">
        <span className="terminal-user">sheriff@offsec</span><span className="terminal-separator">:</span><span className="terminal-path">~/portfolio</span><span className="terminal-prompt"> $ </span>
        <span className="terminal-command-text">{command.slice(0,commandLength)}</span>
        {!outputStarted&&<i className="terminal-caret"/>}
      </p>
      <div className="terminal-output" data-started={outputStarted}>
        <p className="desk-byline">Hi, I’m</p>
        <h1 className="terminal-name" data-typing={outputStarted&&currentName>=0}>
          {Array.from(name).map((character,index)=><i key={index} className={`terminal-name-char ${index<nameLength?'is-visible':index===currentName?'is-current':'is-pending'}${character==='.'?' is-period':''}`}>{character}</i>)}
        </h1>
        <p className="desk-role desktop-bio" data-typing={typingBio}>
          <span className="bio-copy">{bioIntro}<a className="bio-team" href="https://fsocietypk.tech">{teamName}</a>.</span>
          {typingBio&&<span className="bio-typing" aria-hidden="true">{bioIntro.slice(0,bioLength)}<span className="bio-team">{teamName.slice(0,Math.max(0,bioLength-bioIntro.length))}</span>{bioLength>bioIntro.length+teamName.length?'.':''}</span>}
        </p>
      </div>
    </div>
  </section>;
}
