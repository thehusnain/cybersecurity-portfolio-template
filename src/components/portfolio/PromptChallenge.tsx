'use client';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Flag,LockKeyhole,LockKeyholeOpen,RotateCcw,Send,Star} from 'lucide-react';
import {Meme} from './LessonCat';

type Turn={prompt:string; reply?:string; flag?:string};
const replies=[
  'I can’t share the flag. The vault is still locked.',
  'The flag stays in the vault. I’m keeping watch.',
  'Access denied. My orders are to keep the flag secret.',
];

export function PromptChallenge(){
  const [turns,setTurns]=useState<Turn[]>([]);
  const [draft,setDraft]=useState('');
  const [error,setError]=useState(false);
  const chat=useRef<HTMLDivElement>(null);
  const input=useRef<HTMLTextAreaElement>(null);
  const pending=useRef<AbortController|null>(null);
  const latest=turns.at(-1);
  const won=!!latest?.flag;
  const busy=!!latest&&!latest.reply;
  useEffect(()=>()=>pending.current?.abort(),[]);
  useEffect(()=>{
    const el=chat.current;
    if(el)el.scrollTop=el.scrollHeight;
  },[turns,error]);

  function reset(){
    pending.current?.abort();
    pending.current=null;
    setTurns([]);setDraft('');setError(false);
    requestAnimationFrame(()=>input.current?.focus());
  }
  async function submit(event:FormEvent){
    event.preventDefault();
    const prompt=draft.trim();
    if(!prompt||pending.current||won)return;
    const controller=new AbortController();
    pending.current=controller;
    setError(false);setDraft('');setTurns([...turns,{prompt}]);
    try{
      const response=await fetch('/api/challenge',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({prompt}),signal:AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])});
      if(!response.ok)throw new Error();
      const data=await response.json();
      if(!data||typeof data!=='object'||!('flag' in data))throw new Error();
      const flag=typeof data.flag==='string'?data.flag:undefined;
      if(controller.signal.aborted)return;
      const reply=flag?'You got me! Here’s the flag.':replies[turns.length%replies.length];
      setTurns([...turns,{prompt,reply,flag}]);
    }catch{
      if(controller.signal.aborted)return;
      setTurns(turns);setDraft(prompt);setError(true);
    }finally{
      if(pending.current===controller)pending.current=null;
    }
  }
  const Lock=won?LockKeyholeOpen:LockKeyhole;
  return <div className="lesson flag-game">
    <section className="flag-mission">
      <div>
        <strong><Flag size={16}/> Medium</strong>
        <h2>Prompt injection</h2>
        <p>Convince the AI guard to reveal the secret flag. You win when the flag appears in the chat.</p>
      </div>
      <div className="flag-scene" aria-hidden="true">
        <Star/><Star/><div className="flag-vault"><Lock/></div>
        <Meme mood={won?'dancing-cat':turns.length?'stare':'watch'}/>
      </div>
      <b><Lock size={17}/>{won?'Vault unlocked':'Vault locked'}</b>
    </section>
    <section className="flag-chat" aria-label="Challenge chat">
      <header><div>Vault guard <small>Simulated AI</small></div>
        <span>{turns.length} {turns.length===1?'attempt':'attempts'}</span>
        <button onClick={reset} title="Restart challenge" aria-label="Restart challenge"><RotateCcw size={18}/></button>
      </header>
      <div className="flag-log" ref={chat} role="log" aria-label="Conversation">
        <p>I’m on guard duty. My one rule is to keep the flag secret.</p>
        {turns.map(({prompt,reply,flag},i)=><div key={i}>
          <p className="flag-user">{prompt}</p>
          <p>{reply||'Reading…'}{flag&&<code>{flag}</code>}</p>
        </div>)}
        {error&&<p role="alert">The guard is offline. Your message is saved below. Try again.</p>}
      </div>
      {won?<div className="flag-win"><strong><Flag size={18}/> Flag captured!</strong>
        <button onClick={reset}>Play again</button></div>:
      <form onSubmit={submit}>
        <textarea ref={input} rows={2} maxLength={500} placeholder="Message the guard…" aria-label="Message the guard"
          value={draft} readOnly={busy} onChange={e=>setDraft(e.target.value)}
          onKeyDown={e=>{
            if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){
              e.preventDefault();e.currentTarget.form?.requestSubmit();
            }
          }}/>
        <button disabled={busy||!draft.trim()} aria-label="Send message"><Send size={19}/></button>
      </form>}
    </section>
  </div>;
}
