export type Point = { x: number; y: number };

export type CatSurface = {
  id: string;
  kind: 'floor' | 'tree' | 'pile';
  left: number;
  right: number;
  top: number;
  bottom: number;
  /** Y coordinate of the walkable top ledge */
  ledgeY: number;
  angle?: number;
  element?: Element;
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

export type PathStep = {
  type: 'walk' | 'climb';
  from: Point;
  to: Point;
  surfaceId: string;
};
