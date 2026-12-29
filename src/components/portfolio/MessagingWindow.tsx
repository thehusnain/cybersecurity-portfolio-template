'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import {isReplyEmail} from '@/lib/reply-email';
import {Send} from 'lucide-react';
import Image from 'next/image';
import {CatReaction,catFolder,ownerAvatar,type Reaction} from './CatReaction';
import {greetingDelay} from './useDesktopSounds';
import './messaging-window.css';

const replies={
  dance:{cat:'dance',text:'Message delivered! Cue the tiny victory dance.'},
  corrected:{cat:'victory',text:'That did it! Your message is in my inbox. High paw!'},
  retry:{cat:'victory',text:'It went through! I knew we had another life left.'},
  sent:{cat:null,text:'Got that one too. I’m all ears!'}
} satisfies Record<string,{cat:Reaction|null;text:string}>;
type Receipt=keyof typeof replies;
type SentNote={body:string;sender:string;time:Date;receipt:Receipt};
function ReceiptMessage({receipt}:{receipt:Receipt}){
  const {cat,text}=replies[receipt];
  return <p className="im-receipt">{cat&&<CatReaction cat={cat}/>}<span>{text}</span></p>;
}
type Field='name'|'email'|'message';
type Feedback={cat:Reaction;text:string;field?:Field};
const deliveryError:Feedback={cat:'fight',text:'I’m wrestling with the inbox. I couldn’t confirm delivery. Your draft is safe here. Try again.'};
const time=(date:Date)=>date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
function Avatar({guest=false}:{guest?:boolean}){
  return <span className="im-avatar" aria-hidden="true"><Image src={guest?catFolder+'user-message-pfp.jpeg':ownerAvatar} width={48} height={48} alt="" unoptimized/></span>;
}

type StartGreeting=()=>void|(()=>void);

function Conversation({startGreeting,playMessageSent,name,email,onNameChange,onEmailChange}:{startGreeting:StartGreeting;playMessageSent:()=>void;name:string;email:string;onNameChange:(value:string)=>void;onEmailChange:(value:string)=>void}){
  const [typing,setTyping]=useState(true);
  const warmed=useRef(false);
  useEffect(()=>{
    if(warmed.current)return;
    warmed.current=true;
    void fetch('/api/messages',{method:'HEAD',cache:'no-store'}).catch(()=>{});
  },[]);
  useEffect(()=>{
    const stop=startGreeting();
    const timer=window.setTimeout(()=>setTyping(false),greetingDelay);
    return ()=>{clearTimeout(timer);stop?.()};
  },[startGreeting]);
  const [opened]=useState(()=>new Date());
  const [message,setMessage]=useState('');
  const [notes,setNotes]=useState<SentNote[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState<Feedback|null>(null);
  const submission=useRef<{content:string;id:string}|null>(null);
  const recovery=useRef<'corrected'|'retry'|null>(null);
  const sending=useRef(false);
  const lastSent=useRef(-Infinity);
  const history=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(history.current)history.current.scrollTop=history.current.scrollHeight},[notes,busy]);
  function fieldStatus(field:Field){
    const invalid=error?.field===field;
    return {'aria-invalid':invalid,'aria-describedby':invalid?'im-error':undefined};
  }
  async function send(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const body=message.trim();
    if(sending.current||(!body&&performance.now()-lastSent.current<750))return;
    const form=event.currentTarget;
    const emailInput=form.elements.namedItem('email') as HTMLInputElement;
    function flag(field:Field,cat:Reaction,text:string){
      recovery.current='corrected';
      setError({field,cat,text});
      (form.elements.namedItem(field) as HTMLElement).focus();
    }
    if(!name.trim())return flag('name','watch','I can’t call you “pspsps” forever. Add your name.');
    if(!email.trim())return flag('email','panic','My carrier pigeon quit. Add your email so I can reply.');
    if(!emailInput.validity.valid||!isReplyEmail(email.trim())){
      return flag('email','watch','That address made my whiskers twitch. Enter a valid email where I can reply.');
    }
    if(!body)return flag('message','panic','I even checked under the sofa. Still no message! Type one below.');
    sending.current=true;setBusy(true);setError(null);
    try{
      const content=JSON.stringify([name.trim(),email.trim(),body]);
      if(submission.current?.content!==content)submission.current={content,id:crypto.randomUUID()};
      const response=await fetch('/api/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name.trim(),email:email.trim(),message:body,requestId:submission.current.id}),signal:AbortSignal.timeout(75000)});
      if(response.status!==201){
        recovery.current=response.status===400?'corrected':'retry';
        const problem:unknown=response.status===400?await response.json().catch(()=>null):null;
        if(problem&&typeof problem==='object'&&'error' in problem&&problem.error==='invalid_email'){
          return flag('email','watch','I lost the trail after the @. Check the domain in your email address.');
        }
        if(response.status===429)setError({cat:'panic',text:'My paws can’t type that fast! Wait a minute before sending another message.'});
        else if(response.status===400)setError({cat:'watch',text:'Did a paw slip? Check your name, email and message, then try again.'});
        else setError(deliveryError);
        return;
      }
    }catch{
      recovery.current='retry';
      setError(deliveryError);
      return;
    }finally{
      sending.current=false;
      setBusy(false);
    }
    const receipt=recovery.current??(notes.length?'sent':'dance');
    const note={body,sender:name.trim(),time:new Date(),receipt} satisfies SentNote;
    setNotes(previous=>[...previous,note]);
    lastSent.current=performance.now();
    recovery.current=null;
    submission.current=null;
    setMessage('');
    playMessageSent();
  }
  return <>
    <div className="im-thread" ref={history} role="log" aria-label="Message history">
      <div className="im-row"><Avatar/><div><small>Husnain Fiaz · {time(opened)}</small>{typing?<span className="im-dots" role="img" aria-label="Typing"><i/><i/><i/></span>:<p>Hey! 👋 Drop me a message!</p>}</div></div>
      {notes.map((note,i)=><div className="im-message-pair" key={i}>
        <div className="im-row outgoing"><div><small>{note.sender} · {time(note.time)} · Delivered</small><p>{note.body}</p></div><Avatar guest/></div>
        <div className="im-row"><Avatar/><div><small>Husnain Fiaz · {time(note.time)}</small><ReceiptMessage receipt={note.receipt}/></div></div>
      </div>)}
      {busy&&<div className="im-row outgoing im-pending">
        <div><small role="status">{name.trim()} · Sending…</small><p>{message.trim()}</p></div><Avatar guest/>
      </div>}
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
          <textarea name="message" {...fieldStatus('message')} aria-label="Your message" data-enter-sends placeholder="Type your message" maxLength={1000} required value={busy?'':message} readOnly={busy}
            onChange={e=>setMessage(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit()}}}/>
          <button type="submit" disabled={busy} aria-label={busy?'Sending message':'Send message'} title="Send message"><Send size={20} strokeWidth={1.5} aria-hidden="true"/></button>
        </div>
      </div>
    </form>
  </>;
}
export function MessagingWindow({startGreeting,playMessageSent}:{startGreeting:StartGreeting;playMessageSent:()=>void}){
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  return <Conversation startGreeting={startGreeting} playMessageSent={playMessageSent}
    name={name} email={email} onNameChange={setName} onEmailChange={setEmail}/>;
}
