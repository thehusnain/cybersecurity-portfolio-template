'use client';
import {useState} from 'react';

export function LeaveMessage(){
  const [name,setName]=useState(''),[message,setMessage]=useState(''),[status,setStatus]=useState(''),[sending,setSending]=useState(false);
  return <form className="leave-note" onSubmit={async e=>{
    e.preventDefault();if(!message.trim()||sending)return;setSending(true);setStatus('');
    try{const res=await fetch('/api/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,message}),signal:AbortSignal.timeout(75000)});
      if(res.ok){setMessage('');setStatus('Your note is in Husnain’s inbox.')}
      else setStatus(res.status===429?'The inbox is busy. Try again in a minute.':'The inbox is unavailable. You can email Husnain below.');
    }catch{setStatus('Couldn’t confirm delivery. You can email Husnain below.')}finally{setSending(false)}
  }}><label>Your name <small>(optional)</small><input maxLength={64} value={name} onChange={e=>setName(e.target.value)} autoComplete="given-name"/></label><label>Private message<textarea required rows={3} maxLength={1000} value={message} onChange={e=>setMessage(e.target.value)}/></label><button disabled={sending||!message.trim()}>{sending?'Saving…':'Leave a message ↗'}</button><output aria-live="polite">{status}</output></form>
}

