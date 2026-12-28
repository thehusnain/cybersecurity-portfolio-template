import type {CatSurface,Point} from './cat-types';
import {minHeadroom,surfaceBelow} from './cat-surfaces';

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));

export const GRAVITY_BASE=1950;
export const HIGH_FALL_RATIO=175;
export const LOW_FALL_RATIO=32;

export type JumpArc={
  startX:number;
  startY:number;
  endX:number;
  endY:number;
  vx:number;
  vy:number;
  duration:number;
  elapsed:number;
  peakHeight:number;
};

/**
 * Computes a realistic ballistic trajectory between two ledges under gravity.
 */
export function solveJumpArc(from:Point,to:Point,scale:number,clearance=0,departure=false):JumpArc{
  const g=GRAVITY_BASE*Math.max(0.65,scale);
  const dx=to.x-from.x;
  const dy=to.y-from.y; // negative = jumping upward
  // A deliberate drop only needs a small outward push to clear the bough.
  const minApex=departure?12*scale:Math.max(clearance,28*scale,Math.min(130*scale,Math.hypot(dx,dy)*0.34));
  // Apex sits comfortably above whichever endpoint is higher, never clipping the cat off top.
  const headroom=minHeadroom(scale);
  const apexY=Math.max(headroom,Math.min(from.y,to.y)-minApex);
  const rise=Math.max(0,from.y-apexY);
  const drop=Math.max(0,to.y-apexY);
  const vy=-Math.sqrt(2*g*rise);
  const tUp=Math.sqrt(2*rise/g);
  const tDown=Math.sqrt(2*drop/g);
  const duration=Math.max(0.001,tUp+tDown);
  const vx=dx/duration;
  return {
    startX:from.x,
    startY:from.y,
    endX:to.x,
    endY:to.y,
    vx,
    vy,
    duration,
    elapsed:0,
    peakHeight:Math.max(rise,drop),
  };
}

export function sampleJumpArc(arc:JumpArc,scale:number):Point{
  const g=GRAVITY_BASE*Math.max(0.65,scale);
  const t=clamp(arc.elapsed,0,arc.duration);
  return {
    x:arc.startX+arc.vx*t,
    y:arc.startY+arc.vy*t+0.5*g*t*t,
  };
}

/**
 * Scruff-dangle spring pendulum driven by mouse movement acceleration.
 */
export type PendulumState={angle:number;omega:number};

export function stepPendulum(
  state:PendulumState,
  handVx:number,
  handAx:number,
  dt:number
):PendulumState{
  // Gravity pulls back toward vertical (angle=0); hand acceleration kicks it.
  const torque=-28*state.angle-5.2*state.omega-handAx*0.00055-handVx*0.00038;
  const omega=clamp(state.omega+torque*dt,-11,11);
  const angle=clamp(state.angle+omega*dt,-0.82,0.82);
  return {angle,omega};
}

export type FallStepResult={
  x:number;
  y:number;
  vx:number;
  vy:number;
  landedOn:CatSurface|null;
  fallHeight:number;
  severity:'none'|'low'|'high';
  peakY:number;
};

/**
 * Advances free-fall physics with screen-edge containment and swept landing
 * against the first valid surface directly below the paws.
 */
export function stepFreeFall(
  x:number,
  y:number,
  vx:number,
  vy:number,
  peakY:number,
  dt:number,
  width:number,
  scale:number,
  surfaces:CatSurface[]
):FallStepResult{
  const g=GRAVITY_BASE*Math.max(0.65,scale);
  const padX=42*scale;
  const topBound=minHeadroom(scale);

  let nvx=vx*Math.exp(-dt*0.45);
  let nvy=Math.min(1850,vy+g*dt);
  let nx=x+nvx*dt;
  let ny=y+nvy*dt;
  const nPeakY=Math.min(peakY,ny);

  // Soft wall bounce so the cat can never leave the screen.
  if(nx<padX){nx=padX;nvx=Math.abs(nvx)*0.42;}
  if(nx>width-padX){nx=width-padX;nvx=-Math.abs(nvx)*0.42;}
  if(ny<topBound){ny=topBound;nvy=Math.abs(nvy)*0.3;}

  // Swept landing check only when descending.
  if(nvy>=0){
    const hit=surfaceBelow(nx,y-4,surfaces,6);
    if(hit&&ny>=hit.ledgeY&&y<=hit.ledgeY+Math.max(18,nvy*dt+8)){
      const fallHeight=Math.max(0,hit.ledgeY-nPeakY);
      const severity=fallHeight>=HIGH_FALL_RATIO*scale?'high':fallHeight>=LOW_FALL_RATIO*scale?'low':'low';
      return {
        x:clamp(nx,Math.max(padX,hit.left+8),Math.min(width-padX,hit.right-8)),
        y:hit.ledgeY,
        vx:0,
        vy:0,
        landedOn:hit,
        fallHeight,
        severity,
        peakY:hit.ledgeY,
      };
    }
  }

  // Failsafe floor clamp so the cat never tunnels below the viewport.
  const floor=surfaces.find(s=>s.kind==='floor');
  if(floor&&ny>=floor.ledgeY){
    const fallHeight=Math.max(0,floor.ledgeY-nPeakY);
    return {
      x:clamp(nx,padX,width-padX),
      y:floor.ledgeY,
      vx:0,
      vy:0,
      landedOn:floor,
      fallHeight,
      severity:fallHeight>=HIGH_FALL_RATIO*scale?'high':'low',
      peakY:floor.ledgeY,
    };
  }

  return {x:nx,y:ny,vx:nvx,vy:nvy,landedOn:null,fallHeight:0,severity:'none',peakY:nPeakY};
}
