import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildPath,
  buildSmoothPath,
  COASTLINE,
  GREAT_WALL,
  HAINAN_ISLAND,
  JAPAN_KYUSHU,
  JAPAN_SHIKOKU,
  JAPAN_WEST_HONSHU,
  JEJU_ISLAND,
  JIANGHU_ROADS,
  LABEL_OFFSETS,
  MAJOR_HUB_IDS,
  MAP_H,
  MAP_W,
  MOUNTAINS,
  NAMHAE_ISLANDS,
  PEARL_RIVER,
  projectLocation,
  projectPoint,
  REGION_WATERMARKS,
  SEA_POLYGON,
  SHORT_MAP_NAMES,
  TAIWAN_ISLAND,
  YANGTZE_RIVER,
  YELLOW_RIVER,
} from '../lib/map-geometry';
import { PortraitImage } from './PortraitImage';
import {
  CAMP_ORDER,
  getBackgroundUrl,
  getCampColor,
  getFactionAffiliatedMembers,
  getFactionMembers,
  getLocation,
  getLocationBgKey,
  getLocationCharacters,
  getLocationFactions,
  WORLD,
} from '../lib/world';
import { getFactionLore } from '../data/factions-lore';
import type { CampType, WorldCharacter, WorldFaction } from '../types/story';

interface AtlasViewProps {
  selectedLocationId: string;
  onSelectLocation: (locId: string) => void;
  onSelectFaction: (factionName: string) => void;
  onSelectCharacter: (charName: string) => void;
}

const QUICK_HUBS = [
  { id: 'murim', label: '무림맹' },
  { id: 'luoyang', label: '낙양' },
  { id: 'shaolin', label: '소림사' },
  { id: 'huashan', label: '화산' },
  { id: 'capital', label: '황성' },
  { id: 'sichuan', label: '촉중' },
  { id: 'shiwan', label: '십만대산' },
  { id: 'northsea', label: '북해' },
  { id: 'haedong', label: '해동' },
  { id: 'eastsea', label: '동영' },
];

const MIN_ZOOM = 0.42;
const MAX_ZOOM = 3.0;

export const AtlasView: React.FC<AtlasViewProps> = ({
  selectedLocationId,
  onSelectLocation,
  onSelectFaction,
  onSelectCharacter,
}) => {
  const [campFilter, setCampFilter] = useState<CampType | '전체'>('전체');
  const [query, setQuery] = useState('');
  const [zoom, setZoom] = useState(1.1);
  const [pan, setPan] = useState({ x: -160, y: -120 });
  const [dragging, setDragging] = useState(false);

  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  zoomRef.current = zoom;
  panRef.current = pan;

  const dragStart = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const activePointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStart = useRef<{
    dist: number;
    zoom: number;
    midX: number;
    midY: number;
    panX: number;
    panY: number;
  } | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const seaPath = useMemo(() => buildPath(SEA_POLYGON, true), []);
  const coastPath = useMemo(() => buildPath(COASTLINE, false), []);
  const hainanPath = useMemo(() => buildPath(HAINAN_ISLAND, true), []);
  const namhaePaths = useMemo(
    () => NAMHAE_ISLANDS.map((poly) => buildPath(poly, true)),
    []
  );
  const taiwanPath = useMemo(() => buildPath(TAIWAN_ISLAND, true), []);
  const jejuPath = useMemo(() => buildPath(JEJU_ISLAND, true), []);
  const kyushuPath = useMemo(() => buildPath(JAPAN_KYUSHU, true), []);
  const shikokuPath = useMemo(() => buildPath(JAPAN_SHIKOKU, true), []);
  const honshuPath = useMemo(() => buildPath(JAPAN_WEST_HONSHU, true), []);
  const yellowRiverPath = useMemo(() => buildSmoothPath(YELLOW_RIVER), []);
  const yangtzePath = useMemo(() => buildSmoothPath(YANGTZE_RIVER), []);
  const pearlRiverPath = useMemo(() => buildSmoothPath(PEARL_RIVER), []);
  const greatWallPath = useMemo(() => buildSmoothPath(GREAT_WALL), []);

  const roadPaths = useMemo(() => {
    return JIANGHU_ROADS.map(([aId, bId]) => {
      const a = getLocation(aId);
      const b = getLocation(bId);
      if (!a || !b) return null;
      const [ax, ay] = projectLocation(a);
      const [bx, by] = projectLocation(b);
      return { key: `${aId}-${bId}`, ax, ay, bx, by };
    }).filter(Boolean) as Array<{ key: string; ax: number; ay: number; bx: number; by: number }>;
  }, []);

  const locationMeta = useMemo(() => {
    const map = new Map<
      string,
      { factions: WorldFaction[]; primaryCamp: string; camps: Set<string>; memberCount: number }
    >();
    for (const loc of WORLD.locations) {
      const factions = getLocationFactions(loc.id);
      const camps = new Set(factions.map((f) => f.camp));
      const primaryCamp = factions[0]?.camp ?? '중립';
      const memberCount = getLocationCharacters(loc.id).length;
      map.set(loc.id, { factions, primaryCamp, camps, memberCount });
    }
    return map;
  }, []);

  const q = query.trim().toLowerCase();

  const matchingLocationIds = useMemo(() => {
    const matched = new Set<string>();
    for (const loc of WORLD.locations) {
      const meta = locationMeta.get(loc.id);
      const campOk =
        campFilter === '전체' || (meta && meta.camps.has(campFilter));
      if (!campOk) continue;

      if (!q) {
        matched.add(loc.id);
        continue;
      }

      const locMatch =
        loc.name.toLowerCase().includes(q) || loc.region.toLowerCase().includes(q);
      const facMatch =
        meta?.factions.some((f) => {
          const lore = getFactionLore(f.name);
          return (
            f.name.toLowerCase().includes(q) ||
            lore.role.toLowerCase().includes(q) ||
            lore.famousFor.toLowerCase().includes(q)
          );
        }) ?? false;

      if (locMatch || facMatch) {
        matched.add(loc.id);
      }
    }
    return matched;
  }, [campFilter, q, locationMeta]);

  // 드래그 시 지도가 완전히 화면 밖으로 사라지지 않도록 부드러운 경계 유지
  const clampPan = useCallback(
    (nextX: number, nextY: number, z: number) => {
      const el = viewportRef.current;
      if (!el) return { x: nextX, y: nextY };
      const rect = el.getBoundingClientRect();
      const padX = rect.width * 0.45;
      const padY = rect.height * 0.45;
      const minX = rect.width - (MAP_W + 260) * z - padX;
      const maxX = 240 * z + padX;
      const minY = rect.height - (MAP_H + 180) * z - padY;
      const maxY = 180 * z + padY;
      return {
        x: Math.min(maxX, Math.max(minX, nextX)),
        y: Math.min(maxY, Math.max(minY, nextY)),
      };
    },
    []
  );

  const centerOnLocation = useCallback(
    (locId: string, targetZoom?: number) => {
      const loc = getLocation(locId);
      const el = viewportRef.current;
      if (!loc || !el) return;
      const [lx, ly] = projectLocation(loc);
      const rect = el.getBoundingClientRect();
      const z = targetZoom ?? Math.max(zoomRef.current, 1.25);
      if (targetZoom !== undefined) setZoom(z);
      const nextX = rect.width / 2 - lx * z;
      const nextY = rect.height / 2 - ly * z;
      setPan(clampPan(nextX, nextY, z));
    },
    [clampPan]
  );

  useEffect(() => {
    if (!selectedLocationId) return;
    const timer = window.setTimeout(() => {
      centerOnLocation(selectedLocationId);
    }, 40);
    return () => window.clearTimeout(timer);
  }, [selectedLocationId, centerOnLocation]);

  // 마우스 휠 확대/축소 (페이지 스크롤과 충돌 없이 커서 기준 확대/축소)
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const curZoom = zoomRef.current;
      const curPan = panRef.current;
      const factor = e.deltaY < 0 ? 1.15 : 0.87;
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, curZoom * factor));
      const ratio = nextZoom / curZoom;
      const nextX = mx - (mx - curPan.x) * ratio;
      const nextY = my - (my - curPan.y) * ratio;
      setZoom(nextZoom);
      setPan(clampPan(nextX, nextY, nextZoom));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [clampPan]);

  const zoomAroundCenter = (factor: number) => {
    const el = viewportRef.current;
    const curZoom = zoomRef.current;
    const curPan = panRef.current;
    const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, curZoom * factor));
    if (!el) {
      setZoom(nextZoom);
      return;
    }
    const rect = el.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const ratio = nextZoom / curZoom;
    setZoom(nextZoom);
    setPan(
      clampPan(
        cx - (cx - curPan.x) * ratio,
        cy - (cy - curPan.y) * ratio,
        nextZoom
      )
    );
  };

  const handleResetView = () => {
    const el = viewportRef.current;
    if (!el) {
      setZoom(0.75);
      setPan({ x: 0, y: 0 });
      return;
    }
    const rect = el.getBoundingClientRect();
    // 모든 32개 거점(서역~동영, 북해~남해)이 한눈에 들어오도록 맞춤
    const fitZoom = Math.min((rect.width - 32) / MAP_W, (rect.height - 32) / MAP_H, 1.05);
    const z = Math.max(MIN_ZOOM, fitZoom);
    setZoom(z);
    setPan({
      x: (rect.width - MAP_W * z) / 2,
      y: (rect.height - MAP_H * z) / 2,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, .atlas-pin')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.current.size === 2) {
      const pts = Array.from(activePointers.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = e.currentTarget.getBoundingClientRect();
      pinchStart.current = {
        dist: Math.max(10, dist),
        zoom: zoomRef.current,
        midX: (pts[0].x + pts[1].x) / 2 - rect.left,
        midY: (pts[0].y + pts[1].y) / 2 - rect.top,
        panX: panRef.current.x,
        panY: panRef.current.y,
      };
      dragStart.current = null;
      setDragging(true);
      return;
    }

    setDragging(true);
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      panX: panRef.current.x,
      panY: panRef.current.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointers.current.has(e.pointerId)) return;
    activePointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (activePointers.current.size === 2 && pinchStart.current) {
      const pts = Array.from(activePointers.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const p = pinchStart.current;
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, p.zoom * (dist / p.dist)));
      const ratio = nextZoom / p.zoom;
      const nextX = p.midX - (p.midX - p.panX) * ratio;
      const nextY = p.midY - (p.midY - p.panY) * ratio;
      setZoom(nextZoom);
      setPan(clampPan(nextX, nextY, nextZoom));
      return;
    }

    if (!dragging || !dragStart.current) return;
    const nextX = dragStart.current.panX + (e.clientX - dragStart.current.x);
    const nextY = dragStart.current.panY + (e.clientY - dragStart.current.y);
    setPan(clampPan(nextX, nextY, zoomRef.current));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointers.current.delete(e.pointerId);
    if (activePointers.current.size < 2) {
      pinchStart.current = null;
    }
    if (activePointers.current.size === 0) {
      setDragging(false);
      dragStart.current = null;
    }
  };

  const selectedLoc = getLocation(selectedLocationId) ?? WORLD.locations[0];
  const selectedFactions = useMemo(() => {
    const all = getLocationFactions(selectedLoc.id);
    if (campFilter === '전체') return all;
    return all.filter((f) => f.camp === campFilter);
  }, [selectedLoc.id, campFilter]);

  const allLocFactions = useMemo(
    () => getLocationFactions(selectedLoc.id),
    [selectedLoc.id]
  );

  const wanderingChars: WorldCharacter[] = useMemo(() => {
    const facNames = new Set(allLocFactions.map((f) => f.name));
    return getLocationCharacters(selectedLoc.id).filter(
      (ch) => !facNames.has(ch.faction)
    );
  }, [selectedLoc.id, allLocFactions]);

  const bgKey =
    allLocFactions.length > 0
      ? getFactionLore(allLocFactions[0].name).bgKey
      : getLocationBgKey(selectedLoc.id);

  return (
    <div className="atlas-layout">
      <section className="atlas-map-panel">
        <div className="atlas-toolbar">
          <div className="atlas-search-wrap">
            <input
              type="search"
              className="codex-input"
              placeholder="지역·세력·특징 검색 (예: 낙양, 소림사, 동영, 암기, 정보)..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="camp-chips" role="group" aria-label="진영 필터">
            <button
              type="button"
              className={`chip ${campFilter === '전체' ? 'is-active' : ''}`}
              onClick={() => setCampFilter('전체')}
            >
              전체 ({WORLD.locations.length})
            </button>
            {CAMP_ORDER.map((camp) => (
              <button
                key={camp}
                type="button"
                className={`chip ${campFilter === camp ? 'is-active' : ''}`}
                style={
                  campFilter === camp
                    ? { backgroundColor: getCampColor(camp), borderColor: getCampColor(camp), color: '#fff' }
                    : undefined
                }
                onClick={() => setCampFilter(camp)}
              >
                <span
                  className="chip-dot"
                  style={{ backgroundColor: getCampColor(camp) }}
                />
                {camp}
              </button>
            ))}
          </div>
        </div>

        <div className="atlas-quickbar">
          <span className="atlas-quickbar-label">주요 거점:</span>
          {QUICK_HUBS.map((hub) => (
            <button
              key={hub.id}
              type="button"
              className={`quick-pill ${selectedLoc.id === hub.id ? 'is-active' : ''}`}
              onClick={() => {
                onSelectLocation(hub.id);
                centerOnLocation(hub.id, 1.35);
              }}
            >
              {hub.label}
            </button>
          ))}
        </div>

        <div
          ref={viewportRef}
          className={`atlas-viewport ${dragging ? 'is-dragging' : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <svg
            width="100%"
            height="100%"
            className="atlas-svg"
          >
            <defs>
              <pattern id="seaWaves" width="36" height="18" patternUnits="userSpaceOnUse">
                <path
                  d="M0 9 Q9 4 18 9 T36 9"
                  fill="none"
                  stroke="var(--map-sea-wave)"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* 무한 확장 대륙 바탕 (드래그·축소 시 절단 없음) */}
              <rect x={-3500} y={-2500} width={8500} height={6500} fill="var(--map-land)" />

              {/* 바다 */}
              <path d={seaPath} fill="var(--map-sea)" />
              <path d={seaPath} fill="url(#seaWaves)" opacity="0.55" />

              {/* 해남도 · 남해 군도 · 대만 · 제주 · 동영 열도(규슈/시코쿠/혼슈) */}
              <path d={hainanPath} fill="var(--map-land)" stroke="var(--map-coast)" strokeWidth="1.2" />
              {namhaePaths.map((d, idx) => (
                <path
                  key={`namhae-${idx}`}
                  d={d}
                  fill="var(--map-land)"
                  stroke="var(--map-coast)"
                  strokeWidth="1.15"
                />
              ))}
              <path d={taiwanPath} fill="var(--map-land)" stroke="var(--map-coast)" strokeWidth="1.2" />
              <path d={jejuPath} fill="var(--map-land)" stroke="var(--map-coast)" strokeWidth="1.1" />
              <path d={kyushuPath} fill="var(--map-land)" stroke="var(--map-coast)" strokeWidth="1.15" />
              <path d={shikokuPath} fill="var(--map-land)" stroke="var(--map-coast)" strokeWidth="1.15" />
              <path d={honshuPath} fill="var(--map-land)" stroke="var(--map-coast)" strokeWidth="1.2" />

              {/* 해안선 */}
              <path d={coastPath} fill="none" stroke="var(--map-coast)" strokeWidth="1.6" />

              {/* 산맥 */}
              <g className="atlas-mountains" opacity="0.48">
                {MOUNTAINS.map(([lon, lat, sc], idx) => {
                  const [mx, my] = projectPoint(lon, lat);
                  const s = 14 * sc;
                  return (
                    <path
                      key={idx}
                      d={`M${mx - s * 1.4} ${my + s * 0.6} L${mx - s * 0.4} ${my - s * 0.7} L${mx + s * 0.1} ${my + s * 0.2} L${mx + s * 0.65} ${my - s * 0.9} L${mx + s * 1.6} ${my + s * 0.6}`}
                      fill="none"
                      stroke="var(--map-mountain)"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })}
              </g>

              {/* 하천 */}
              <path d={yellowRiverPath} fill="none" stroke="var(--map-river)" strokeWidth="2.8" strokeLinecap="round" opacity="0.72" />
              <path d={yangtzePath} fill="none" stroke="var(--map-river)" strokeWidth="3.2" strokeLinecap="round" opacity="0.78" />
              <path d={pearlRiverPath} fill="none" stroke="var(--map-river)" strokeWidth="2.2" strokeLinecap="round" opacity="0.68" />

              {/* 만리장성 */}
              <path
                d={greatWallPath}
                fill="none"
                stroke="var(--map-wall)"
                strokeWidth="2.4"
                strokeDasharray="6 4"
                opacity="0.75"
              />

              {/* 강호 관도 */}
              <g opacity="0.45">
                {roadPaths.map((r) => (
                  <line
                    key={r.key}
                    x1={r.ax}
                    y1={r.ay}
                    x2={r.bx}
                    y2={r.by}
                    stroke="var(--map-road)"
                    strokeWidth="1.3"
                    strokeDasharray="3 4"
                  />
                ))}
              </g>

              {/* 지명 워터마크 */}
              <g className="atlas-watermarks">
                {REGION_WATERMARKS.map(([text, lon, lat, size]) => {
                  const [wx, wy] = projectPoint(lon, lat);
                  return (
                    <text
                      key={text}
                      x={wx}
                      y={wy}
                      fontSize={size}
                      textAnchor="middle"
                      fill="var(--map-watermark)"
                      fontFamily="var(--font-serif)"
                      fontWeight="700"
                      style={{ pointerEvents: 'none', userSelect: 'none' }}
                    >
                      {text}
                    </text>
                  );
                })}
              </g>

              {/* 32개 거점 핀 */}
              <g>
                {WORLD.locations.map((loc) => {
                  const [x, y] = projectLocation(loc);
                  const meta = locationMeta.get(loc.id);
                  const isSelected = loc.id === selectedLoc.id;
                  const isMatch = matchingLocationIds.has(loc.id);
                  const isMajor = MAJOR_HUB_IDS.has(loc.id);
                  const facCount = meta?.factions.length ?? 0;
                  const pinColor =
                    campFilter !== '전체' && meta?.camps.has(campFilter)
                      ? getCampColor(campFilter)
                      : getCampColor(meta?.primaryCamp);
                  const [dx, dy, anchor] = LABEL_OFFSETS[loc.id] ?? [0, -14, 'middle'];
                  const label = SHORT_MAP_NAMES[loc.id] ?? loc.name;
                  const r = isSelected ? 9.5 : isMajor ? 7.2 : 5.6;

                  return (
                    <g
                      key={loc.id}
                      className={`atlas-pin ${isSelected ? 'is-selected' : ''} ${!isMatch ? 'is-dimmed' : ''}`}
                      transform={`translate(${x}, ${y})`}
                      onClick={() => onSelectLocation(loc.id)}
                      style={{ cursor: 'pointer' }}
                    >
                      {isSelected && (
                        <circle
                          r={18}
                          fill={pinColor}
                          opacity="0.22"
                          className="atlas-pin-pulse"
                        />
                      )}
                      <circle
                        r={r}
                        fill={pinColor}
                        stroke="var(--map-pin-stroke)"
                        strokeWidth={isSelected ? 2.6 : 1.8}
                      />
                      {facCount > 1 && (
                        <text
                          y={3.2}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="700"
                          fill="#fff"
                          style={{ pointerEvents: 'none' }}
                        >
                          {facCount}
                        </text>
                      )}
                      <text
                        x={dx}
                        y={dy}
                        textAnchor={anchor}
                        className={`atlas-pin-label ${isSelected ? 'is-selected' : ''}`}
                        fontSize={isSelected ? 13.5 : isMajor ? 12 : 10.5}
                        fontWeight={isSelected || isMajor ? 700 : 600}
                      >
                        {label}
                      </text>
                    </g>
                  );
                })}
              </g>
            </g>
          </svg>

          {/* 줌 컨트롤 */}
          <div className="atlas-controls">
            <button
              type="button"
              className="atlas-ctrl-btn"
              title="확대"
              onClick={() => zoomAroundCenter(1.25)}
            >
              +
            </button>
            <button
              type="button"
              className="atlas-ctrl-btn"
              title="축소"
              onClick={() => zoomAroundCenter(0.8)}
            >
              −
            </button>
            <button
              type="button"
              className="atlas-ctrl-btn"
              title="전체 전도 보기"
              onClick={handleResetView}
            >
              전도
            </button>
          </div>

          {/* 지도 범례 */}
          <div className="atlas-legend">
            <span>드래그로 자유 이동 · 휠/핀치로 확대·축소 · 핀 클릭으로 본거지 세력 열람</span>
          </div>
        </div>
      </section>

      {/* 우측(모바일 하단) 거점 상세 드로어 */}
      <aside className="atlas-drawer">
        <div
          className="atlas-drawer-hero"
          style={{
            backgroundImage: `linear-gradient(to top, var(--drawer-hero-fade) 10%, rgba(16,14,12,0.22) 100%), url(${getBackgroundUrl(bgKey)})`,
          }}
        >
          <div className="atlas-drawer-hero-inner">
            <span className="badge-region">{selectedLoc.region}</span>
            <h2 className="atlas-loc-title">{selectedLoc.name}</h2>
            <p className="atlas-loc-stats">
              본거지 세력 <strong>{allLocFactions.length}곳</strong> · 소속·주둔 인물{' '}
              <strong>{getLocationCharacters(selectedLoc.id).length}명</strong>
            </p>
          </div>
        </div>

        <div className="atlas-drawer-body">
          {selectedFactions.length === 0 ? (
            <div className="empty-note">
              {allLocFactions.length > 0
                ? `현재 진영 필터(${campFilter})에 해당하는 세력이 이곳에 없습니다. 필터를 '전체'로 바꾸면 ${allLocFactions.length}개 세력을 볼 수 있습니다.`
                : '이 거점을 본거지로 삼은 정규 세력은 없으나 강호인들이 오가는 요충지입니다.'}
            </div>
          ) : (
            <div className="atlas-faction-list">
              {selectedFactions.map((fac) => {
                const lore = getFactionLore(fac.name);
                const directMembers = getFactionMembers(fac.name);
                const affilMembers = getFactionAffiliatedMembers(fac.name).map(
                  (a) => a.character
                );
                const members = [...directMembers, ...affilMembers];
                return (
                  <article key={fac.name} className="atlas-faction-card">
                    <div className="atlas-faction-head">
                      <div className="atlas-faction-title-row">
                        <span
                          className="camp-badge"
                          style={{ backgroundColor: getCampColor(fac.camp) }}
                        >
                          {fac.camp}
                        </span>
                        <h3>{fac.name}</h3>
                      </div>
                      <button
                        type="button"
                        className="text-link-btn"
                        onClick={() => onSelectFaction(fac.name)}
                      >
                        세력 상세 →
                      </button>
                    </div>

                    <div className="atlas-faction-role">{lore.role}</div>
                    <p className="atlas-faction-famous">
                      <strong>유명한 점:</strong> {lore.famousFor}
                    </p>
                    <p className="atlas-faction-hq">
                      <strong>본거지:</strong> {lore.headquarters}
                    </p>

                    <div className="tag-row">
                      {lore.signatureArts.slice(0, 3).map((art) => (
                        <span key={art} className="art-tag">
                          {art}
                        </span>
                      ))}
                    </div>

                    {members.length > 0 && (
                      <div className="mini-members-row">
                        {members.slice(0, 8).map((m) => (
                          <button
                            key={m.name}
                            type="button"
                            className="mini-avatar-btn"
                            title={`${m.name} (${m.title})`}
                            onClick={() => onSelectCharacter(m.name)}
                          >
                            <span className="mini-avatar-frame">
                              <PortraitImage character={m} compact />
                            </span>
                            <span className="mini-avatar-name">{m.name}</span>
                          </button>
                        ))}
                        {members.length > 8 && (
                          <button
                            type="button"
                            className="mini-more-btn"
                            onClick={() => onSelectFaction(fac.name)}
                          >
                            +{members.length - 8}명
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {wanderingChars.length > 0 && (
            <div className="atlas-extra-chars">
              <h4 className="section-subtitle">이곳에 머무는 타 세력·무소속 인물</h4>
              <div className="mini-members-row">
                {wanderingChars.map((ch) => (
                  <button
                    key={ch.name}
                    type="button"
                    className="mini-avatar-btn"
                    title={`${ch.name} · ${ch.faction}`}
                    onClick={() => onSelectCharacter(ch.name)}
                  >
                    <span className="mini-avatar-frame">
                      <PortraitImage character={ch} compact />
                    </span>
                    <span className="mini-avatar-name">{ch.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
