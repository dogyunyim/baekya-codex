import worldRaw from '../data/world_v2.json';
import { getFactionLore } from '../data/factions-lore';
import {
  getCharacterAffiliations,
  type AffiliatedFactionLink,
} from '../data/character-profiles';
import type {
  CampType,
  FactionLore,
  WorldCharacter,
  WorldData,
  WorldFaction,
  WorldLocation,
  WorldRelation,
} from '../types/story';

export const WORLD: WorldData = worldRaw as unknown as WorldData;

export const CAMP_ORDER: readonly CampType[] = [
  '정파',
  '세가',
  '사파',
  '사교',
  '황실',
  '새외',
  '중립',
];

export const CAMP_COLORS: Record<string, string> = {
  정파: '#2d6a4f',
  세가: '#2c5d8a',
  사파: '#b54632',
  사교: '#7e3a8c',
  황실: '#b58420',
  새외: '#327c85',
  중립: '#6c685e',
};

export const CAMP_DESC: Record<string, string> = {
  정파: '무림맹과 구파일방을 축으로 강호의 질서와 협의를 수호하는 정통 문파들',
  세가: '수백 년 가학과 혈맥, 지역 기반을 거느린 중원 무림의 명문 거족들',
  사파: '이익과 실리를 좇아 흑도와 녹림, 살수계를 호령하는 어둠의 세력들',
  사교: '극단적 교리와 패도로 천하를 뒤흔드는 마교·혈교·밀교 계열 세력들',
  황실: '대명 황제의 칙령 아래 강호를 감시·통제하는 관방과 금의위',
  새외: '중원 밖 빙원·설산·남만·해동 등 변방에서 독자 무학을 일군 세력들',
  중립: '특정 진영에 매이지 않고 강호의 정보·상업·의술·은거를 담당하는 이들',
};

const REALM_RANK_MAP: Array<[string, number]> = [
  ['천인합일', 100],
  ['생사경', 90],
  ['현경', 80],
  ['화경', 70],
  ['초절정', 60],
  ['절정', 50],
  ['일류', 40],
  ['이류', 30],
  ['삼류', 20],
  ['무공 없음', 10],
];

export function getRealmRank(realm?: string): number {
  if (!realm) return 0;
  for (const [key, rank] of REALM_RANK_MAP) {
    if (realm.includes(key)) return rank;
  }
  return 15;
}

export function getRealmTier(realm?: string): string {
  if (!realm) return '미상';
  for (const [key] of REALM_RANK_MAP) {
    if (realm.includes(key)) return key;
  }
  return '기타';
}

export const REALM_TIERS = [
  '천인합일',
  '생사경',
  '현경',
  '화경',
  '초절정',
  '절정',
  '일류',
  '이류',
  '삼류',
  '무공 없음',
] as const;

export const LOCATION_MAP: Map<string, WorldLocation> = new Map(
  WORLD.locations.map((loc) => [loc.id, loc])
);

export const CHARACTER_MAP: Map<string, WorldCharacter> = new Map(
  WORLD.characters.map((ch) => [ch.name, ch])
);

export const FACTION_MAP: Map<string, WorldFaction> = new Map(
  WORLD.factions.map((fac) => [fac.name, fac])
);

export function getLocation(id?: string): WorldLocation | undefined {
  if (!id) return undefined;
  return LOCATION_MAP.get(id);
}

export function getCharacter(name: string): WorldCharacter | undefined {
  return CHARACTER_MAP.get(name);
}

export function getFaction(name: string): WorldFaction | undefined {
  return FACTION_MAP.get(name);
}

export function getCampColor(camp?: string): string {
  if (!camp) return '#6c685e';
  return CAMP_COLORS[camp] ?? '#6c685e';
}

export function getPortraitUrl(ch: Pick<WorldCharacter, 'portrait'>): string {
  const raw = (ch.portrait || '').replace(/^\.?\//, '');
  if (raw.startsWith('assets/')) return `./${raw}`;
  return `./assets/portraits/${raw}`;
}

export function getBackgroundUrl(bgKey?: string): string {
  const key = bgKey && WORLD.backgrounds[bgKey] ? bgKey : 'luoyang';
  const raw = (WORLD.backgrounds[key] ?? WORLD.backgrounds.luoyang ?? '').replace(/^\.?\//, '');
  if (raw.startsWith('assets/')) return `./${raw}`;
  return `./assets/backgrounds/${raw}`;
}

export function getLocationBgKey(locationId?: string): string {
  if (!locationId) return 'luoyang';
  if (WORLD.backgrounds[locationId]) return locationId;
  const map: Record<string, string> = {
    murim: 'luoyang',
    shaolin: 'shaolin',
    huashan: 'huashan',
    wudang: 'wudang',
    sichuan: 'sichuan',
    capital: 'capital',
    shiwan: 'shiwan',
    northsea: 'northsea',
    changan: 'changan',
    xiangyang: 'luoyang',
    yangtze: 'jiangnan',
    anhui: 'jiangnan',
    zhenzhou: 'jiangnan',
    maoshan: 'jiangnan',
    hengshan: 'huashan',
    shandong: 'luoyang',
    hebei: 'luoyang',
    shanxi: 'huashan',
    gansu: 'desert',
    kunlun: 'kunlun',
    tibet: 'tibet',
    dali: 'sichuan',
    nanman: 'nanman',
    hainan: 'sea',
    namhae: 'sea',
    eastsea: 'sea',
    liaodong: 'northsea',
    changbai: 'northsea',
    haedong: 'sea',
  };
  const key = map[locationId];
  return key && WORLD.backgrounds[key] ? key : 'luoyang';
}

export function getFactionMembers(factionName: string): WorldCharacter[] {
  return WORLD.characters
    .filter((ch) => ch.faction === factionName)
    .sort((a, b) => {
      const rankDiff = getRealmRank(b.realm) - getRealmRank(a.realm);
      if (rankDiff !== 0) return rankDiff;
      return a.name.localeCompare(b.name, 'ko');
    });
}

export interface AffiliatedMemberEntry {
  character: WorldCharacter;
  note: string;
}

export function getFactionAffiliatedMembers(factionName: string): AffiliatedMemberEntry[] {
  const results: AffiliatedMemberEntry[] = [];
  for (const ch of WORLD.characters) {
    if (ch.faction === factionName) continue;
    const links: AffiliatedFactionLink[] = getCharacterAffiliations(ch.name);
    const hit = links.find((l) => l.faction === factionName);
    if (hit) {
      results.push({ character: ch, note: hit.note });
    }
  }
  return results.sort((a, b) => getRealmRank(b.character.realm) - getRealmRank(a.character.realm));
}

export function isMurimAllianceFaction(factionName: string): boolean {
  if (factionName === '무림맹') return false;
  const fac = getFaction(factionName);
  if (!fac) return false;
  return fac.camp === '정파' || fac.camp === '세가';
}

export function getMurimAllianceFactions(): {
  jeongpa: WorldFaction[];
  sega: WorldFaction[];
} {
  const jeongpa = WORLD.factions.filter(
    (f) => f.camp === '정파' && f.name !== '무림맹'
  );
  const sega = WORLD.factions.filter((f) => f.camp === '세가');
  return { jeongpa, sega };
}

export function getLocationFactions(locationId: string): WorldFaction[] {
  return WORLD.factions.filter((fac) => fac.locationId === locationId);
}

export function getLocationCharacters(locationId: string): WorldCharacter[] {
  return WORLD.characters
    .filter((ch) => ch.locationId === locationId)
    .sort((a, b) => getRealmRank(b.realm) - getRealmRank(a.realm));
}

export function getCharacterRelations(name: string): WorldRelation[] {
  return WORLD.relations.filter((rel) => rel.source === name || rel.target === name);
}

export function getFactionRelations(factionName: string): WorldRelation[] {
  const memberNames = new Set(getFactionMembers(factionName).map((m) => m.name));
  return WORLD.relations.filter(
    (rel) => memberNames.has(rel.source) || memberNames.has(rel.target)
  );
}

export function getFactionWithLore(factionName: string): {
  faction: WorldFaction | undefined;
  lore: FactionLore;
  location: WorldLocation | undefined;
  members: WorldCharacter[];
} {
  const faction = getFaction(factionName);
  const lore = getFactionLore(factionName);
  const location = getLocation(faction?.locationId);
  const members = getFactionMembers(factionName);
  return { faction, lore, location, members };
}
