// A tiny two-feature logistic regression. Coordinates are normalized for fitting.
export type Point={x:number;y:number;label:0|1};
export type Weights=[number,number,number];
export const initialWeights:Weights=[0,0,0];
const scale=(n:number)=>(n-50)/25;
export function predict([a,b,bias]:Weights,x:number,y:number){
  return 1/(1+Math.exp(-(a*scale(x)+b*scale(y)+bias)));
}

export function stepModel(weights:Weights,samples:Point[],rate:number):Weights{
  const delta:Weights=[0,0,0];
  for(const {x,y,label} of samples){
    const error=predict(weights,x,y)-label;
    delta[0]+=error*scale(x);
    delta[1]+=error*scale(y);
    delta[2]+=error;
  }
  const [a,b,c]=weights,k=rate/samples.length;
  return [a-k*delta[0],b-k*delta[1],c-k*delta[2]];
}

export function loss(weights:Weights,samples:Point[]){
  return samples.reduce((sum,{x,y,label})=>{
    const p=predict(weights,x,y);
    return sum-Math.log(Math.max(1e-12,label?p:1-p));
  },0)/samples.length;
}

// Clip the 50% probability line to the plot, including vertical boundaries.
export function boundary([a,b,c]:Weights){
  const ends:number[][]=[];
  for(const v of [-2,2]){
    if(b)ends.push([v,(-c-a*v)/b]);
    if(a)ends.push([(-c-b*v)/a,v]);
  }
  const visible=ends.filter(([x,y])=>Math.abs(x)<=2&&Math.abs(y)<=2);
  if(visible.length<2)return '';
  return visible.map(([x,y])=>`${2*(50+x*25)},${50-y*25}`).join(' ');
}
