// One cycle drives the mouth, head, milk level, ripple and sound together.
const settle = 0.38;
const period = 0.36;
const laps = 12;
export const drinkDuration = settle + period * laps + 0.32;
export const pourDuration=1.85;

function ease(value:number){
  const t=Math.max(0,Math.min(1,value));
  return t*t*(3-2*t);
}

// The first milk reaches the dish just after the carton tips. The last
// drop arrives before the carton lifts away and Tommy can start drinking.
export function pouringAt(t:number){
  const flow=(t-.3)/.49;
  return {
    level:ease(flow),
    tip:ease(t/.26)*(1-ease((t-.74)/.26)),
    start:ease((t-.72)/.07),
    end:ease((t-.23)/.07),
    ripple:flow>0&&flow<1?flow*4%1:0,
  };
}

export function drinkingAt(age:number){
  const cycles=Math.min(laps,Math.max(0,(age-settle)/period));
  const phase=cycles%1;
  const contact=Math.floor(cycles+0.5);
  const sip=ease((phase-0.42)/0.48);
  return {
    contact,
    level:1-(Math.floor(cycles)+sip)/laps,
    lick:ease(phase/0.46)*(1-ease((phase-0.54)/0.34)),
    ripple:cycles<0.5?0:(cycles+0.5)%1,
    lower:ease(age/settle)*ease((drinkDuration-age)/0.32),
  };
}

export function groomingAt(age:number,duration:number){
  const count=Math.max(1,Math.round((duration-0.6)/0.52));
  const phase=Math.min(1,Math.max(0,(age-0.3)/Math.max(0.1,duration-0.6)))*count;
  const stroke=Math.sin(Math.PI*phase);
  return {lift:ease(age/0.32)*ease((duration-age)/0.32),lick:stroke*stroke};
}
