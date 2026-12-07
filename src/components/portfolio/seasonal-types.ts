export const seasonValues=['spring','summer','autumn','winter'] as const;
export type Season=typeof seasonValues[number];
