// Move launchers in place. A short press or keyboard activation still opens the app.
export function enableDesktopDrag(signal:AbortSignal){
  const offsets=new Map<HTMLElement,{x:number;y:number}>();
  const desktop=document.querySelector<HTMLElement>('.book-desktop');
  if(!desktop)return;
  function reset(){
    for(const item of offsets.keys())item.style.removeProperty('translate');
    offsets.clear();
  }
  for(const item of desktop.querySelectorAll<HTMLElement>('.computer, .desktop-shortcuts button')){
    let grab:{id:number;x:number;y:number;rect:DOMRect;offset:{x:number;y:number}}|null=null;
    let moved=false;
    item.addEventListener('dragstart',event=>event.preventDefault(),{signal});
    item.addEventListener('pointerdown',event=>{
      if(!event.isPrimary||event.button!==0)return;
      moved=false;
      grab={id:event.pointerId,x:event.clientX,y:event.clientY,rect:item.getBoundingClientRect(),
        offset:offsets.get(item)??{x:0,y:0}};
      item.setPointerCapture(event.pointerId);
    },{signal});
    item.addEventListener('pointermove',event=>{
      if(!grab||grab.id!==event.pointerId)return;
      const dx=event.clientX-grab.x,dy=event.clientY-grab.y;
      if(!moved&&Math.hypot(dx,dy)<7)return;
      moved=true;
      const {offset,rect}=grab;
      const x=offset.x+Math.max(-rect.left,Math.min(innerWidth-rect.right,dx));
      const y=offset.y+Math.max(-rect.top,Math.min(innerHeight-rect.bottom,dy));
      item.style.translate=x+'px '+y+'px';
      offsets.set(item,{x,y});
    },{signal});
    item.addEventListener('lostpointercapture',()=>{grab=null},{signal});
    item.addEventListener('click',event=>{
      if(moved&&event.detail>0){event.preventDefault();event.stopPropagation()}
      moved=false;
    },{signal,capture:true});
  }
  window.addEventListener('resize',reset,{signal});
  signal.addEventListener('abort',reset,{once:true});
}
