'use client';

import {useCallback,useEffect,useRef} from 'react';
import type {FormEvent,KeyboardEvent,MouseEvent} from 'react';
import {Howl} from 'howler';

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

export function useDesktopSounds(volume:number){
  const click=useRef<Howl|null>(null);
  const keyboard=useRef<Howl|null>(null);
  const greeting=useRef<Howl|null>(null);
  const spider=useRef<Howl|null>(null);
  const pageTurn=useRef<Howl|null>(null);
  const messageSent=useRef<Howl|null>(null);
  const previous=useRef<Partial<Record<KeyFamily,number>>>({});
  const lastTypingStrike=useRef(0);
  const introTypingMuted=useRef(false);

  useEffect(()=>{
    const button=new Howl({src:['/sounds/click.wav']});
    const board=new Howl({src:['/sounds/key-bank.wav'],sprite:sprites});
    const phrase=new Howl({src:['/sounds/keyboard-phrase.wav']});
    const scuttle=new Howl({src:['/sounds/spider-pounce.wav']});
    const paper=new Howl({src:['/sounds/page-flip.wav'],preload:true});
    const sent=new Howl({src:['/sounds/message-send.mp3'],preload:true});
    spider.current=scuttle;
    click.current=button;
    keyboard.current=board;
    greeting.current=phrase;
    pageTurn.current=paper;
    messageSent.current=sent;
    return ()=>{
      button.unload();board.unload();phrase.unload();scuttle.unload();paper.unload();sent.unload();
      spider.current=null;
      click.current=null;keyboard.current=null;greeting.current=null;
      pageTurn.current=null;messageSent.current=null;
    };
  },[]);

  useEffect(()=>{
    spider.current?.volume(volume*.5);
    click.current?.volume(volume*.82);
    keyboard.current?.volume(volume*.48);
    greeting.current?.volume(volume*.42);
    pageTurn.current?.volume(volume*.72);
    messageSent.current?.volume(volume*.58);
  },[volume]);

  const startGreeting=useCallback(()=>{
    const phrase=greeting.current;
    if(!phrase||phrase.volume()===0)return;
    const id=phrase.play();
    return ()=>{phrase.stop(id)};
  },[]);

  const playPounce=useCallback(()=>{
    const scuttle=spider.current;
    if(scuttle&&scuttle.volume()>0)scuttle.play();
  },[]);

  function strike(family:KeyFamily){
    const board=keyboard.current;
    if(!volume||!board)return;
    const last=previous.current[family];
    const count=variants[family];
    const index=last===undefined?Math.floor(Math.random()*count):(last+1+Math.floor(Math.random()*(count-1)))%count;
    previous.current[family]=index;
    const id=board.play(family+index);
    board.rate(.97+Math.random()*.06,id);
  }

  const playTypingKey=useCallback(()=>{
    if(introTypingMuted.current)return;
    const now=performance.now();
    if(now-lastTypingStrike.current<118)return;
    lastTypingStrike.current=now;
    strike('letter');
  },[volume]);

  const stopTypingSounds=useCallback(()=>{
    introTypingMuted.current=true;
    keyboard.current?.stop();
  },[]);

  const playMessageSent=useCallback(()=>{
    const sound=messageSent.current;
    if(sound&&sound.volume()>0)sound.play();
  },[]);

  function onClickCapture(event:MouseEvent){
    if(!(event.target instanceof Element))return;
    const control=event.target.closest('button,summary,a,[role="button"]');
    if(control?.matches('[data-opening-sound]:not(:disabled),[data-slot="dialog-close"]:not(:disabled)')){
      stopTypingSounds();
      if(volume===0)return;
      if(control.getAttribute('data-opening-sound')==='page-turn'){
        const id=pageTurn.current?.play();
        if(id!==undefined)pageTurn.current?.rate(.96+Math.random()*.08,id);
        return;
      }
      const id=click.current?.play();
      if(id!==undefined)click.current?.rate(.96+Math.random()*.08,id);
    }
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
    }
  }

  // The chat composer handles Enter as Send, so it produces no input event.
  function onKeyDownCapture(event:KeyboardEvent){
    if(event.key==='Enter'&&!event.shiftKey&&!event.nativeEvent.isComposing&&event.target instanceof HTMLTextAreaElement&&event.target.matches('[data-enter-sends]:read-write'))strike('enter');
  }
  return {onClickCapture,onInputCapture,onKeyDownCapture,startGreeting,playPounce,playTypingKey,stopTypingSounds,playMessageSent};
}
