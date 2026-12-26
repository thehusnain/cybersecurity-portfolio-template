import {trunkGrip} from './tree-geometry';
import type {CatSurface,NavEdge,NavNode,PathPlan,PathStep,Point} from './cat-types';
import {clampToSurface,minHeadroom,nearestSurfacePoint} from './cat-surfaces';

const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));

export type NavGraph={
  nodes:NavNode[];
  edges:NavEdge[];
  byId:Map<string,NavNode>;
  adj:Map<string,NavEdge[]>;
};

/** Limits for believable feline leaps (scaled to viewport cat size). */
export function jumpLimits(scale:number){
  return {
    maxUp:250*scale,
    maxAcross:340*scale,
    maxDrop:540*scale,
  };
}

/**
 * Builds a reachability graph across all non-avoid surfaces:
 * - walk edges along each surface
 * - climb/hang/pull_up edges on climbable terminal and window sides
 * - bounded jump_up / jump_across / jump_down / drop_down edges
 */
export function buildNavGraph(surfaces:CatSurface[],scale:number):NavGraph{
  const nodes:NavNode[]=[];
  const edges:NavEdge[]=[];
  const byId=new Map<string,NavNode>();
  const adj=new Map<string,NavEdge[]>();
  const limits=jumpLimits(scale);

  const addNode=(node:NavNode)=>{
    nodes.push(node);
    byId.set(node.id,node);
    adj.set(node.id,[]);
  };
  const addEdge=(edge:NavEdge)=>{
    edges.push(edge);
    adj.get(edge.from)?.push(edge);
  };

  const walkable=surfaces.filter(s=>!s.avoid&&s.right-s.left>=18);

  for(const s of walkable){
    const span=s.right-s.left;
    const step=s.kind==='floor'?Math.max(110,span/8):Math.max(85,span/3);
    const count=Math.max(2,Math.min(9,Math.ceil(span/step)+1));
    const ids:string[]=[];
    for(let i=0;i<count;i++){
      const t=i/(count-1);
      const rawX=s.left+t*span;
      const x=s.kind==='floor'?clamp(rawX,s.left+26,s.right-26):clampToSurface(rawX,s,10);
      const id=`${s.id}:${i}`;
      addNode({id,surfaceId:s.id,x,y:s.ledgeY,side:'top'});
      ids.push(id);
    }
    for(let i=0;i<ids.length-1;i++){
      const a=byId.get(ids[i])!;
      const b=byId.get(ids[i+1])!;
      const cost=Math.hypot(b.x-a.x,b.y-a.y);
      addEdge({from:a.id,to:b.id,type:'walk',cost,surfaceId:s.id});
      addEdge({from:b.id,to:a.id,type:'walk',cost,surfaceId:s.id});
    }
  }

  // Inter-surface jumps, climbs, and drop-downs.
  for(const a of nodes){
    for(const b of nodes){
      if(a.surfaceId===b.surfaceId)continue;
      const dx=Math.abs(b.x-a.x);
      const dy=b.y-a.y; // negative = going UP
      const dist=Math.hypot(dx,dy);
      const sb=surfaces.find(s=>s.id===b.surfaceId)!;

      // Vertical climb + hang + pull-up along the side of any climbable surface.
      if(dy<-38*scale&&dy>-620*scale){
        const nearLeft=sb.climbLeft&&Math.abs(a.x-(sb.left-14*scale))<240*scale&&Math.abs(b.x-sb.left)<64;
        const nearRight=sb.climbRight&&Math.abs(a.x-(sb.right+14*scale))<240*scale&&Math.abs(b.x-sb.right)<64;
        if(nearLeft||nearRight){
          addEdge({
            from:a.id,
            to:b.id,
            type:'climb',
            cost:dist*1.12+28,
            side:nearLeft?'left':'right',
            surfaceId:b.surfaceId,
          });
          continue;
        }
      }

      // Bounded jump upward.
      if(dy<-14&&-dy<=limits.maxUp&&dx<=limits.maxAcross*0.92){
        addEdge({
          from:a.id,
          to:b.id,
          type:'jump_up',
          cost:dist*1.28+45,
          surfaceId:b.surfaceId,
        });
        continue;
      }

      // Bounded horizontal jump across gap between ledges.
      if(Math.abs(dy)<=48*scale&&dx>=22&&dx<=limits.maxAcross){
        addEdge({
          from:a.id,
          to:b.id,
          type:'jump_across',
          cost:dist*1.18+32,
          surfaceId:b.surfaceId,
        });
        continue;
      }

      // Jump or drop downward.
      if(dy>14&&dy<=limits.maxDrop&&dx<=limits.maxAcross*1.15){
        const type=dx<48*scale&&dy>70*scale?'drop_down':'jump_down';
        addEdge({
          from:a.id,
          to:b.id,
          type,
          cost:dist*1.05+22,
          surfaceId:b.surfaceId,
        });
      }
    }
  }

  return {nodes,edges,byId,adj};
}

function closestNodeTo(point:Point,graph:NavGraph,preferSurfaceId?:string){
  let best:NavNode|null=null;
  let bestDist=Infinity;
  for(const n of graph.nodes){
    if(preferSurfaceId&&n.surfaceId!==preferSurfaceId)continue;
    const d=Math.hypot(n.x-point.x,n.y-point.y);
    if(d<bestDist){bestDist=d;best=n;}
  }
  return best;
}

/**
 * Runs A* across the surface graph from the cat's current position to the target point.
 * When the exact target is unreachable, returns a path to the closest reachable node
 * along with `reachable: false` so the cat can look up and swipe/meow.
 */
export function findCatPath(
  start:Point,
  startSurfaceId:string|null,
  goal:Point,
  surfaces:CatSurface[],
  graph:NavGraph,
  scale:number
):PathPlan|null{
  if(!graph.nodes.length)return null;
  const startNode=(startSurfaceId?closestNodeTo(start,graph,startSurfaceId):null)??closestNodeTo(start,graph);
  const nearest=nearestSurfacePoint(goal,surfaces);
  if(!startNode||!nearest)return null;

  const targetNode=closestNodeTo(nearest.point,graph,nearest.surface.id)??closestNodeTo(nearest.point,graph);
  if(!targetNode)return null;

  const exactReachable=nearest.dist<=58*scale;

  // A* search.
  const open=new Set<string>([startNode.id]);
  const cameFrom=new Map<string,{prev:string;edge:NavEdge}>();
  const gScore=new Map<string,number>([[startNode.id,0]]);
  const fScore=new Map<string,number>([[startNode.id,Math.hypot(targetNode.x-startNode.x,targetNode.y-startNode.y)]]);

  let closestVisited=startNode;
  let closestGoalDist=Math.hypot(targetNode.x-startNode.x,targetNode.y-startNode.y);

  let found=false;
  while(open.size>0){
    let currentId='';
    let lowestF=Infinity;
    for(const id of open){
      const f=fScore.get(id)??Infinity;
      if(f<lowestF){lowestF=f;currentId=id;}
    }
    if(currentId===targetNode.id){found=true;break;}
    open.delete(currentId);

    const curNode=graph.byId.get(currentId)!;
    const dGoal=Math.hypot(targetNode.x-curNode.x,targetNode.y-curNode.y);
    if(dGoal<closestGoalDist){closestGoalDist=dGoal;closestVisited=curNode;}

    const neighbors=graph.adj.get(currentId)??[];
    for(const edge of neighbors){
      const tentative=(gScore.get(currentId)??Infinity)+edge.cost;
      if(tentative<(gScore.get(edge.to)??Infinity)){
        cameFrom.set(edge.to,{prev:currentId,edge});
        gScore.set(edge.to,tentative);
        const nb=graph.byId.get(edge.to)!;
        fScore.set(edge.to,tentative+Math.hypot(targetNode.x-nb.x,targetNode.y-nb.y));
        open.add(edge.to);
      }
    }
  }

  const endNode=found?targetNode:closestVisited;
  const rawSteps:PathStep[]=[];
  let cursor=endNode.id;
  while(cameFrom.has(cursor)){
    const {prev,edge}=cameFrom.get(cursor)!;
    const fromNode=graph.byId.get(prev)!;
    const toNode=graph.byId.get(cursor)!;
    rawSteps.push({
      type:edge.type,
      from:{x:fromNode.x,y:fromNode.y},
      to:{x:toNode.x,y:toNode.y},
      surfaceId:toNode.surfaceId,
      side:edge.side,
    });
    cursor=prev;
  }
  rawSteps.reverse();

  // Merge consecutive walk steps on the same surface for smooth continuous travel.
  const steps:PathStep[]=[];
  for(const s of rawSteps){
    const last=steps.at(-1);
    if(last&&last.type==='walk'&&s.type==='walk'&&last.surfaceId===s.surfaceId){
      last.to=s.to;
    }else{
      steps.push({...s});
    }
  }

  // Adjust final point to match the exact requested spot on the target surface.
  if(found&&nearest.surface.id===endNode.surfaceId){
    const exactPt=clampToSurface(goal.x,nearest.surface,12);
    const last=steps.at(-1);
    if(last&&last.type==='walk'){
      last.to={x:exactPt,y:nearest.surface.ledgeY};
    }else if(Math.hypot(exactPt-endNode.x,nearest.surface.ledgeY-endNode.y)>8){
      steps.push({
        type:'walk',
        from:{x:endNode.x,y:endNode.y},
        to:{x:exactPt,y:nearest.surface.ledgeY},
        surfaceId:nearest.surface.id,
      });
    }
  }

  return {
    steps,
    reachable:found&&exactReachable,
    targetSurfaceId:endNode.surfaceId,
    closestPoint:{x:endNode.x,y:endNode.y},
  };
}

export type FollowClimbRail={
  x:number;
  y:number;
  base:number;
  facing:number;
  surfaceId:string;
};

/**
 * Finds a climbable vertical rail when the visitor moves the mouse above the floor
 * near the trunk, Terminal, name or an open window.
 * Always clamps the top Y >= minHeadroom(scale) so the full cat stays on screen.
 */
export function findFollowClimbRail(
  pointer:Point,
  surfaces:CatSurface[],
  scale:number,
  width:number,
  floorY:number,
  height:number
):FollowClimbRail|null{
  const reach=42*scale;
  const top=minHeadroom(scale);
  const base=floorY-36*scale;
  if(pointer.y>=floorY-46*scale||base<top)return null;

  const tree=surfaces.find(s=>s.kind==='tree');
  if(tree&&(pointer.x>=width-98*scale||(pointer.x>=tree.left&&pointer.y<tree.bottom+36*scale))){
    const foot=clamp(floorY-152*scale,tree.ledgeY+80*scale,base);
    return {
      x:trunkGrip(tree,foot,width,height,scale).x,
      y:clamp(pointer.y+84*scale,tree.ledgeY+80*scale,base),
      base:foot,facing:1,surfaceId:tree.id,
    };
  }

  let best:CatSurface|null=null;
  let bestScore=Infinity;
  for(const s of surfaces){
    if(s.kind==='floor'||s.avoid)continue;
    if(!s.climbLeft&&!s.climbRight)continue;
    const dx=Math.max(0,s.left-pointer.x,pointer.x-s.right);
    const dy=Math.max(0,s.top-pointer.y,pointer.y-s.bottom);
    if(dx>95*scale||dy>110*scale)continue;
    const score=dx*dx+dy*dy;
    if(score<bestScore){
      bestScore=score;
      best=s;
    }
  }

  if(best){
    const climbRight=best.climbRight&&(!best.climbLeft||pointer.x>=(best.left+best.right)/2);
    const facing=climbRight?-1:1;
    const railX=climbRight?best.right+reach*0.85:best.left-reach*0.85;
    // Climb up toward the cursor height (or the surface top), always keeping full head visible.
    const targetY=clamp(pointer.y+84*scale,top,base);
    return {
      x:clamp(railX,reach,width-reach),
      y:targetY,
      base:clamp(best.bottom,targetY,base),
      facing,
      surfaceId:best.id,
    };
  }

  return null;
}
