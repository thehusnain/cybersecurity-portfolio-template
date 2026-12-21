'use client';

import Image from 'next/image';
import {CatReaction} from './CatReaction';
import {useEffect,useRef,useState} from 'react';
import {ArrowRightLeft,Mail,Check,Copy,Eye,EyeOff,KeyRound,LockKeyhole,WandSparkles} from 'lucide-react';
import './message-cipher.css';

type Algorithm='aes-gcm'|'base64'|'rot13'|'caesar';
type Mode='encrypt'|'decrypt';
type Feedback={kind:'success'|'error';text:string};

const prefix='CIPHERLAB:AES-GCM:v1:';
const encoder=new TextEncoder();
const decoder=new TextDecoder('utf-8',{fatal:true});

function bytesToBase64(bytes:Uint8Array){
  let binary='';
  for(let offset=0;offset<bytes.length;offset+=0x8000)binary+=String.fromCharCode(...bytes.subarray(offset,offset+0x8000));
  return btoa(binary);
}
function base64ToBytes(value:string){
  const binary=atob(value.replace(/\s/g,''));
  return Uint8Array.from(binary,char=>char.charCodeAt(0));
}
function joinBytes(...parts:Uint8Array[]){
  const joined=new Uint8Array(parts.reduce((size,part)=>size+part.length,0));
  let offset=0;
  for(const part of parts){joined.set(part,offset);offset+=part.length}
  return joined;
}
async function deriveKey(passphrase:string,salt:Uint8Array){
  const api=globalThis.crypto;
  if(!api?.subtle)throw new Error('AES-GCM needs a secure browser context, such as HTTPS or localhost.');
  const material=await api.subtle.importKey('raw',encoder.encode(passphrase),'PBKDF2',false,['deriveKey']);
  const safeSalt=new Uint8Array(salt.length);
  safeSalt.set(salt);
  return api.subtle.deriveKey({name:'PBKDF2',salt:safeSalt,iterations:210_000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function aesGcm(value:string,passphrase:string,mode:Mode){
  const api=globalThis.crypto;
  if(!api?.subtle)throw new Error('AES-GCM needs a secure browser context, such as HTTPS or localhost.');
  if(!passphrase)throw new Error('Add a passphrase to use AES-GCM.');
  if(mode==='encrypt'){
    const salt=api.getRandomValues(new Uint8Array(16));
    const iv=api.getRandomValues(new Uint8Array(12));
    const key=await deriveKey(passphrase,salt);
    const encrypted=new Uint8Array(await api.subtle.encrypt({name:'AES-GCM',iv},key,encoder.encode(value)));
    return prefix+bytesToBase64(joinBytes(salt,iv,encrypted));
  }
  if(!value.trim().startsWith(prefix))throw new Error('This is not a Cipher Lab AES-GCM message.');
  const packed=base64ToBytes(value.trim().slice(prefix.length));
  if(packed.length<44)throw new Error('The encrypted message is incomplete.');
  const salt=packed.subarray(0,16),iv=packed.subarray(16,28),ciphertext=packed.subarray(28);
  const key=await deriveKey(passphrase,salt);
  const decrypted=await api.subtle.decrypt({name:'AES-GCM',iv},key,ciphertext);
  try{return decoder.decode(decrypted)}catch{throw new Error('The decrypted data is not valid UTF-8 text.')}
}
function textToBase64(value:string){return bytesToBase64(encoder.encode(value))}
function base64ToText(value:string){
  try{return decoder.decode(base64ToBytes(value))}
  catch{throw new Error('Could not decode that Base64 text. Check the input and try again.')}
}
function rotateLetters(value:string,amount:number){
  return Array.from(value,char=>{
    const code=char.codePointAt(0)??0;
    if(code>=65&&code<=90)return String.fromCharCode(65+((code-65+amount)%26+26)%26);
    if(code>=97&&code<=122)return String.fromCharCode(97+((code-97+amount)%26+26)%26);
    return char;
  }).join('');
}
async function transform(value:string,algorithm:Algorithm,mode:Mode,passphrase:string,shift:number){
  if(algorithm==='aes-gcm')return aesGcm(value,passphrase,mode);
  if(algorithm==='base64')return mode==='encrypt'?textToBase64(value):base64ToText(value);
  if(algorithm==='rot13')return rotateLetters(value,13);
  return rotateLetters(value,mode==='encrypt'?shift:-shift);
}

const actionName=(algorithm:Algorithm,mode:Mode)=>algorithm==='base64'?(mode==='encrypt'?'Encode':'Decode'):(mode==='encrypt'?'Encrypt':'Decrypt');

const dispatches=[
  'THE RED DOT IS A DECOY. FOLLOW THE TUNA.',
  'I WALKED ON THE KEYBOARD. YOU ARE WELCOME.',
  'THE DOG KNOWS TOO MUCH. MOVE THE BISCUITS.',
  'MEET ME AT THE FRIDGE. BRING A CAN OPENER.',
  'THE BOX IS EMPTY. I AM KEEPING IT.'
];

export function MessageCipher(){
  const workbench=useRef<HTMLElement>(null);
  const [algorithm,setAlgorithm]=useState<Algorithm>('aes-gcm');
  const [mode,setMode]=useState<Mode>('encrypt');
  const [message,setMessage]=useState('');
  const [passphrase,setPassphrase]=useState('');
  const [showPassphrase,setShowPassphrase]=useState(false);
  const [shift,setShift]=useState(5);
  const [output,setOutput]=useState('');
  const [busy,setBusy]=useState(false);
  const [feedback,setFeedback]=useState<Feedback|null>(null);
  const [dispatch,setDispatch]=useState(0);
  const [mailOpen,setMailOpen]=useState(false);
  const isMail=mailOpen&&algorithm==='caesar'&&mode==='decrypt';
  const hasDraft=!mailOpen&&!!message;
  const delivered=isMail&&output===dispatches[(dispatch-1)%dispatches.length];
  useEffect(()=>{
    const panel=workbench.current;
    if(panel&&output)panel.scrollTop=panel.scrollHeight;
  },[output]);
  function intercept(){
    const nextShift=3+(dispatch*4)%22;
    setAlgorithm('caesar');setShift(nextShift);setMode('decrypt');
    setMessage(rotateLetters(dispatches[dispatch%dispatches.length],nextShift));
    setOutput('');setFeedback(null);setMailOpen(true);setDispatch(dispatch+1);
  }
  function compose(){
    setMailOpen(false);setMode('encrypt');setAlgorithm('aes-gcm');
    setMessage('');setOutput('');setFeedback(null);
  }
  const action=actionName(algorithm,mode);
  const actionProgress=algorithm==='base64'?(mode==='encrypt'?'Encoding':'Decoding'):(mode==='encrypt'?'Encrypting':'Decrypting');
  const sourceLabel=algorithm==='base64'?(mode==='encrypt'?'Source text':'Encoded text'):(mode==='encrypt'?'Message':'Ciphertext');
  const outputLabel=algorithm==='base64'?(mode==='encrypt'?'Encoded output':'Decoded output'):(mode==='encrypt'?'Encrypted output':'Decrypted output');

  async function run(){
    if(!message){setFeedback({kind:'error',text:'Add a message first.'});return}
    setBusy(true);setOutput('');setFeedback(null);
    try{
      const [result]=await Promise.all([
        transform(message,algorithm,mode,passphrase,shift),
        new Promise<void>(resolve=>window.setTimeout(resolve,560))
      ]);
      setOutput(result);
      setFeedback({kind:'success',text:`${action} complete · handled locally`});
    }catch(error){
      const text=algorithm==='aes-gcm'&&mode==='decrypt'&&error instanceof DOMException&&error.name==='OperationError'
        ?'Unlock failed. Check the passphrase and encrypted message.'
        :error instanceof Error?error.message:'This message could not be processed.';
      setFeedback({kind:'error',text});
    }finally{setBusy(false)}
  }
  async function copyResult(){
    try{await navigator.clipboard.writeText(output);setFeedback({kind:'success',text:'Result copied to clipboard.'})}
    catch{setFeedback({kind:'error',text:'Clipboard access is unavailable in this browser.'})}
  }
  function useResult(){
    setMailOpen(false);setMessage(output);setOutput('');setMode(mode==='encrypt'?'decrypt':'encrypt');setFeedback(null);
  }
  function changeAlgorithm(next:Algorithm){setMailOpen(false);setAlgorithm(next);setOutput('');setFeedback(null)}

  return <section ref={workbench} className="cipher-workbench" aria-label="Message encryption and encoding tool">
    <header className="cipher-topbar">
      <div className="cipher-identity">
        <span className="cipher-stamp" key={dispatch}>
          <Image src="/assets/desktop/journal/keyboard-cat.jpeg" width={72} height={72} unoptimized alt="Kitten typing at a keyboard"/>
        </span>
        <div><h2>{isMail?'Cat mail · '+String((dispatch-1)%dispatches.length+1).padStart(2,'0'):'The cat post office'}</h2>
          <p>{delivered?'Read it before the dog does.':isMail?'A coded note just arrived. Press Decrypt message.':hasDraft?'Clear your message to open cat mail.':'Open a secret note from the cat or write your own.'}</p>
        </div>
      </div>
      <button type="button" className="cipher-intercept" disabled={busy||hasDraft} onClick={delivered?compose:intercept}><Mail size={18}/>{delivered?'Write my own':isMail?'Next note':'Open cat mail'}</button>
    </header>

    <div className="cipher-controls">
      <div className="cipher-mode" role="group" aria-label="Choose an action">
        {(['encrypt','decrypt'] as const).map(choice=><button key={choice} type="button" disabled={busy} aria-pressed={mode===choice} onClick={()=>{setMode(choice);setOutput('');setFeedback(null)}}>{actionName(algorithm,choice)}</button>)}
      </div>
      <label className="cipher-recipe" htmlFor="cipher-recipe">
        <span>METHOD</span><select id="cipher-recipe" disabled={busy} value={algorithm} onChange={event=>changeAlgorithm(event.target.value as Algorithm)}>
          <option value="aes-gcm">AES-GCM · authenticated</option>
          <option value="base64">Base64 · text encoding</option>
          <option value="rot13">ROT13 · letter shift</option>
          <option value="caesar">Caesar · custom shift</option>
        </select>
      </label>
      {algorithm==='aes-gcm'&&<label className="cipher-secret" htmlFor="cipher-passphrase">
        <span>KEY PHRASE</span><div><KeyRound size={15}/><input id="cipher-passphrase" disabled={busy} type={showPassphrase?'text':'password'} autoComplete="off" spellCheck={false} value={passphrase} onChange={event=>{setPassphrase(event.target.value);setOutput('');setFeedback(null)}} placeholder="Enter a private passphrase"/><button type="button" disabled={busy} aria-label={showPassphrase?'Hide passphrase':'Show passphrase'} onClick={()=>setShowPassphrase(!showPassphrase)}>{showPassphrase?<EyeOff size={16}/>:<Eye size={16}/>}</button></div>
      </label>}
      {algorithm==='caesar'&&<label className="cipher-shift" htmlFor="cipher-shift"><span>SHIFT <output>{shift}</output></span><input id="cipher-shift" disabled={busy} type="range" min="1" max="25" value={shift} onChange={event=>{setShift(Number(event.target.value));setOutput('');setFeedback(null)}}/></label>}
    </div>

    {algorithm==='caesar'&&<div className="cipher-tape" aria-label={`Caesar alphabet shifted by ${shift}`}>
      <span>Alphabet</span><code>ABCDEFGHIJKLMNOPQRSTUVWXYZ</code>
      <span>Shift +{shift}</span><code key={shift}>{rotateLetters('ABCDEFGHIJKLMNOPQRSTUVWXYZ',shift)}</code>
    </div>}
    <div className="cipher-panels" aria-busy={busy}>
      <section className="cipher-panel cipher-input-panel">
        <header><span><i/>SOURCE</span><button type="button" disabled={busy||(!message&&!output)} onClick={()=>{setMailOpen(false);setMessage('');setOutput('');setFeedback(null)}}>Clear</button></header>
        <label htmlFor="cipher-message">{sourceLabel}</label>
        <textarea id="cipher-message" disabled={busy} spellCheck={false} value={message} onChange={event=>{setMailOpen(false);setMessage(event.target.value);setOutput('');setFeedback(null)}} placeholder={mode==='encrypt'?'Type or paste a message…':'Paste the message you want to decrypt…'}/>
        <footer><span>{message.length.toLocaleString()} characters</span><span>{message?'READY':'EMPTY'}</span></footer>
      </section>

      <section className="cipher-panel cipher-output-panel">
        <header><span><i/>RESULT</span><div><button type="button" disabled={!output||busy} aria-label="Use result as new input" title="Use result as new input" onClick={useResult}><ArrowRightLeft size={15}/></button><button type="button" disabled={!output||busy} aria-label="Copy result" title="Copy result" onClick={()=>void copyResult()}>{feedback?.text==='Result copied to clipboard.'?<Check size={15}/>:<Copy size={15}/>}</button></div></header>
        <label htmlFor="cipher-result">{outputLabel}</label>
        <div className="cipher-result-wrap" data-ready={!!output}>
          <textarea id="cipher-result" readOnly spellCheck={false} value={output} placeholder="Your processed message will appear here…"/>
          {busy&&<div className="cipher-processing" role="status"><span className="cipher-orbit"><LockKeyhole size={19}/></span><strong>{actionProgress} message</strong><small>{isMail?'Unfolding the note…':'Working in your browser…'}</small><span className="cipher-progress"><i/></span></div>}
        </div>
        <footer><span>{output.length.toLocaleString()} characters</span><span>{output?'COMPLETE':'WAITING'}</span></footer>
      </section>
    </div>

    <div className="cipher-actions">
      <button className="cipher-run" type="button" disabled={busy||!message} onClick={delivered?intercept:()=>void run()}>
        {busy?<span className="cipher-spinner"/>:delivered?<Mail size={17}/>:<WandSparkles size={17}/>}
        <span>{busy?'Working…':delivered?'Next note':`${action} message`}</span>
      </button>
      <span className="cipher-feedback" data-state={feedback?.kind??'hint'} role="status" aria-live="polite">{feedback?<><CatReaction cat={feedback.kind==='error'?'stare':delivered?'dance':'explain'}/>{delivered&&feedback.text!=='Result copied to clipboard.'?'Special delivery! The cat requests payment in tuna.':feedback.text}</>:<><LockKeyhole size={15}/>Your text and passphrase stay in this browser.</>}</span>
    </div>
  </section>;
}
