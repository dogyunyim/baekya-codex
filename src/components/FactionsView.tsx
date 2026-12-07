import React, { useMemo, useState } from 'react';
import { getFactionLore } from '../data/factions-lore';
import { getCharacterRoles, ROLE_META } from '../data/character-profiles';
import { PortraitImage } from './PortraitImage';
import {
  CAMP_DESC,
  CAMP_ORDER,
  getBackgroundUrl,
  getCampColor,
  getFactionAffiliatedMembers,
  getFactionMembers,
  getFactionRelations,
  getLocation,
  getMurimAllianceFactions,
  isMurimAllianceFaction,
  WORLD,
} from '../lib/world';
import type { CampType, WorldRelation } from '../types/story';

interface FactionsViewProps {
  selectedFactionName: string;
  onSelectFaction: (factionName: string) => void;
  onJumpToMap: (locationId: string) => void;
  onSelectCharacter: (charName: string) => void;
  showSpoilers: boolean;
  onToggleSpoilers: () => void;
}

export const FactionsView: React.FC<FactionsViewProps> = ({
  selectedFactionName,
  onSelectFaction,
  onJumpToMap,
  onSelectCharacter,
  showSpoilers,
  onToggleSpoilers,
}) => {
  const [campFilter, setCampFilter] = useState<CampType | '전체'>('전체');
  const [query, setQuery] = useState('');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  const campCounts = useMemo(() => {
    const counts: Record<string, number> = { 전체: WORLD.factions.length };
    for (const f of WORLD.factions) {
      counts[f.camp] = (counts[f.camp] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filteredFactions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORLD.factions.filter((fac) => {
      if (campFilter !== '전체' && fac.camp !== campFilter) return false;
      if (!q) return true;
      const lore = getFactionLore(fac.name);
      const loc = getLocation(fac.locationId);
      return (
        fac.name.toLowerCase().includes(q) ||
        fac.camp.toLowerCase().includes(q) ||
        lore.role.toLowerCase().includes(q) ||
        lore.summary.toLowerCase().includes(q) ||
        lore.famousFor.toLowerCase().includes(q) ||
        lore.headquarters.toLowerCase().includes(q) ||
        lore.signatureArts.some((a) => a.toLowerCase().includes(q)) ||
        (loc?.name.toLowerCase().includes(q) ?? false) ||
        (loc?.region.toLowerCase().includes(q) ?? false)
      );
    });
  }, [campFilter, query]);

  const activeFaction =
    WORLD.factions.find((f) => f.name === selectedFactionName) ??
    filteredFactions[0] ??
    WORLD.factions[0];

  const activeLore = getFactionLore(activeFaction.name);
  const activeLoc = getLocation(activeFaction.locationId);
  const activeMembers = useMemo(
    () => getFactionMembers(activeFaction.name),
    [activeFaction.name]
  );

  const affiliatedMembers = useMemo(
    () => getFactionAffiliatedMembers(activeFaction.name),
    [activeFaction.name]
  );

  const isAllianceMember = isMurimAllianceFaction(activeFaction.name);
  const murimAlliance = useMemo(
    () => (activeFaction.name === '무림맹' ? getMurimAllianceFactions() : null),
    [activeFaction.name]
  );

  const allRelations = useMemo(
    () => getFactionRelations(activeFaction.name),
    [activeFaction.name]
  );

  const visibleRelations: WorldRelation[] = useMemo(() => {
    if (showSpoilers) return allRelations;
    return allRelations.filter((r) => (r.visibility ?? 'public') === 'public');
  }, [allRelations, showSpoilers]);

  const hiddenCount = allRelations.length - visibleRelations.length;

  const handlePickFaction = (name: string) => {
    onSelectFaction(name);
    setMobileDetailOpen(true);
  };

  return (
    <div className={`factions-layout ${mobileDetailOpen ? 'is-mobile-detail' : ''}`}>
      {/* 좌측 세력 목록 */}
      <aside className="factions-sidebar">
        <div className="sidebar-controls">
          <input
            type="search"
            className="codex-input"
            placeholder="세력명·역할·특기·무공·본거지 검색..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="camp-chips">
            <button
              type="button"
              className={`chip ${campFilter === '전체' ? 'is-active' : ''}`}
              onClick={() => setCampFilter('전체')}
            >
              전체 ({campCounts['전체']})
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
                <span className="chip-dot" style={{ backgroundColor: getCampColor(camp) }} />
                {camp} ({campCounts[camp] ?? 0})
              </button>
            ))}
          </div>
          {campFilter !== '전체' && (
            <p className="camp-desc-note">{CAMP_DESC[campFilter]}</p>
          )}
        </div>

        <div className="factions-list">
          {filteredFactions.length === 0 ? (
            <div className="empty-note">검색 조건에 맞는 세력이 없습니다.</div>
          ) : (
            filteredFactions.map((fac) => {
              const lore = getFactionLore(fac.name);
              const loc = getLocation(fac.locationId);
              const count =
                getFactionMembers(fac.name).length +
                getFactionAffiliatedMembers(fac.name).length;
              const isSelected = fac.name === activeFaction.name;
              return (
                <button
                  key={fac.name}
                  type="button"
                  className={`faction-list-item ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => handlePickFaction(fac.name)}
                >
                  <div className="faction-item-top">
                    <span
                      className="camp-badge"
                      style={{ backgroundColor: getCampColor(fac.camp) }}
                    >
                      {fac.camp}
                    </span>
                    <strong className="faction-item-name">{fac.name}</strong>
                    <span className="faction-item-count">{count}명</span>
                  </div>
                  <div className="faction-item-role">{lore.role}</div>
                  <div className="faction-item-meta">
                    <span>📍 {loc?.name ?? '강호 각지'}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* 우측 세력 상세 */}
      <section className="faction-detail">
        <div className="mobile-back-bar">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setMobileDetailOpen(false)}
          >
            ← 세력 목록으로 ({filteredFactions.length})
          </button>
        </div>

        <div
          className="faction-hero"
          style={{
            backgroundImage: `linear-gradient(to top, var(--drawer-hero-fade) 12%, rgba(15,13,11,0.28) 100%), url(${getBackgroundUrl(activeLore.bgKey)})`,
          }}
        >
          <div className="faction-hero-content">
            <div className="faction-hero-badges">
              <span
                className="camp-badge"
                style={{ backgroundColor: getCampColor(activeFaction.camp) }}
              >
                {activeFaction.camp}
              </span>
              {activeLoc && (
                <span className="badge-region">
                  {activeLoc.region} · {activeLoc.name}
                </span>
              )}
              <span className="badge-region">
                인물 {activeMembers.length}명
                {affiliatedMembers.length > 0 ? ` (+출신·연계 ${affiliatedMembers.length}명)` : ''}
              </span>
              {isAllianceMember && (
                <button
                  type="button"
                  className="badge-region badge-region--link"
                  onClick={() => onSelectFaction('무림맹')}
                >
                  🏛️ 무림맹 가맹 세력 →
                </button>
              )}
            </div>
            <h1 className="faction-hero-title">{activeFaction.name}</h1>
            <p className="faction-hero-role">{activeLore.role}</p>
            <div className="faction-hero-actions">
              {activeLoc && (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onJumpToMap(activeLoc.id)}
                >
                  🗺️ 지도에서 본거지 보기 ({activeLoc.name})
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="faction-detail-body">
          {/* 핵심 설정 4대 카드 */}
          <div className="lore-info-grid">
            <div className="lore-card">
              <h3 className="lore-card-title">🏛️ 무엇을 하는 곳인가</h3>
              <p>{activeLore.summary}</p>
            </div>
            <div className="lore-card">
              <h3 className="lore-card-title">✨ 무엇으로 유명한가</h3>
              <p>{activeLore.famousFor}</p>
            </div>
            <div className="lore-card">
              <h3 className="lore-card-title">📍 본거지와 지리</h3>
              <p>{activeLore.headquarters}</p>
            </div>
            <div className="lore-card">
              <h3 className="lore-card-title">⚖️ 무림력 312년 현재 입장</h3>
              <p>{activeLore.stance}</p>
            </div>
          </div>

          {/* 대표 절학·비기 */}
          <div className="detail-section">
            <h3 className="detail-section-title">⚔️ 대표 절학 · 특기 · 비기</h3>
            <div className="tag-row tag-row--lg">
              {activeLore.signatureArts.map((art) => (
                <span key={art} className="art-tag art-tag--lg">
                  {art}
                </span>
              ))}
            </div>
          </div>

          {/* 무림맹 가맹 정파 · 세가 연결 */}
          {murimAlliance && (
            <div className="detail-section alliance-box">
              <div className="detail-section-head">
                <h3 className="detail-section-title">
                  🏛️ 무림맹 가맹 정파 · 세가 ({murimAlliance.jeongpa.length + murimAlliance.sega.length}곳)
                </h3>
                <span className="muted-hint">클릭하면 각 가맹 세력의 지리지로 바로 이동합니다</span>
              </div>
              <div className="alliance-group">
                <span className="alliance-group-label">가맹 명문 세가 ({murimAlliance.sega.length})</span>
                <div className="alliance-chips">
                  {murimAlliance.sega.map((f) => (
                    <button
                      key={f.name}
                      type="button"
                      className="alliance-chip"
                      onClick={() => onSelectFaction(f.name)}
                    >
                      <span className="chip-dot" style={{ backgroundColor: getCampColor(f.camp) }} />
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="alliance-group">
                <span className="alliance-group-label">가맹 정파 문파 ({murimAlliance.jeongpa.length})</span>
                <div className="alliance-chips">
                  {murimAlliance.jeongpa.map((f) => (
                    <button
                      key={f.name}
                      type="button"
                      className="alliance-chip"
                      onClick={() => onSelectFaction(f.name)}
                    >
                      <span className="chip-dot" style={{ backgroundColor: getCampColor(f.camp) }} />
                      {f.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 소속 인물 */}
          <div className="detail-section">
            <div className="detail-section-head">
              <h3 className="detail-section-title">
                👤 {activeFaction.name === '무림맹' ? '무림맹 본부 · 파견 요원' : '소속 인물'} (
                {activeFaction.name === '무림맹'
                  ? activeMembers.filter(
                      (m) => !m.title.includes('특수임무대') && !m.title.includes('책무실')
                    ).length
                  : activeMembers.length}
                명)
              </h3>
              <span className="muted-hint">초상화를 누르면 상세 설정과 인연망이 열립니다</span>
            </div>
            <div className="portrait-grid">
              {(activeFaction.name === '무림맹'
                ? activeMembers.filter(
                    (m) => !m.title.includes('특수임무대') && !m.title.includes('책무실')
                  )
                : activeMembers
              ).map((ch) => {
                const roles = getCharacterRoles(ch);
                return (
                  <button
                    key={ch.name}
                    type="button"
                    className="char-card"
                    onClick={() => onSelectCharacter(ch.name)}
                  >
                    <div className="char-card-img-wrap">
                      <PortraitImage character={ch} />
                      <span className="char-card-realm">{ch.realm}</span>
                    </div>
                    <div className="char-card-info">
                      <div className="char-card-name">{ch.name}</div>
                      <div className="char-card-title">{ch.title}</div>
                      <div className="role-badges-row">
                        {roles.map((r) => (
                          <span
                            key={r}
                            className="role-badge"
                            style={{ borderColor: ROLE_META[r].color, color: ROLE_META[r].color }}
                          >
                            {ROLE_META[r].icon} {ROLE_META[r].label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 무림맹 직할 책무실 */}
          {activeFaction.name === '무림맹' &&
            activeMembers.some((m) => m.title.includes('책무실')) && (
              <div className="detail-section affiliated-section">
                <div className="detail-section-head">
                  <h3 className="detail-section-title">
                    📜 직할 책무실 · 행정·장부·책략 (
                    {activeMembers.filter((m) => m.title.includes('책무실')).length}명)
                  </h3>
                  <span className="muted-hint">
                    무림맹의 행정·문서·물류·장부와 전략 실무를 총괄하는 직할 부서
                  </span>
                </div>
                <div className="portrait-grid">
                  {activeMembers
                    .filter((m) => m.title.includes('책무실'))
                    .map((ch) => {
                      const roles = getCharacterRoles(ch);
                      return (
                        <button
                          key={ch.name}
                          type="button"
                          className="char-card"
                          onClick={() => onSelectCharacter(ch.name)}
                        >
                          <div className="char-card-img-wrap">
                            <PortraitImage character={ch} />
                            <span className="char-card-realm">{ch.realm}</span>
                          </div>
                          <div className="char-card-info">
                            <div className="char-card-name">{ch.name}</div>
                            <div className="char-card-title">{ch.title}</div>
                            <div className="role-badges-row">
                              {roles.map((r) => (
                                <span
                                  key={r}
                                  className="role-badge"
                                  style={{
                                    borderColor: ROLE_META[r].color,
                                    color: ROLE_META[r].color,
                                  }}
                                >
                                  {ROLE_META[r].icon} {ROLE_META[r].label}
                                </span>
                              ))}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

          {/* 무림맹 직할 특수임무대 (흑복 정예) */}
          {activeFaction.name === '무림맹' &&
            activeMembers.some((m) => m.title.includes('특수임무대')) && (
              <div className="detail-section affiliated-section">
                <div className="detail-section-head">
                  <h3 className="detail-section-title">
                    ⚔️ 직할 특수임무대 · 흑복 정예 (
                    {activeMembers.filter((m) => m.title.includes('특수임무대')).length}명)
                  </h3>
                  <span className="muted-hint">
                    맹주 직속으로 고위험 은밀 작전을 전담하는 무림맹 흑복 특수부대
                  </span>
                </div>
                <div className="portrait-grid">
                  {activeMembers
                    .filter((m) => m.title.includes('특수임무대'))
                    .map((ch) => {
                      const roles = getCharacterRoles(ch);
                      return (
                        <button
                          key={ch.name}
                          type="button"
                          className="char-card"
                          onClick={() => onSelectCharacter(ch.name)}
                        >
                          <div className="char-card-img-wrap">
                            <PortraitImage character={ch} />
                            <span className="char-card-realm">{ch.realm}</span>
                          </div>
                          <div className="char-card-info">
                            <div className="char-card-name">{ch.name}</div>
                            <div className="char-card-title">{ch.title}</div>
                            <div className="role-badges-row">
                              {roles.map((r) => (
                                <span
                                  key={r}
                                  className="role-badge"
                                  style={{
                                    borderColor: ROLE_META[r].color,
                                    color: ROLE_META[r].color,
                                  }}
                                >
                                  {ROLE_META[r].icon} {ROLE_META[r].label}
                                </span>
                              ))}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

          {/* 출신 · 파견 · 연계 인물 (예: 제갈세가의 제갈서린, 사마세가의 사마청란) */}
          {affiliatedMembers.length > 0 && (
            <div className="detail-section affiliated-section">
              <div className="detail-section-head">
                <h3 className="detail-section-title">
                  🔗 출신 · 파견 · 연계 인물 ({affiliatedMembers.length}명)
                </h3>
                <span className="muted-hint">
                  타 세력에 소속되어 있으나 본가·출신·혈맥으로 이곳과 연결된 인물들입니다
                </span>
              </div>
              <div className="portrait-grid">
                {affiliatedMembers.map(({ character: ch, note }) => {
                  const roles = getCharacterRoles(ch);
                  return (
                    <button
                      key={ch.name}
                      type="button"
                      className="char-card char-card--affiliated"
                      onClick={() => onSelectCharacter(ch.name)}
                    >
                      <div className="char-card-img-wrap">
                        <PortraitImage character={ch} />
                        <span
                          className="char-card-camp"
                          style={{ backgroundColor: getCampColor(ch.camp) }}
                        >
                          현 소속: {ch.faction}
                        </span>
                        <span className="char-card-realm">{ch.realm}</span>
                      </div>
                      <div className="char-card-info">
                        <div className="char-card-name">{ch.name}</div>
                        <div className="char-card-title">{ch.title}</div>
                        <div className="char-card-affil">{note}</div>
                        <div className="role-badges-row">
                          {roles.map((r) => (
                            <span
                              key={r}
                              className="role-badge"
                              style={{ borderColor: ROLE_META[r].color, color: ROLE_META[r].color }}
                            >
                              {ROLE_META[r].icon} {ROLE_META[r].label}
                            </span>
                          ))}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 세력 연관 인연망 */}
          {allRelations.length > 0 && (
            <div className="detail-section">
              <div className="detail-section-head">
                <h3 className="detail-section-title">
                  🔗 세력 연관 관계망 ({visibleRelations.length}
                  {hiddenCount > 0 ? ` / 전체 ${allRelations.length}` : ''})
                </h3>
                {hiddenCount > 0 && (
                  <button
                    type="button"
                    className="btn-ghost-sm"
                    onClick={onToggleSpoilers}
                  >
                    🔒 비화·풍문 {hiddenCount}건 열기
                  </button>
                )}
              </div>

              <div className="relations-list">
                {visibleRelations.map((rel, idx) => (
                  <div
                    key={`${rel.source}-${rel.target}-${idx}`}
                    className={`relation-row vis-${rel.visibility ?? 'public'}`}
                  >
                    <div className="relation-actors">
                      <button
                        type="button"
                        className="actor-pill"
                        onClick={() => onSelectCharacter(rel.source)}
                      >
                        {rel.source}
                      </button>
                      <span className="relation-arrow">↔</span>
                      <button
                        type="button"
                        className="actor-pill"
                        onClick={() => onSelectCharacter(rel.target)}
                      >
                        {rel.target}
                      </button>
                      {rel.kind && <span className="relation-kind">{rel.kind}</span>}
                      {rel.visibility && rel.visibility !== 'public' && (
                        <span className={`vis-badge vis-badge--${rel.visibility}`}>
                          {rel.visibility === 'secret' ? '비화' : '풍문'}
                        </span>
                      )}
                    </div>
                    <p className="relation-desc">{rel.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
