export type CampType = '정파' | '세가' | '사파' | '사교' | '황실' | '새외' | '중립' | string;

export interface WorldLocation {
  id: string;
  name: string;
  region: string;
  lon: number;
  lat: number;
}

export interface WorldFaction {
  name: string;
  camp: CampType;
  locationId: string;
}

export interface WorldCharacter {
  name: string;
  title: string;
  gender?: '여' | '남' | '불명';
  age: string;
  realm: string;
  faction: string;
  camp: CampType;
  personality?: string;
  description: string;
  voice: string;
  locationId: string;
  portrait: string;
  hasPortrait: boolean;
  portraitFraming?: 'closeup' | 'upperbody';
}

export type RelationVisibility = 'public' | 'rumor' | 'secret';

export interface WorldRelation {
  source: string;
  target: string;
  kind?: string;
  visibility?: RelationVisibility;
  rumorHint?: string;
  description: string;
}

export interface WorldData {
  version: string;
  locations: WorldLocation[];
  factions: WorldFaction[];
  characters: WorldCharacter[];
  relations: WorldRelation[];
  backgrounds: Record<string, string>;
  lore: string;
  authorSecrets: string;
}

export interface FactionLore {
  role: string;
  summary: string;
  famousFor: string;
  headquarters: string;
  signatureArts: string[];
  stance: string;
  bgKey: string;
}
