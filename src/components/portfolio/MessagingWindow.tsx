'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import {CatLoader} from './CatLoader';
import {Send} from 'lucide-react';
import Image from 'next/image';
import {CatReaction,catFolder,type Reaction} from './CatReaction';
import {greetingDelay} from './useDesktopSounds';
import './messaging-window.css';

type SentNote={body:string;sender:string;time:Date;replyTime:Date};
type Field='name'|'email'|'message';
type Feedback={cat:Reaction;text:string;field?:Field};
const deliveryError:Feedback={cat:'fight',text:'Still fighting the Wi-Fi. I can’t confirm delivery. Your draft is here if you want to retry.'};
const time=(date:Date)=>date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
function Avatar({guest=false}:{guest?:boolean}){
  return <span className="im-avatar" aria-hidden="true"><Image src={catFolder+(guest?'guest.jpeg':'host.jpeg')} width={48} height={48} alt="" unoptimized/></span>;
}

type StartGreeting=()=>void|(()=>void);

function Conversation({startGreeting,playMessageSent,name,email,onNameChange,onEmailChange}:{startGreeting:StartGreeting;playMessageSent:()=>void;name:string;email:string;onNameChange:(value:string)=>void;onEmailChange:(value:string)=>void}){
  const [typing,setTyping]=useState(true);
  useEffect(()=>{
    const stop=startGreeting();
    const timer=window.setTimeout(()=>setTyping(false),greetingDelay);
    return ()=>{clearTimeout(timer);stop?.()};
  },[startGreeting]);
  const [opened]=useState(()=>new Date());
  const [message,setMessage]=useState('');
  const [notes,setNotes]=useState<SentNote[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState<Feedback|null>(null);
  const submission=useRef<{content:string;id:string}|null>(null);
  const history=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(notes.length&&history.current)history.current.scrollTop=history.current.scrollHeight},[notes]);
  function fieldStatus(field:Field){
    const invalid=error?.field===field;
    return {'aria-invalid':invalid,'aria-describedby':invalid?'im-error':undefined};
  }
  async function send(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const body=message.trim();
    if(busy)return;
    const form=event.currentTarget;
    const emailInput=form.elements.namedItem('email') as HTMLInputElement;
    function flag(field:Field,cat:Reaction,text:string){
      setError({field,cat,text});
      (form.elements.namedItem(field) as HTMLElement).focus();
    }
    if(!name.trim())return flag('name','stare','I can’t call you “pspsps” forever. Add your name.');
    if(!email.trim())return flag('email','stare','Where should I send the reply? Leave an email address.');
    if(!emailInput.validity.valid||!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email.trim())){
      return flag('email','explain','A paw slipped. Try an address like cat@example.com.');
    }
    if(!body)return flag('message','stare','I see the envelope. Did you forget to put a message in it?');
    setBusy(true);setError(null);
    try{
      const content=JSON.stringify([name.trim(),email.trim(),body]);
      if(submission.current?.content!==content)submission.current={content,id:crypto.randomUUID()};
      const response=await fetch('/api/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name.trim(),email:email.trim(),message:body,requestId:submission.current.id}),signal:AbortSignal.timeout(75000)});
      if(response.status!==201){
        if(response.status===429)setError({cat:'stare',text:'Even my paws need a break. Try sending again in a minute.'});
        else if(response.status===400)setError({cat:'explain',text:'The inbox sent this one back. Check your name, email and message.'});
        else setError(deliveryError);
        return;
      }
      setNotes(previous=>[...previous,{body,sender:name.trim(),time:new Date(),replyTime:new Date()}]);setMessage('');submission.current=null;playMessageSent();
    }catch{setError(deliveryError)}
    finally{setBusy(false)}
  }
  return <>
    <div className="im-thread" ref={history} role="log" aria-label="Message history">
      <div className="im-row"><Avatar/><div><small>Husnain Fiaz · {time(opened)}</small>{typing?<span className="im-dots" role="img" aria-label="Typing"><i/><i/><i/></span>:<p>Hey! 👋 Drop me a message!</p>}</div></div>
      {notes.map((note,i)=><div className="im-message-pair" key={i}>
        <div className="im-row outgoing"><div><small>{note.sender} · {time(note.time)} · Delivered to inbox</small><p>{note.body}</p></div><Avatar guest/></div>
        <div className="im-row"><Avatar/><div><small>Husnain Fiaz · {time(note.replyTime)}</small><p className="im-receipt">
          {i===notes.length-1&&<CatReaction cat="dance"/>}
          <span>Got it! One victory dance, then I’ll get back to you.</span>
        </p></div></div>
      </div>)}
    </div>
    <form className="im-composer" noValidate onSubmit={send} onChange={event=>{
      if(error&&(!error.field||error.field===event.target.name))setError(null);
    }}>
      {error&&<div id="im-error" className="im-error" role="alert">
        <CatReaction cat={error.cat}/><span>{error.text}</span>
      </div>}
      <div className="im-identity">
        <input name="name" {...fieldStatus('name')} aria-label="Full name" placeholder="Full Name" autoComplete="name" required readOnly={busy} pattern=".*\S.*" maxLength={64} value={name} onChange={e=>onNameChange(e.target.value)}/>
        <input name="email" {...fieldStatus('email')} aria-label="Reply email" placeholder="Email" type="email" autoComplete="email" required readOnly={busy} maxLength={254} value={email} onChange={e=>onEmailChange(e.target.value)}/>
      </div>
      <div className="im-compose-row">
        <Avatar guest/>
        <div className="im-compose-box">
          <textarea name="message" {...fieldStatus('message')} aria-label="Your message" data-enter-sends placeholder="Type your message" maxLength={1000} required value={message} readOnly={busy}
            onChange={e=>setMessage(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit()}}}/>
          <button type="submit" disabled={busy} aria-label={busy?'Sending message':'Send message'} title="Send message"><Send size={20} strokeWidth={1.5} aria-hidden="true"/></button>
        </div>
      </div>
      {busy&&<CatLoader label="Sending message" compact/>}
    </form>
  </>;
}
export function MessagingWindow({startGreeting,playMessageSent}:{startGreeting:StartGreeting;playMessageSent:()=>void}){
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  return <Conversation startGreeting={startGreeting} playMessageSent={playMessageSent}
    name={name} email={email} onNameChange={setName} onEmailChange={setEmail}/>;
}
