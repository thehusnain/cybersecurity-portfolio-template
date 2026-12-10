'use client';

import {useCallback,useEffect,useRef} from 'react';
import type {FormEvent,KeyboardEvent,MouseEvent,SyntheticEvent} from 'react';
import {Howl,Howler} from 'howler';

const variants={letter:8,space:3,enter:3,erase:3};
type KeyFamily=keyof typeof variants;
export const greetingDelay=1520;

// Each 160 ms slot holds a different strike from the original recording.
const sprites:Record<string,[number,number]>={};
let offset=0;
for(const [family,count] of Object.entries(variants)){
  for(let index=0;index<count;index++){
    sprites[family+index]=[offset,158];
    offset+=160;
  }
}

function playSound(sound:Howl,sprite?:string){
  if(sound.state()==='unloaded')sound.load();
  return sound.play(sprite);
}

export function useDesktopSounds(volume:number){
  const click=useRef<Howl|null>(null);
  const keyboard=useRef<Howl|null>(null);
  const greeting=useRef<Howl|null>(null);
  const spider=useRef<Howl|null>(null);
  const pageTurn=useRef<Howl|null>(null);
  const messageSent=useRef<Howl|null>(null);
  const previous=useRef<Partial<Record<KeyFamily,number>>>({});
  const incoming=useRef<Howl|null>(null);
  const previousVolume=useRef(volume);

  useEffect(()=>{
    const notification=new Howl({preload:false,src:['/musics/message.mp3']});
    incoming.current=notification;
    const button=new Howl({preload:false,src:['/sounds/click.wav']});
    const board=new Howl({preload:false,src:['/sounds/key-bank.wav'],sprite:sprites});
    const phrase=new Howl({preload:false,src:['/sounds/keyboard-phrase.wav']});
    const scuttle=new Howl({preload:false,src:['/sounds/spider-pounce.wav']});
    const paper=new Howl({preload:false,src:['/sounds/page-flip-new.wav']});
    const sent=new Howl({preload:false,src:['/sounds/message-send.mp3']});
    spider.current=scuttle;
    click.current=button;
    keyboard.current=board;
    greeting.current=phrase;
    pageTurn.current=paper;
    messageSent.current=sent;
    return ()=>{
      notification.unload();incoming.current=null;
      button.unload();board.unload();phrase.unload();scuttle.unload();paper.unload();sent.unload();
      spider.current=null;
      click.current=null;keyboard.current=null;greeting.current=null;
      pageTurn.current=null;messageSent.current=null;
    };
  },[]);

  useEffect(()=>{
    incoming.current?.volume(volume*.55);
    spider.current?.volume(volume*.5);
    click.current?.volume(volume*.82);
    keyboard.current?.volume(volume*.48);
    greeting.current?.volume(volume*.42);
    pageTurn.current?.volume(volume*.72);
    messageSent.current?.volume(volume*.58);
    if(previousVolume.current===0&&volume>0&&click.current)playSound(click.current);
    previousVolume.current=volume;
  },[volume]);

  const startGreeting=useCallback(()=>{
    const phrase=greeting.current;
    if(!phrase||phrase.volume()===0)return;
    const id=playSound(phrase);
    return ()=>{phrase.stop(id)};
  },[]);

  const playPounce=useCallback(()=>{
    const scuttle=spider.current;
    if(scuttle&&scuttle.volume()>0)playSound(scuttle);
  },[]);

  const strike=useCallback((family:KeyFamily)=>{
    const board=keyboard.current;
    if(!board||board.volume()===0)return;
    const last=previous.current[family];
    const count=variants[family];
    const index=last===undefined?Math.floor(Math.random()*count):(last+1+Math.floor(Math.random()*(count-1)))%count;
    previous.current[family]=index;
    const id=playSound(board,family+index);
    board.rate(.97+Math.random()*.06,id);
  },[]);

  const playTypingKey=useCallback(()=>strike('letter'),[strike]);

  const playIncoming=useCallback(()=>{
    const cue=incoming.current;
    // Browsers may suspend audio on a fresh visit. Avoid queuing a stale welcome.
    if(cue&&cue.volume()>0&&(!Howler.ctx||Howler.ctx.state==='running'))playSound(cue);
  },[]);

  const playMessageSent=useCallback(()=>{
    const sound=messageSent.current;
    if(sound&&sound.volume()>0)playSound(sound);
  },[]);

  function onClickCapture(event:MouseEvent){
    if(!(event.target instanceof Element))return;
    // Native label activation forwards a second click to its input.
    const control=event.target.closest('button,summary,a,input,select,textarea,[role="button"]');
    if(!volume||control?.matches(':disabled')||(!control&&event.target.closest('label')?.control))return;
    if(control?.getAttribute('data-opening-sound')==='page-turn'){
      const id=pageTurn.current?playSound(pageTurn.current):undefined;
      if(id!==undefined)pageTurn.current?.rate(.96+Math.random()*.08,id);
      return;
    }
    // The guide forwards the click. Journal tape supplies its own movement sound.
    if(control?.matches('.guide-open,.journal-strip'))return;
    const id=click.current?playSound(click.current):undefined;
    if(id!==undefined)click.current?.rate(.96+Math.random()*.08,id);
  }

  function onInputCapture(event:FormEvent){
    const field=event.target;
    if(!(field instanceof HTMLTextAreaElement||field instanceof HTMLInputElement)||field.disabled||field.readOnly)return;
    if(field instanceof HTMLInputElement&&!['text','search','email','tel','url','password'].includes(field.type))return;
    const edit=event.nativeEvent as InputEvent;
    switch(edit.inputType){
      case 'insertText': case 'insertCompositionText': strike(edit.data===' '?'space':'letter');break;
      case 'insertLineBreak': case 'insertParagraph': strike('enter');break;
      case 'deleteContentBackward': case 'deleteContentForward':
      case 'deleteWordBackward': case 'deleteWordForward': strike('erase');break;
      default: strike('letter');
    }
  }

  // The chat composer handles Enter as Send, so it produces no input event.
  function onKeyDownCapture(event:KeyboardEvent){
    if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing&&event.target instanceof HTMLTextAreaElement&&event.target.matches('[data-enter-sends]:read-write'))strike('enter');
  }
  function onLoadCapture(event:SyntheticEvent){
    // Events inside the local profile snapshot belong to its own document.
    if(!(event.target instanceof HTMLIFrameElement))return;
    const doc=event.target.contentDocument;
    if(!doc)return;
    const frameClick=()=>{if(click.current&&click.current.volume()>0)playSound(click.current)};
    doc.addEventListener('click',frameClick,true);
    doc.addEventListener('input',event=>{
      const target=event.target as HTMLElement|null;
      if(target?.matches('textarea:read-write,input:read-write,[contenteditable=true]'))strike('letter');
    },true);
  }
  return {onLoadCapture,onClickCapture,onInputCapture,onKeyDownCapture,startGreeting,playPounce,playIncoming,playTypingKey,playMessageSent};
}
