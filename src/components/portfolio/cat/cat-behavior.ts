import type {CatMood,CatNeeds,CatSurface,Point} from './cat-types';

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));

export type AutonomyDecision=
  | {kind:'explore';target:Point}
  | {kind:'ball'|'petal'|'scratch'|'groom'}
  | {kind:'stretch'}
  | {kind:'yawn'}
  | {kind:'sit'};

/**
 * Autonomous needs-driven planner. Maintains energy, curiosity, playfulness,
 * and affection with gentle organic variation so Tommy never loops predictably.
 */
export function createCatBehavior(){
  const needs:CatNeeds={
    energy:0.78,
    curiosity:0.65,
    playfulness:0.62,
    affection:0.55,
  };
  const recent:AutonomyDecision['kind'][]=[];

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
      // Quiet breaks recharge Tommy. Nap timing is handled by the desktop controller.
      needs.energy=clamp(needs.energy+dt*0.008,0,1);
      needs.curiosity=clamp(needs.curiosity+dt*0.016,0,1);
      needs.playfulness=clamp(needs.playfulness+dt*0.013,0,1);
      needs.affection=clamp(needs.affection-dt*0.003,0,1);
    }
  }

  function mood(overPetting:number,dizzy:boolean):CatMood{
    if(dizzy||overPetting>0.68)return 'annoyed';
    if(needs.energy<0.24)return 'sleepy';
    if(needs.playfulness>0.72)return 'playful';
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

  function remember(kind:AutonomyDecision['kind']){
    recent.push(kind);
    if(recent.length>3)recent.shift();
  }

  function decide(floor:CatSurface,currentX:number,inPetalPath:boolean):AutonomyDecision{
    // Lead with something lively. After that, exclude the last three tricks
    // and vary the odds as the cat plays and rests.
    if(!recent.length)return {kind:inPetalPath&&Math.random()<.3?'petal':'ball'};
    const fraction=(currentX>floor.right*.52?.32:.52)+Math.random()*.12;
    const x=floor.left+(floor.right-floor.left)*fraction;
    const options:Array<{item:AutonomyDecision;weight:number}>=[
      {item:{kind:'ball'},weight:.65+needs.playfulness},
      {item:{kind:'petal'},weight:.45+needs.curiosity},
      {item:{kind:'scratch'},weight:.5},
      {item:{kind:'stretch'},weight:.6},
      {item:{kind:'groom'},weight:.65},
      {item:{kind:'yawn'},weight:needs.energy<.65?.48:.2},
      {item:{kind:'explore',target:{x,y:floor.ledgeY}},weight:1},
    ];
    const chosen=pickWeighted(options.filter(({item})=>!recent.includes(item.kind)&&(item.kind!=='petal'||inPetalPath)))??{kind:'sit'};
    if(chosen.kind!=='ball'&&chosen.kind!=='petal')remember(chosen.kind);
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

  return {needs,drift,mood,decide,remember,boostAffection,spendPlay,notifyTerminalMeow};
}
