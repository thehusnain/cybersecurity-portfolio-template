'use client';
import {useEffect,useState} from 'react';

/**
 * Cozy hand-drawn wooden nap stool with a soft cushioned top.
 * Slides up from the bottom ONLY when the user clicks "Nap", then hides
 * automatically when Mochi wakes up or hops off.
 */
export function CatNapStool({hidden}:{hidden?:boolean}){
  const [visible,setVisible]=useState(false);

  useEffect(()=>{
    const onToggle=(e:Event)=>{
      const detail=(e as CustomEvent<{visible:boolean}>).detail;
      if(detail)setVisible(detail.visible);
    };
    window.addEventListener('portfolio:cat-nap-stool',onToggle);
    return ()=>window.removeEventListener('portfolio:cat-nap-stool',onToggle);
  },[]);

  if(hidden)return null;

  return <div
    className="cat-nap-stool"
    data-cat-nap-stool="true"
    data-visible={visible?'true':'false'}
    aria-hidden="true"
    data-no-spider="">
    <svg viewBox="0 0 132 76" fill="none">
      {/* Ground shadow */}
      <ellipse cx="66" cy="70" rx="54" ry="5" fill="#2b241c" opacity="0.18"/>
      {/* Back wooden legs */}
      <path d="M31 32 L23 67" stroke="#182e42" strokeWidth="9" strokeLinecap="round"/>
      <path d="M31 32 L23 67" stroke="#9e6d45" strokeWidth="5.2" strokeLinecap="round"/>
      <path d="M101 32 L109 67" stroke="#182e42" strokeWidth="9" strokeLinecap="round"/>
      <path d="M101 32 L109 67" stroke="#9e6d45" strokeWidth="5.2" strokeLinecap="round"/>
      {/* Crossbar rung */}
      <path d="M27 52 L105 52" stroke="#182e42" strokeWidth="6.5" strokeLinecap="round"/>
      <path d="M27 52 L105 52" stroke="#b98357" strokeWidth="3.2" strokeLinecap="round"/>
      {/* Front wooden legs */}
      <path d="M39 34 L34 70" stroke="#182e42" strokeWidth="9.5" strokeLinecap="round"/>
      <path d="M39 34 L34 70" stroke="#c89364" strokeWidth="5.6" strokeLinecap="round"/>
      <path d="M93 34 L98 70" stroke="#182e42" strokeWidth="9.5" strokeLinecap="round"/>
      <path d="M93 34 L98 70" stroke="#c89364" strokeWidth="5.6" strokeLinecap="round"/>
      {/* Wooden stool frame */}
      <rect x="14" y="25" width="104" height="12" rx="5" fill="#b98357" stroke="#182e42" strokeWidth="2.4"/>
      {/* Soft plush cushion */}
      <path d="M16 25 Q16 11 32 10 L100 10 Q116 11 116 25 Q116 29 102 29 L30 29 Q16 29 16 25 Z"
        fill="#f8e5d0" stroke="#182e42" strokeWidth="2.4" strokeLinejoin="round"/>
      {/* Cushion top highlight & gentle quilting */}
      <path d="M28 14 Q66 11 104 14" stroke="#fffaf3" strokeWidth="2.4" strokeLinecap="round" opacity="0.85"/>
      <path d="M40 24 Q66 26.5 92 24" stroke="#d9b797" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="48" cy="20" r="1.7" fill="#d9b797"/>
      <circle cx="66" cy="20.5" r="1.7" fill="#d9b797"/>
      <circle cx="84" cy="20" r="1.7" fill="#d9b797"/>
    </svg>
  </div>;
}
