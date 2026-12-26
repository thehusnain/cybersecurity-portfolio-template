export type Point = { x: number; y: number };

export type SurfaceKind =
  | 'floor'
  | 'tree'
  | 'name'
  | 'tagline'
  | 'terminal'
  | 'flower'
  | 'window';

export type CatSurface = {
  id: string;
  kind: SurfaceKind;
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** Y coordinate of the walkable top ledge */
  ledgeY: number;
  /** Whether the cat may climb the left/right edges */
  climbLeft: boolean;
  climbRight: boolean;
  /** If true, the user is actively typing inside or interacting with this surface */
  avoid: boolean;
  /** Optional DOM element reference for live tracking / scratching */
  element?: Element;
  /** Optional priority bias for resting/perching */
  perchBias: number;
};

export type CatClip =
  | 'idle'
  | 'breathe'
  | 'blink'
  | 'walk'
  | 'trot'
  | 'run'
  | 'turn'
  | 'crouch'
  | 'jump_up'
  | 'jump_across'
  | 'jump_down'
  | 'climb'
  | 'hang'
  | 'pull_up'
  | 'fall'
  | 'land'
  | 'get_up'
  | 'sit'
  | 'lie_down'
  | 'sleep'
  | 'stretch'
  | 'yawn'
  | 'groom'
  | 'scratch'
  | 'paw_swipe'
  | 'pounce'
  | 'held'
  | 'drink';

export type CatBehaviorState =
  | 'idle'
  | 'sit'
  | 'walk'
  | 'trot'
  | 'run'
  | 'turn'
  | 'crouch'
  | 'jump'
  | 'climb'
  | 'hang'
  | 'pull_up'
  | 'fall'
  | 'land_low'
  | 'land_high'
  | 'get_up'
  | 'held'
  | 'lie_down'
  | 'sleep'
  | 'stretch'
  | 'yawn'
  | 'groom'
  | 'scratch'
  | 'paw_swipe'
  | 'pounce'
  | 'follow_wait'
  | 'unreachable'
  | 'pet'
  | 'meow'
  | 'drink';

export type CatMood = 'calm' | 'happy' | 'curious' | 'playful' | 'sleepy' | 'annoyed' | 'startled';

export type CatNeeds = {
  energy: number;
  curiosity: number;
  playfulness: number;
  affection: number;
};

export type NavNode = {
  id: string;
  surfaceId: string;
  x: number;
  y: number;
  side?: 'left' | 'right' | 'top';
};

export type NavEdgeType =
  | 'walk'
  | 'jump_up'
  | 'jump_across'
  | 'jump_down'
  | 'climb'
  | 'hang'
  | 'pull_up'
  | 'drop_down';

export type NavEdge = {
  from: string;
  to: string;
  type: NavEdgeType;
  cost: number;
  side?: 'left' | 'right';
  surfaceId?: string;
};

export type PathStep = {
  type: NavEdgeType;
  from: Point;
  to: Point;
  surfaceId: string;
  side?: 'left' | 'right';
};

export type PathPlan = {
  steps: PathStep[];
  reachable: boolean;
  targetSurfaceId: string;
  closestPoint: Point;
};

export type CatDebugSnapshot = {
  state: CatBehaviorState;
  mood: CatMood;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  supportId: string | null;
  follow: boolean;
  reducedMotion: boolean;
  needs: CatNeeds;
  surfaces: CatSurface[];
  edges: NavEdge[];
  nodes: NavNode[];
  path: PathStep[];
  targetPoint: Point | null;
  clipWeights: Partial<Record<CatClip, number>>;
  shadowY: number;
  fallPeakHeight: number;
};
