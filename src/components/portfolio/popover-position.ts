import {useLayoutEffect,type RefObject} from 'react';

/**
 * Centers an anchored popover horizontally on its trigger control while
 * clamping it inside the viewport and aiming the CSS caret at the trigger.
 */
export function useAnchoredPopover(
  activeKey:string|number|boolean|null,
  getAnchor:()=>HTMLElement|null,
  panelRef:RefObject<HTMLElement|null>,
){
  useLayoutEffect(()=>{
    const anchor=getAnchor();
    const panel=panelRef.current;
    if(!activeKey||!anchor||!panel)return;
    const update=()=>{
      panel.style.setProperty('--pop-shift','0px');
      const a=anchor.getBoundingClientRect();
      const p=panel.getBoundingClientRect();
      if(!a.width||!p.width)return;
      const margin=10;
      const anchorCenter=a.left+a.width/2;
      const idealLeft=anchorCenter-p.width/2;
      const clampedLeft=Math.max(margin,Math.min(window.innerWidth-margin-p.width,idealLeft));
      const shift=Math.round(clampedLeft-idealLeft);
      const caretX=Math.round(Math.max(18,Math.min(p.width-18,anchorCenter-clampedLeft)));
      panel.style.setProperty('--pop-shift',`${shift}px`);
      panel.style.setProperty('--caret-x',`${caretX}px`);
    };
    update();
    window.addEventListener('resize',update);
    return ()=>window.removeEventListener('resize',update);
  },[activeKey,getAnchor,panelRef]);
}
