type Obstacle={left:number;right:number;height:number};

const clamp=(x:number,min:number,max:number)=>Math.max(min,Math.min(max,x));

// Adjacent controls share one jump. The mobile toolbar sometimes sits
// entirely below the walking surface, in which case it needs no jump.
export function measureFooting(floor:number,scale:number){
  const station=document.querySelector<HTMLElement>('.cat-station');
  const bowl=station?.querySelector('svg.cat-station-svg')?.getBoundingClientRect();
  const dock=document.querySelector('.utilities')?.getBoundingClientRect();
  const obstacles:Obstacle[]=[];
  const onPath=dock&&dock.width>0&&dock.top<floor&&dock.bottom>=floor-10;
  if(onPath)obstacles.push({left:dock.left,right:dock.right,height:floor-dock.top});
  if(bowl?.width){
    // Enclose both rims in the 118 x 46 viewBox of CatBowl.
    const u=bowl.width/118;
    obstacles.push({left:bowl.left+8*u,right:bowl.left+109*u,height:28*u});
  }

  function clear(target:number,width:number){
    const low=Math.min(width*.27,156)+55*scale;
    const high=(bowl?.left??width)-90*scale;
    const x=clamp(target,Math.min(low,high),high);
    if(!onPath)return x;
    const left=dock.left-90*scale,right=dock.right+90*scale;
    if(x<=left||x>=right)return x;
    return right<=high&&right-x<x-left?right:left;
  }

  function hop(from:number,to:number){
    const dir=Math.sign(to-from);
    if(!dir)return;
    const lead=64*scale;
    for(const obstacle of obstacles){
      const near=dir>0?obstacle.left:obstacle.right;
      const far=dir>0?obstacle.right:obstacle.left;
      if((to-far)*dir<0||(near-from)*dir>lead||(far-from)*dir<=0)continue;
      const end=far+dir*Math.min(lead,(to-far)*dir);
      return {end,height:obstacle.height+40*scale};
    }
  }

  // Keep a rolling toy and its pounce in the same patch of open floor.
  function playRoom(x:number,width:number){
    let left=0,right=width;
    for(const obstacle of obstacles){
      if(obstacle.right<=x)left=obstacle.right;
      if(obstacle.left>=x)right=Math.min(right,obstacle.left);
    }
    return {left:x-left,right:right-x};
  }
  // The dock marks the start of the open floor on desktop. On phones
  // it sits below the floor, leaving the space left of the bowls free.
  const inPetalPath=(x:number)=>x>=(onPath?dock.right+42*scale:46*scale)
    &&x+64*scale<(bowl?.left??innerWidth);
  return {hop,clear,playRoom,inPetalPath,station,bowl};
}
