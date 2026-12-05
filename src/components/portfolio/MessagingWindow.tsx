'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Send} from 'lucide-react';
import {Dialog,DialogContent,DialogDescription,DialogTitle} from '@/components/ui/dialog';
import {DeskTitle} from './DeskApps';
import Image from 'next/image';
import hostPortrait from '@/assets/portraits/message-avatar.png';
import {greetingDelay} from './useDesktopSounds';
import './messaging-window.css';

type SentNote={body:string;sender:string;time:Date;replyTime:Date};
const acknowledgement='Thank you for reaching out. I’ve received your message and will get back to you as soon as possible.';
const time=(date:Date)=>date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
function HostAvatar(){
  return <span className="im-avatar im-host" aria-hidden="true"><Image src={hostPortrait} alt="" unoptimized/></span>;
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
  const [notes,setNotes]=useState<SentNote[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const submission=useRef<{content:string;id:string}|null>(null);
  const history=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(notes.length&&history.current)history.current.scrollTop=history.current.scrollHeight},[notes]);
  async function send(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const body=message.trim();
    if(busy)return;
    if(!name.trim()||!body){setError('Enter your name and a message.');return}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){setError('Enter a valid reply email.');return}
    setBusy(true);setError('');
    try{
      const content=JSON.stringify([name.trim(),email.trim(),body]);
      if(submission.current?.content!==content)submission.current={content,id:crypto.randomUUID()};
      const response=await fetch('/api/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name.trim(),email:email.trim(),message:body,requestId:submission.current.id}),signal:AbortSignal.timeout(75000)});
      if(response.status!==201){
        setError(response.status===429?'Too many messages. Try again in a minute.':response.status===400?'Check your name, email, and message.':'Your message could not be saved. Your draft is still here.');
        return;
      }
      setNotes(previous=>[...previous,{body,sender:name.trim(),time:new Date(),replyTime:new Date()}]);setMessage('');submission.current=null;playMessageSent();
    }catch{setError('Delivery could not be confirmed. Your draft is still here.')}
    finally{setBusy(false)}
  }
  return <>
    <div className="im-thread" ref={history} role="log" aria-label="Message history">
      <div className="im-row"><HostAvatar/><div><small>Husnain Fiaz · {time(opened)}</small>{typing?<span className="im-dots" role="img" aria-label="Typing"><i/><i/><i/></span>:<p>Hey! 👋 Drop me a message!</p>}</div></div>
      {notes.map((note,i)=><div className="im-message-pair" key={i}>
        <div className="im-row outgoing"><div><small>{note.sender} · {time(note.time)} · Delivered to inbox</small><p>{note.body}</p></div></div>
        <div className="im-row"><HostAvatar/><div><small>Husnain Fiaz · {time(note.replyTime)}</small><p>{acknowledgement}</p></div></div>
      </div>)}
    </div>
    <form className="im-composer" onSubmit={send}>
      <div className="im-identity">
        <input name="name" aria-label="Full name" placeholder="Full Name" autoComplete="name" required readOnly={busy} pattern=".*\S.*" maxLength={64} value={name} onChange={e=>onNameChange(e.target.value)}/>
        <input name="email" aria-label="Reply email" placeholder="Email" type="email" autoComplete="email" required readOnly={busy} maxLength={254} value={email} onChange={e=>onEmailChange(e.target.value)}/>
      </div>
      <div className="im-compose-row">
        <span className="im-avatar im-guest" aria-hidden="true"><Image src="/assets/desktop/chat-guest.png" width={64} height={64} alt="" unoptimized/></span>
        <div className="im-compose-box">
          <textarea name="message" aria-label="Your message" data-enter-sends placeholder="Type your message" maxLength={1000} required value={message} readOnly={busy}
            onChange={e=>setMessage(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit()}}}/>
          <button type="submit" disabled={busy} aria-label={busy?'Sending message':'Send message'} title="Send message"><Send size={20} strokeWidth={1.5} aria-hidden="true"/></button>
        </div>
      </div>
      {error&&<p className="im-error" role="alert">{error}</p>}
    </form>
  </>;
}
export function MessagingWindow({open,onClose,restoreFocus,startGreeting,playMessageSent}:{open:boolean;startGreeting:StartGreeting;playMessageSent:()=>void;onClose:()=>void;restoreFocus:()=>void}){
  const [name,setName]=useState('');
  const [email,setEmail]=useState('');
  return <Dialog open={open} onOpenChange={next=>{if(!next)onClose()}}><DialogContent className="im-window" onCloseAutoFocus={e=>{e.preventDefault();restoreFocus()}}>
    <DialogTitle className="im-title"><DeskTitle><HostAvatar/><span>Husnain Fiaz</span></DeskTitle></DialogTitle>
    <DialogDescription className="sr-only">Send a private note to Husnain Fiaz. Enter your name, reply email, and message.</DialogDescription>
    {open&&<Conversation startGreeting={startGreeting} playMessageSent={playMessageSent} name={name} email={email} onNameChange={setName} onEmailChange={setEmail}/>}
  </DialogContent></Dialog>
}
