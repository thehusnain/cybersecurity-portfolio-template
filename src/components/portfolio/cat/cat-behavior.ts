import type {CatMood,CatNeeds,CatSurface,Point} from './cat-types';
import {findSpider} from './cat-surfaces';

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));

export type AutonomyDecision=
  | {kind:'explore';target:Point}
  | {kind:'watch_spider';target:Point}
  | {kind:'nap'}
  | {kind:'groom'}
  | {kind:'stretch'}
  | {kind:'yawn'}
  | {kind:'sit'};

/**
 * Autonomous needs-driven planner. Maintains energy, curiosity, playfulness,
 * and affection with gentle organic variation so Mochi never loops predictably.
 */
export function createCatBehavior(){
  const needs:CatNeeds={
    energy:0.78,
    curiosity:0.65,
    playfulness:0.62,
    affection:0.55,
  };
  let lastKind='';

  function drift(dt:number,state:'sleep'|'active'|'idle'|'pet'){
    if(state==='sleep'){
      needs.energy=clamp(needs.energy+dt*0.048,0,1);
      needs.playfulness=clamp(needs.playfulness+dt*0.012,0,1);
      needs.curiosity=clamp(needs.curiosity+dt*0.014,0,1);
    }else if(state==='active'){
      needs.energy=clamp(needs.energy-dt*0.018,0,1);
      needs.curiosity=clamp(needs.curiosity-dt*0.014,0,1);
      needs.playfulness=clamp(needs.playfulness-dt*0.016,0,1);
    }else if(state==='pet'){
      needs.affection=clamp(needs.affection+dt*0.08,0,1);
      needs.energy=clamp(needs.energy+dt*0.006,0,1);
    }else{
      needs.energy=clamp(needs.energy-dt*0.004,0,1);
      needs.curiosity=clamp(needs.curiosity+dt*0.016,0,1);
      needs.playfulness=clamp(needs.playfulness+dt*0.013,0,1);
      needs.affection=clamp(needs.affection-dt*0.003,0,1);
    }
  }

  function mood(overPetting:number,dizzy:boolean,following:boolean):CatMood{
    if(dizzy||overPetting>0.68)return 'annoyed';
    if(needs.energy<0.24)return 'sleepy';
    if(following||needs.playfulness>0.72)return 'playful';
    if(needs.curiosity>0.7)return 'curious';
    if(needs.affection>0.72)return 'happy';
    return 'calm';
  }

  function pickWeighted<T>(items:Array<{item:T;weight:number}>):T|null{
    const positive=items.filter(i=>i.weight>0.01);
    if(!positive.length)return null;
    const total=positive.reduce((sum,i)=>sum+i.weight,0);
    let r=Math.random()*total;
    for(const entry of positive){
      r-=entry.weight;
      if(r<=0)return entry.item;
    }
    return positive.at(-1)!.item;
  }

  function decide(floor:CatSurface):AutonomyDecision{
    const spider=findSpider();

    const options:Array<{item:AutonomyDecision;weight:number}>=[];

    // Sleep when tired.
    if(needs.energy<0.42){
      options.push({item:{kind:'nap'},weight:(1-needs.energy)*2.6*(lastKind==='nap'?0.25:1)});
    }
    // Grooming and stretching occur naturally between activities.
    options.push({item:{kind:'groom'},weight:0.55*(lastKind==='groom'?0.15:1)});
    options.push({item:{kind:'stretch'},weight:(needs.energy>0.55?0.62:0.35)*(lastKind==='stretch'?0.15:1)});
    options.push({item:{kind:'yawn'},weight:(needs.energy<0.65?0.48:0.2)*(lastKind==='yawn'?0.15:1)});

    // Keep ground walks clear of both groups of taskbar buttons.
    const x=floor.left+(floor.right-floor.left)*(0.32+Math.random()*0.34);
    options.push({
      item:{kind:'explore',target:{x,y:floor.ledgeY}},
      weight:lastKind==='explore'?0.15:1,
    });

    // Watch the spider companion if enabled.
    if(spider){
      options.push({
        item:{kind:'watch_spider',target:spider},
        weight:(0.55+needs.curiosity*0.85)*(lastKind==='watch_spider'?0.25:1),
      });
    }

    const chosen=pickWeighted(options)??{kind:'sit'};
    lastKind=chosen.kind;
    return chosen;
  }

  function boostAffection(amount=0.14){needs.affection=clamp(needs.affection+amount,0,1);}
  function spendPlay(amount=0.18){
    needs.playfulness=clamp(needs.playfulness-amount,0,1);
    needs.energy=clamp(needs.energy-amount*0.35,0,1);
  }
  function notifyTerminalMeow(){
    needs.curiosity=clamp(needs.curiosity+0.3,0,1);
    needs.affection=clamp(needs.affection+0.2,0,1);
  }

  return {needs,drift,mood,decide,boostAffection,spendPlay,notifyTerminalMeow};
}
