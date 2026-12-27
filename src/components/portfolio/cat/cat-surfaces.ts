import type {CatSurface,Point} from './cat-types';

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));

/**
 * Mochi's ears reach ~118 local pixels above the paws (y=0).
 * Keeping ledgeY >= minHeadroom ensures the full cat is ALWAYS visible on screen.
 */
export function minHeadroom(scale:number){
  return Math.ceil(128*Math.max(0.45,scale));
}

function rangeRect(el:Element):DOMRect|null{
  try{
    const range=document.createRange();
    range.selectNodeContents(el);
    const rects=Array.from(range.getClientRects()).filter(r=>r.width>2&&r.height>2);
    if(!rects.length)return null;
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(const r of rects){
      if(r.left<left)left=r.left;
      if(r.top<top)top=r.top;
      if(r.right>right)right=r.right;
      if(r.bottom>bottom)bottom=r.bottom;
    }
    return new DOMRect(left,top,right-left,bottom-top);
  }catch{
    return null;
  }
}

function visible(rect:DOMRect,w:number,h:number){
  return rect.width>=16&&rect.height>=6&&rect.right>0&&rect.left<w&&rect.bottom>0&&rect.top<h;
}

function isTypingIn(el:Element){
  const active=document.activeElement;
  if(!active)return false;
  if(!el.contains(active))return false;
  return active.matches('input,textarea,[contenteditable="true"],[contenteditable=""],select');
}

// Only these explicit surfaces can catch a fall or participate in a route.
export function measureSurfaces(width:number,height:number,scale:number):CatSurface[]{
  const surfaces:CatSurface[]=[];
  const compact=width<=760;
  const headroom=minHeadroom(scale);
  // Match the paws to the base of the dish (y=41 in its 46-unit viewBox).
  const bowl=document.querySelector('.cat-station-svg')?.getBoundingClientRect();
  const floorY=bowl?.height?bowl.bottom-bowl.height*5/46:height-Math.max(12,height*0.024);

  surfaces.push({
    id:'floor',
    kind:'floor',
    left:8,
    right:width-8,
    top:floorY,
    bottom:height,
    ledgeY:floorY,
    climbLeft:false,
    climbRight:false,
    avoid:false,
    perchBias:0.15,
  });

  // Check if an open window is currently visible.
  const openWindows=Array.from(document.querySelectorAll('.os-window')).filter(el=>{
    const r=el.getBoundingClientRect();
    const st=getComputedStyle(el);
    return r.width>60&&r.height>60&&st.display!=='none'&&st.visibility!=='hidden'&&Number(st.opacity)>0.05;
  });

  // Open windows (cat can perch on top ledge unless user is typing inside it).
  openWindows.forEach((win,i)=>{
    const r=win.getBoundingClientRect();
    if(!visible(r,width,height))return;
    const typing=isTypingIn(win);
    const id=`window-${win.getAttribute('data-archive')??i}`;
    // Only offer the top ledge if there is full headroom so Mochi is never clipped.
    const ledgeY=r.top+2;
    if(ledgeY<headroom)return;
    surfaces.push({
      id,
      kind:'window',
      left:Math.max(12,r.left+10),
      right:Math.min(width-12,r.right-10),
      top:r.top,
      bottom:r.bottom,
      ledgeY,
      climbLeft:r.left>54*scale,
      climbRight:width-r.right>54*scale,
      avoid:typing,
      element:win,
      perchBias:typing?-1:0.55,
    });
  });

  // If no full-blocking window covers the desktop, expose desktop items.
  const coveredDesktop=openWindows.some(w=>{
    const r=w.getBoundingClientRect();
    return r.width>width*0.72&&r.height>height*0.62;
  });

  if(!coveredDesktop){
    const branch=document.querySelector('.cat-branch[data-ready]');
    if(branch){
      const r=branch.getBoundingClientRect();
      if(r.width>0&&r.top>=headroom&&r.top<floorY-70*scale){
        surfaces.push({
          id:'tree',kind:'tree',left:r.left,right:r.right,
          top:r.top,bottom:r.bottom,ledgeY:r.top+2,
          climbLeft:false,climbRight:false,avoid:false,perchBias:1,element:branch,
        });
      }
    }

    // Name (exact text Range rect excluding line-box whitespace).
    const h1=document.querySelector('.desk-copy h1');
    if(h1){
      const outer=h1.getBoundingClientRect();
      const text=rangeRect(h1)??outer;
      if(visible(text,width,height)){
        // Top of uppercase cap-height sits ~24% below the font box top.
        const capTop=Math.max(outer.top+4,outer.top+outer.height*0.24);
        if(capTop>=headroom&&capTop<floorY-24){
          surfaces.push({
            id:'name',
            kind:'name',
            left:text.left+4,
            right:text.right-4,
            top:capTop,
            bottom:text.bottom-4,
            ledgeY:capTop,
            climbLeft:text.left>54*scale,
            climbRight:width-text.right>54*scale,
            avoid:false,
            element:h1,
            perchBias:0.95,
          });
        }
      }
    }

    // Tagline (exact visible line top via Range).
    const bio=document.querySelector('.bio-copy');
    if(bio){
      const r=rangeRect(bio)??bio.getBoundingClientRect();
      if(visible(r,width,height)&&r.top>=headroom&&r.top<floorY-20){
        surfaces.push({
          id:'tagline',
          kind:'tagline',
          left:r.left,
          right:r.right,
          top:r.top,
          bottom:r.bottom,
          ledgeY:r.top+4,
          climbLeft:false,
          climbRight:false,
          avoid:false,
          element:bio,
          perchBias:0,
        });
      }
    }

    // Terminal launcher (matches the tilted card window top).
    const computer=document.querySelector('.computer');
    if(computer){
      const r=computer.getBoundingClientRect();
      if(visible(r,width,height)){
        const ledgeY=r.top+r.height*0.18;
        if(ledgeY>=headroom&&ledgeY<floorY-24){
          surfaces.push({
            id:'terminal',
            kind:'terminal',
            left:r.left+r.width*0.11,
            right:r.right-r.width*0.16,
            top:ledgeY,
            bottom:r.bottom-r.height*0.12,
            ledgeY,
            climbLeft:r.left>54*scale,
            climbRight:width-r.right>54*scale,
            avoid:false,
            element:computer,
            perchBias:0.9,
          });
        }
      }
    }

    // Wallpaper flowers (animated SVG blossoms on Honey theme etc.).
    document.querySelectorAll('.desktop-wallpaper .art-flower').forEach((flower,i)=>{
      const r=flower.getBoundingClientRect();
      if(!visible(r,width,height))return;
      const ledgeY=r.top+r.height*0.24;
      if(ledgeY<headroom||ledgeY>floorY-24)return;
      surfaces.push({
        id:`flower-${i}`,
        kind:'flower',
        left:r.left+r.width*0.14,
        right:r.right-r.width*0.14,
        top:ledgeY,
        bottom:r.bottom,
        ledgeY,
        climbLeft:false,
        climbRight:false,
        avoid:false,
        element:flower,
        perchBias:compact?0.2:0.5,
      });
    });
  }

  return surfaces;
}

/** Find live positions of any animated bees in the wallpaper SVG. */
export function findBees():Point[]{
  const bees:Point[]=[];
  document.querySelectorAll('.desktop-wallpaper .art-bee').forEach(el=>{
    const r=el.getBoundingClientRect();
    if(r.width>8&&r.height>8&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight){
      bees.push({x:r.left+r.width*0.5,y:r.top+r.height*0.5});
    }
  });
  return bees;
}

/** Read live spider companion position (if enabled and visible). */
export function findSpider():Point|null{
  const canvas=document.querySelector<HTMLCanvasElement>('.web-spider-canvas');
  if(!canvas||canvas.dataset.ready!=='true')return null;
  const x=Number(canvas.dataset.x);
  const y=Number(canvas.dataset.y);
  if(!Number.isFinite(x)||!Number.isFinite(y))return null;
  if(x<0||y<0||x>innerWidth||y>innerHeight)return null;
  return {x,y};
}

/** Find the first valid surface directly underneath a point (raycast down). */
export function surfaceBelow(
  x:number,
  y:number,
  surfaces:CatSurface[],
  tolerance=4
):CatSurface|null{
  let best:CatSurface|null=null;
  let bestY=Infinity;
  for(const s of surfaces){
    if(s.avoid)continue;
    if(x<s.left-6||x>s.right+6)continue;
    if(s.ledgeY>=y-tolerance&&s.ledgeY<bestY){
      bestY=s.ledgeY;
      best=s;
    }
  }
  return best;
}

/** Clamp a horizontal coordinate onto a surface's walkable span. */
export function clampToSurface(x:number,s:CatSurface,pad=14){
  const safePad=Math.min(pad,Math.max(0,(s.right-s.left)*0.32));
  return clamp(x,s.left+safePad,s.right-safePad);
}

/** Find the nearest point on any walkable (non-avoid) surface. */
export function nearestSurfacePoint(p:Point,surfaces:CatSurface[]):{surface:CatSurface;point:Point;dist:number}|null{
  let best:CatSurface|null=null;
  let bestPt:Point={x:p.x,y:p.y};
  let bestDist=Infinity;
  for(const s of surfaces){
    if(s.avoid)continue;
    const cx=clampToSurface(p.x,s,12);
    const cy=s.ledgeY;
    const d=Math.hypot(p.x-cx,p.y-cy);
    if(d<bestDist){
      bestDist=d;
      best=s;
      bestPt={x:cx,y:cy};
    }
  }
  return best?{surface:best,point:bestPt,dist:bestDist}:null;
}

/** Re-measure a single surface's live ledge to follow moving surfaces. */
export function syncSupportLedge(s:CatSurface,height:number,scale:number):{surface:CatSurface;displaced:boolean;missing:boolean}{
  if(s.kind==='floor')return {surface:s,displaced:false,missing:false};
  const el=s.element;
  if(!el||!el.isConnected)return {surface:s,displaced:true,missing:true};
  const r=el.getBoundingClientRect();
  const st=getComputedStyle(el);
  if(r.width<10||r.height<6||st.display==='none'||st.visibility==='hidden'||Number(st.opacity)<0.05){
    return {surface:s,displaced:true,missing:true};
  }
  if(s.kind==='window'&&isTypingIn(el)){
    return {surface:{...s,avoid:true},displaced:true,missing:false};
  }
  let ledgeY=r.top+2;
  let left=r.left;
  let right=r.right;
  if(s.kind==='name'){
    const text=rangeRect(el)??r;
    ledgeY=Math.max(r.top+4,r.top+r.height*0.24);
    left=text.left+4;
    right=text.right-4;
  }else if(s.kind==='tagline'){
    const text=rangeRect(el)??r;
    ledgeY=text.top+4;
    left=text.left;
    right=text.right;
  }else if(s.kind==='terminal'){
    ledgeY=r.top+r.height*0.18;
    left=r.left+r.width*0.11;
    right=r.right-r.width*0.16;
  }else if(s.kind==='flower'){
    ledgeY=r.top+r.height*0.24;
    left=r.left+r.width*0.14;
    right=r.right-r.width*0.14;
  }
  if(ledgeY<minHeadroom(scale)||ledgeY>height-8)return {surface:s,displaced:true,missing:true};
  const shift=Math.hypot(ledgeY-s.ledgeY,left-s.left);
  // Large sudden jumps (like terminal dragged fast or window closed) displace the cat.
  const displaced=shift>28;
  return {
    surface:{...s,left,right,top:r.top,bottom:r.bottom,ledgeY},
    displaced,
    missing:false,
  };
}
