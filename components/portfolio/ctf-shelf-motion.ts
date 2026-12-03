import {bindArchive} from './archive-scroll';

export function createCtfShelf(root:HTMLElement, count:number, select:(index:number,direction:number)=>void, open:(index:number,cover:DOMRect)=>void) {
  const wall = root.querySelector<HTMLElement>('.vhs-wall')!;
  const tapes = Array.from(wall.querySelectorAll<HTMLButtonElement>('.vhs-tape'));
  const probe = root.querySelector<HTMLElement>('.vhs-probe')!;
  let active = 0;
  const archive = bindArchive(root, count, position => {
    const h = probe.offsetHeight, spine = h * 142 / 840, depth = h * 474 / 900, gap = h * .03;
    wall.style.setProperty('--ws', spine + 'px');
    wall.style.setProperty('--d', depth + 'px');
    const next = Math.round(position);
    if (next !== active) { const direction = Math.sign(next - active); active = next; select(next,direction); }
    tapes.forEach((tape, index) => {
      const r = index - position, distance = Math.abs(r);
      const bump = distance < 1 ? (r + Math.sin(Math.PI*r)/Math.PI)/2 : Math.sign(r)/2;
      const x = r*(spine+gap) + (depth-spine+1.6*gap)*bump;
      const visible = Math.abs(x) <= wall.clientWidth / 2 + depth;
      tape.style.visibility = visible ? 'visible' : 'hidden';
      tape.tabIndex = index === active ? 0 : -1;
      tape.setAttribute('aria-hidden',String(!visible));
      if (!visible) return;
      const phase = Math.max(0,1-distance);
      const turn = phase*phase*(3-2*phase);
      tape.style.zIndex = String(Math.round(100-distance*4));
      tape.style.transform = 'translate3d('+x+'px,'+(-turn*.025*h)+'px,'+(turn*.2*h)+'px) rotateZ('+(-4.5*turn)+'deg) rotateY('+(-90*turn)+'deg)';
      tape.style.setProperty('--sp-shade',String(turn*.55));
      tape.style.setProperty('--cv-shade',String((1-turn)*.5));
    });
  });
  const openCover = () => open(active,tapes[active].querySelector('.vhs-cover')!.getBoundingClientRect());
  const click = (e: MouseEvent) => {
    const target = e.target as Element;
    if (target.closest('.vhs-open')) { openCover(); return; }
    const tape = target.closest<HTMLElement>('.vhs-tape');
    if (!tape) return;
    const index = Number(tape.dataset.slot);
    if (index===active) openCover(); else archive.go(index);
  };
  wall.addEventListener('click',click);
  return {jump:archive.go,move:(n:number)=>archive.go(active+n),focus:()=>tapes[active].focus({preventScroll:true}),
    dispose(){archive.dispose();wall.removeEventListener('click',click);}};
}
