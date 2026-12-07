import type { WorldLocation } from '../types/story';

// 중원 강호 전도 투영 및 지형 벡터 데이터
// world_v2.json의 32개 장소를 모두 정확한 대륙·열도·군도 위에 배치하는 고지도 좌표계

export const LON_MIN = 86;
export const LON_MAX = 138;
export const LAT_MIN = 16;
export const LAT_MAX = 51;

export const KX = 26;
export const KY = 30;

export const MAP_W = (LON_MAX - LON_MIN) * KX; // 1352
export const MAP_H = (LAT_MAX - LAT_MIN) * KY; // 1050

/**
 * world_v2.json 원본 데이터는 수정하지 않고, 지도 가독성과 지형 정합성을 위해
 * 밀집 지역(낙양·소림사·무림맹·화산·장안 등)과 도서·해안 지역(동영·해동·해남·십만대산 등)의
 * 표시 좌표를 대륙·열도 내부로 정확히 보정합니다.
 */
export const DISPLAY_COORDS: Record<string, [number, number]> = {
  luoyang: [111.85, 34.65],   // 낙양 (황하 남안)
  shaolin: [112.9, 33.65],    // 소림사(숭산 소실산)
  murim: [114.35, 34.45],     // 무림맹·숭산(태실산) — 중원 중심 거점
  huashan: [110.1, 34.45],    // 화산
  changan: [108.35, 34.05],   // 장안·종남
  wudang: [110.45, 32.45],    // 무당산
  xiangyang: [112.35, 31.65], // 양양·융중
  anhui: [116.85, 31.65],     // 남궁세가
  zhenzhou: [118.85, 32.85],  // 진주(장강 북안)
  maoshan: [119.85, 31.15],   // 모산(장강 남안)
  capital: [116.55, 40.35],   // 대명 황성
  hebei: [115.25, 38.45],     // 하북
  shanxi: [112.95, 39.55],    // 항산
  shiwan: [107.65, 22.25],    // 십만대산 (광서 내륙 산악)
  hainan: [109.85, 19.25],    // 해남 (해남도 중앙)
  namhae: [113.8, 19.5],      // 남해 군도 (남해 군도 중앙 섬)
  haedong: [127.45, 37.35],   // 해동 (한반도 중부 내륙)
  eastsea: [133.2, 34.85],    // 동영 (동영 열도 혼슈 서부 내륙)
};

export const SHORT_MAP_NAMES: Record<string, string> = {
  murim: '무림맹',
  shaolin: '소림사',
  sichuan: '성도·촉중',
  changan: '장안·종남',
  shandong: '산동·태산',
  dali: '점창·대리',
  tibet: '포달랍궁',
  xiangyang: '양양',
  kunlun: '곤륜',
};

export const MAJOR_HUB_IDS = new Set<string>([
  'luoyang',
  'murim',
  'capital',
  'changan',
  'sichuan',
  'anhui',
  'xiangyang',
  'nanman',
  'kunlun',
  'northsea',
  'shiwan',
  'haedong',
  'eastsea',
]);

export function projectPoint(lon: number, lat: number): [number, number] {
  return [(lon - LON_MIN) * KX, (LAT_MAX - lat) * KY];
}

export function getLocationCoords(loc: Pick<WorldLocation, 'id' | 'lon' | 'lat'>): [number, number] {
  return DISPLAY_COORDS[loc.id] ?? [loc.lon, loc.lat];
}

export function projectLocation(loc: Pick<WorldLocation, 'id' | 'lon' | 'lat'>): [number, number] {
  const [lon, lat] = getLocationCoords(loc);
  return projectPoint(lon, lat);
}

export function buildPath(pts: ReadonlyArray<[number, number]>, close = false): string {
  if (pts.length === 0) return '';
  const body = pts
    .map(([lon, lat], idx) => {
      const [x, y] = projectPoint(lon, lat);
      return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  return close ? `${body} Z` : body;
}

// 부드러운 곡선 경로 (강·관도용)
export function buildSmoothPath(pts: ReadonlyArray<[number, number]>): string {
  if (pts.length < 2) return buildPath(pts);
  const screen = pts.map(([lon, lat]) => projectPoint(lon, lat));
  let d = `M${screen[0][0].toFixed(1)} ${screen[0][1].toFixed(1)}`;
  for (let i = 1; i < screen.length - 1; i++) {
    const mx = (screen[i][0] + screen[i + 1][0]) / 2;
    const my = (screen[i][1] + screen[i + 1][1]) / 2;
    d += ` Q${screen[i][0].toFixed(1)} ${screen[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  const last = screen[screen.length - 1];
  d += ` L${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
  return d;
}

// 동아시아 해안선 (극북 연해주 → 한반도 → 요동 → 발해만 → 산동반도 → 장강하구 → 복건 → 광동 → 통킹만 → 남방 연장)
// 드래그·축소 시에도 경계가 끊기지 않도록 북·남으로 충분히 연장
export const COASTLINE: ReadonlyArray<[number, number]> = [
  [142.0, 66.0],
  [140.5, 58.0],
  [137.5, 53.5],
  [135.2, 49.0],
  [134.0, 46.5],
  [132.2, 44.0],
  [130.6, 42.4],
  [129.6, 41.2],
  [129.1, 39.8],
  [127.6, 39.2],
  [128.5, 38.0],
  [129.4, 36.2],
  [129.1, 35.1],
  [127.6, 34.7],
  [126.3, 34.5],
  [126.4, 35.9],
  [126.7, 37.3],
  [125.1, 37.9],
  [125.5, 39.0],
  [124.3, 39.8],
  [122.3, 39.2],
  [121.2, 38.8],
  [122.0, 40.3],
  [121.1, 40.8],
  [119.6, 39.9],
  [117.8, 39.0],
  [118.2, 38.1],
  [119.1, 37.2],
  [120.7, 37.8],
  [122.6, 37.4],
  [121.6, 36.6],
  [120.3, 36.0],
  [119.3, 35.0],
  [120.3, 33.8],
  [121.1, 32.5],
  [121.9, 31.4],
  [121.4, 30.4],
  [122.1, 29.8],
  [121.6, 28.5],
  [120.6, 27.1],
  [119.6, 25.8],
  [118.2, 24.4],
  [116.7, 23.2],
  [114.6, 22.4],
  [113.5, 22.1],
  [111.5, 21.6],
  [110.4, 21.1],
  [110.1, 20.2],
  [109.6, 21.4],
  [108.1, 21.5],
  [106.8, 20.7],
  [105.9, 19.3],
  [106.5, 17.5],
  [108.4, 14.5],
  [109.2, 10.5],
  [107.0, 4.0],
];

// 바다 영역은 동쪽·남쪽·북쪽으로 광활하게 덮어 드래그해도 절대 끊기지 않음
export const SEA_POLYGON: ReadonlyArray<[number, number]> = [
  ...COASTLINE,
  [195, 4.0],
  [195, 66.0],
];

export const HAINAN_ISLAND: ReadonlyArray<[number, number]> = [
  [108.65, 19.3],
  [109.3, 18.35],
  [110.2, 18.45],
  [111.0, 19.6],
  [110.55, 20.1],
  [109.5, 19.95],
  [108.7, 19.6],
];

// 남해 군도 (남해태양궁 본거지 도서군)
export const NAMHAE_ISLANDS: ReadonlyArray<ReadonlyArray<[number, number]>> = [
  [
    [113.25, 19.55],
    [113.75, 19.15],
    [114.35, 19.4],
    [114.2, 19.85],
    [113.55, 19.9],
  ],
  [
    [114.6, 19.75],
    [114.95, 19.65],
    [115.05, 19.95],
    [114.7, 20.02],
  ],
  [
    [112.75, 19.15],
    [113.1, 19.05],
    [113.15, 19.3],
    [112.82, 19.35],
  ],
];

export const TAIWAN_ISLAND: ReadonlyArray<[number, number]> = [
  [120.3, 22.6],
  [120.8, 21.95],
  [121.5, 23.4],
  [121.9, 25.1],
  [121.2, 25.1],
  [120.2, 23.7],
];

export const JEJU_ISLAND: ReadonlyArray<[number, number]> = [
  [126.2, 33.3],
  [126.6, 33.2],
  [126.9, 33.5],
  [126.5, 33.55],
];

// 동영 열도 (규슈 · 시코쿠 · 혼슈) — 동영(eastsea) 핀이 혼슈 내륙에 정확히 안착
export const JAPAN_KYUSHU: ReadonlyArray<[number, number]> = [
  [129.6, 33.4],
  [129.9, 32.1],
  [130.5, 31.1],
  [131.3, 31.4],
  [131.9, 33.0],
  [131.1, 33.9],
  [130.2, 33.8],
];

export const JAPAN_SHIKOKU: ReadonlyArray<[number, number]> = [
  [132.1, 33.4],
  [132.8, 32.8],
  [134.1, 33.2],
  [134.7, 34.0],
  [133.5, 34.2],
  [132.4, 33.9],
];

export const JAPAN_WEST_HONSHU: ReadonlyArray<[number, number]> = [
  [130.9, 34.0],
  [132.2, 34.15],
  [134.2, 34.55],
  [135.5, 33.8],
  [137.0, 34.6],
  [139.5, 35.1],
  [140.8, 36.8],
  [141.6, 39.5],
  [141.2, 41.3],
  [140.0, 41.0],
  [139.6, 38.8],
  [137.4, 37.2],
  [135.8, 35.8],
  [133.4, 35.6],
  [131.6, 34.8],
];

// 황하
export const YELLOW_RIVER: ReadonlyArray<[number, number]> = [
  [95.8, 35.0],
  [99.5, 35.6],
  [102.5, 36.0],
  [104.8, 36.8],
  [106.4, 39.2],
  [108.2, 40.7],
  [111.1, 40.3],
  [111.1, 38.2],
  [110.4, 35.6],
  [110.3, 34.6],
  [112.4, 34.9],
  [114.6, 35.0],
  [116.5, 35.9],
  [118.6, 37.7],
];

// 장강
export const YANGTZE_RIVER: ReadonlyArray<[number, number]> = [
  [91.2, 33.4],
  [96.5, 32.8],
  [99.5, 29.5],
  [101.8, 26.5],
  [104.5, 28.7],
  [106.8, 29.6],
  [109.8, 30.9],
  [111.5, 30.5],
  [113.0, 29.6],
  [114.4, 30.6],
  [116.1, 29.8],
  [117.7, 30.9],
  [119.0, 32.1],
  [120.3, 32.0],
  [121.7, 31.4],
];

// 주강(남방 수계)
export const PEARL_RIVER: ReadonlyArray<[number, number]> = [
  [104.5, 24.5],
  [107.6, 23.4],
  [110.5, 23.4],
  [112.5, 23.1],
  [113.6, 22.3],
];

// 만리장성
export const GREAT_WALL: ReadonlyArray<[number, number]> = [
  [98.2, 39.8],
  [101.5, 38.6],
  [104.2, 37.8],
  [106.6, 38.4],
  [109.8, 39.2],
  [112.6, 39.9],
  [115.6, 40.6],
  [117.8, 40.4],
  [119.8, 40.0],
];

// 주요 강호 관도 및 수로 연결선 (지명 ID 쌍)
export const JIANGHU_ROADS: ReadonlyArray<[string, string]> = [
  ['luoyang', 'shaolin'],
  ['shaolin', 'murim'],
  ['luoyang', 'huashan'],
  ['huashan', 'changan'],
  ['changan', 'gansu'],
  ['gansu', 'kunlun'],
  ['luoyang', 'xiangyang'],
  ['xiangyang', 'wudang'],
  ['xiangyang', 'yangtze'],
  ['yangtze', 'hengshan'],
  ['yangtze', 'anhui'],
  ['anhui', 'zhenzhou'],
  ['zhenzhou', 'maoshan'],
  ['luoyang', 'hebei'],
  ['hebei', 'capital'],
  ['hebei', 'shandong'],
  ['hebei', 'shanxi'],
  ['capital', 'liaodong'],
  ['liaodong', 'changbai'],
  ['liaodong', 'haedong'],
  ['haedong', 'eastsea'],
  ['changan', 'sichuan'],
  ['sichuan', 'dali'],
  ['dali', 'nanman'],
  ['nanman', 'shiwan'],
  ['hengshan', 'shiwan'],
  ['shiwan', 'hainan'],
  ['hainan', 'namhae'],
];

// 수묵 산맥 기호 좌표 [lon, lat, scale]
export const MOUNTAINS: ReadonlyArray<[number, number, number]> = [
  [89.5, 34.5, 1.2],
  [92.8, 35.8, 1.1],
  [96.2, 36.8, 1.0],
  [90.2, 31.2, 1.15],
  [94.2, 30.8, 1.0],
  [98.5, 32.0, 1.0],
  [101.5, 33.4, 0.95],
  [105.5, 33.7, 0.95],
  [108.8, 33.3, 0.9],
  [112.5, 36.8, 0.9],
  [113.8, 38.4, 0.85],
  [101.2, 27.6, 1.0],
  [106.2, 26.0, 0.95],
  [110.8, 25.0, 0.9],
  [116.5, 27.2, 0.9],
  [127.6, 41.4, 1.05],
  [123.5, 45.2, 1.0],
];

// 고지도 지명 워터마크 [라벨, lon, lat, size]
export const REGION_WATERMARKS: ReadonlyArray<[string, number, number, number]> = [
  ['中 原', 113.8, 33.2, 22],
  ['西 域', 90.8, 39.2, 20],
  ['雪 域', 90.5, 28.0, 19],
  ['大 漠', 105.2, 43.8, 21],
  ['北 海', 120.5, 47.6, 19],
  ['遼 東', 123.2, 43.4, 17],
  ['南 蠻', 99.6, 20.6, 18],
  ['東 海', 125.0, 29.8, 20],
  ['南 海', 117.2, 18.2, 20],
  ['黃 海', 123.2, 35.4, 15],
];

// 밀집 지역 글자 겹침 방지를 위한 개별 라벨 배치 [dx, dy, anchor]
export const LABEL_OFFSETS: Record<string, [number, number, 'start' | 'middle' | 'end']> = {
  luoyang: [0, -14, 'middle'],
  shaolin: [0, 20, 'middle'],
  murim: [14, -10, 'start'],
  huashan: [-12, -5, 'end'],
  changan: [-12, 12, 'end'],
  capital: [12, -7, 'start'],
  hebei: [12, 8, 'start'],
  shanxi: [-12, -4, 'end'],
  anhui: [-12, 6, 'end'],
  zhenzhou: [0, -14, 'middle'],
  maoshan: [12, 8, 'start'],
  xiangyang: [-12, 6, 'end'],
  wudang: [-12, -6, 'end'],
  yangtze: [12, 6, 'start'],
  sichuan: [-12, 4, 'end'],
  kunlun: [0, -14, 'middle'],
  tibet: [0, -14, 'middle'],
  northsea: [0, -14, 'middle'],
  hainan: [-12, 5, 'end'],
  namhae: [12, 5, 'start'],
  eastsea: [0, -15, 'middle'],
  haedong: [12, 4, 'start'],
  changbai: [12, 4, 'start'],
};
