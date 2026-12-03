'use client';

import {useEffect,useRef,useState,type FormEvent} from 'react';
import {Send} from 'lucide-react';
import {Dialog,DialogContent,DialogDescription,DialogTitle} from '@/components/ui/dialog';
import {DeskTitle} from './DeskApps';
import {PixelMask} from './FieldBookCover';
import {greetingDelay} from './useDesktopSounds';
import './messaging-window.css';

type SentNote={body:string;sender:string;time:Date};
const time=(date:Date)=>date.toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
function HostAvatar(){
  return <span className="im-avatar" aria-hidden="true"><PixelMask/></span>;
}

type StartGreeting=()=>void|(()=>void);

function Conversation({startGreeting}:{startGreeting:StartGreeting}){
  const [typing,setTyping]=useState(true);
  useEffect(()=>{
    const stop=startGreeting();
    const timer=window.setTimeout(()=>setTyping(false),greetingDelay);
    return ()=>{clearTimeout(timer);stop?.()};
  },[startGreeting]);
  const [opened]=useState(()=>new Date());
  const [name,setName]=useState(''),[email,setEmail]=useState(''),[message,setMessage]=useState('');
  const [notes,setNotes]=useState<SentNote[]>([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const history=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(notes.length&&history.current)history.current.scrollTop=history.current.scrollHeight},[notes]);
  async function send(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const body=message.trim();
    if(!body||busy)return;
    setBusy(true);setError('');
    try{
      const response=await fetch('/api/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name.trim(),email:email.trim(),message:body}),signal:AbortSignal.timeout(75000)});
      if(!response.ok){
        setError(response.status===429?'The inbox is busy. Try again in a minute.':response.status===400?'Check your email and message.':'The inbox is unavailable. Try again later.');
        return;
      }
      setNotes(previous=>[...previous,{body,sender:name.trim()||'You',time:new Date()}]);setMessage('');
    }catch{setError('Delivery could not be confirmed. Your draft is still here.')}
    finally{setBusy(false)}
  }
  return <>
    <div className="im-thread" ref={history} role="log" aria-label="Message history">
      <div className="im-row"><HostAvatar/><div><small>Husnain Fiaz · {time(opened)}</small>{typing?<p className="im-typing"><span>Husnain Fiaz is typing</span><span className="im-dots" aria-hidden="true"><i/><i/><i/></span></p>:<p>Hey! 👋 Drop me a message!</p>}</div></div>
      {notes.map((note,i)=><div className="im-row outgoing" key={i}><div><small>{note.sender} · {time(note.time)} · Delivered</small><p>{note.body}</p></div></div>)}
    </div>
    <form className="im-composer" onSubmit={send}>
      <div className="im-identity"><input aria-label="Full name (optional)" placeholder="Full name" autoComplete="name" maxLength={64} value={name} onChange={e=>setName(e.target.value)}/><input type="email" aria-label="Email (optional)" placeholder="Email" autoComplete="email" maxLength={254} value={email} onChange={e=>setEmail(e.target.value)}/></div>
      <div className="im-input-row"><span className="im-avatar guest" aria-hidden="true"/><div className="im-compose-box"><textarea data-enter-sends aria-label="Private message" placeholder="Type your message" maxLength={1000} required value={message} readOnly={busy} onChange={e=>setMessage(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit()}}}/><button type="submit" disabled={busy||!message.trim()} aria-label={busy?'Sending message':'Send message'} title="Send message"><Send size={20} strokeWidth={1.6}/></button></div></div>
      {error&&<p className="im-error" role="alert">{error}</p>}
    </form>
  </>;
}
export function MessagingWindow({open,onClose,restoreFocus,startGreeting}:{open:boolean;startGreeting:StartGreeting;onClose:()=>void;restoreFocus:()=>void}){
  return <Dialog open={open} onOpenChange={next=>{if(!next)onClose()}}><DialogContent className="im-window" onCloseAutoFocus={e=>{e.preventDefault();restoreFocus()}}>
    <DialogTitle className="im-title"><DeskTitle><HostAvatar/><span>Husnain Fiaz</span></DeskTitle></DialogTitle>
    <DialogDescription className="sr-only">Send a private note to Husnain Fiaz. Your name and reply email are optional.</DialogDescription>
    {open&&<Conversation startGreeting={startGreeting}/>}
  </DialogContent></Dialog>
}
