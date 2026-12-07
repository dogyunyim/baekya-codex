import React, { useMemo, useState } from 'react';
import {
  getCharacterAffiliations,
  getCharacterRoles,
  ROLE_META,
  ROLE_ORDER,
  type CharacterRole,
} from '../data/character-profiles';
import { PortraitImage } from './PortraitImage';
import {
  CAMP_ORDER,
  getCampColor,
  getLocation,
  getRealmRank,
  getRealmTier,
  REALM_TIERS,
  WORLD,
} from '../lib/world';
import type { CampType, WorldCharacter } from '../types/story';

interface CharactersViewProps {
  onSelectCharacter: (charName: string) => void;
  onSelectFaction: (factionName: string) => void;
}

export const CharactersView: React.FC<CharactersViewProps> = ({
  onSelectCharacter,
  onSelectFaction,
}) => {
  const [query, setQuery] = useState('');
  const [campFilter, setCampFilter] = useState<CampType | '전체'>('전체');
  const [roleFilter, setRoleFilter] = useState<CharacterRole | '전체'>('전체');
  const [realmFilter, setRealmFilter] = useState<string>('전체');
  const [genderFilter, setGenderFilter] = useState<'전체' | '여' | '남'>('전체');
  const [groupByFaction, setGroupByFaction] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return WORLD.characters
      .filter((ch) => {
        if (campFilter !== '전체' && ch.camp !== campFilter) return false;
        const roles = getCharacterRoles(ch);
        if (roleFilter !== '전체' && !roles.includes(roleFilter)) return false;
        if (realmFilter !== '전체' && getRealmTier(ch.realm) !== realmFilter) return false;
        if (genderFilter !== '전체' && ch.gender !== genderFilter) return false;
        if (!q) return true;
        const loc = getLocation(ch.locationId);
        const affils = getCharacterAffiliations(ch.name);
        return (
          ch.name.toLowerCase().includes(q) ||
          ch.title.toLowerCase().includes(q) ||
          ch.faction.toLowerCase().includes(q) ||
          ch.realm.toLowerCase().includes(q) ||
          roles.some((r) => r.includes(q) || ROLE_META[r].desc.includes(q)) ||
          affils.some((a) => a.faction.toLowerCase().includes(q)) ||
          (ch.personality?.toLowerCase().includes(q) ?? false) ||
          ch.description.toLowerCase().includes(q) ||
          (loc?.name.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => {
        const rd = getRealmRank(b.realm) - getRealmRank(a.realm);
        if (rd !== 0) return rd;
        return a.name.localeCompare(b.name, 'ko');
      });
  }, [query, campFilter, roleFilter, realmFilter, genderFilter]);

  const grouped = useMemo(() => {
    if (!groupByFaction) return [];
    const map = new Map<string, { camp: string; members: WorldCharacter[] }>();
    for (const ch of filtered) {
      const existing = map.get(ch.faction);
      if (existing) {
        existing.members.push(ch);
      } else {
        map.set(ch.faction, { camp: ch.camp, members: [ch] });
      }
    }
    return Array.from(map.entries()).map(([faction, data]) => ({
      faction,
      camp: data.camp,
      members: data.members,
    }));
  }, [filtered, groupByFaction]);

  return (
    <div className="characters-view">
      <div className="filter-panel">
        <div className="filter-top-row">
          <input
            type="search"
            className="codex-input filter-search"
            placeholder={`이름·별호·세력·직능(책략/외교/정치)·경지 검색 (총 ${WORLD.characters.length}명)...`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="codex-select"
            aria-label="무공 경지 필터"
            value={realmFilter}
            onChange={(e) => setRealmFilter(e.target.value)}
          >
            <option value="전체">경지: 전체</option>
            {REALM_TIERS.map((tier) => (
              <option key={tier} value={tier}>
                {tier}
              </option>
            ))}
          </select>
          <select
            className="codex-select"
            aria-label="성별 필터"
            value={genderFilter}
            onChange={(e) => setGenderFilter(e.target.value as '전체' | '여' | '남')}
          >
            <option value="전체">성별: 전체</option>
            <option value="여">여성</option>
            <option value="남">남성</option>
          </select>
          <button
            type="button"
            className={`btn-toggle ${groupByFaction ? 'is-active' : ''}`}
            onClick={() => setGroupByFaction((v) => !v)}
          >
            {groupByFaction ? '세력별 보기' : '전체 격자'}
          </button>
        </div>

        <div className="camp-chips">
          <button
            type="button"
            className={`chip ${campFilter === '전체' ? 'is-active' : ''}`}
            onClick={() => setCampFilter('전체')}
          >
            전체 ({WORLD.characters.length})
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
              {camp}
            </button>
          ))}
          <span className="result-count-pill">검색 결과 {filtered.length}명</span>
        </div>

        <div className="camp-chips role-filter-row" role="group" aria-label="직능·장기 필터">
          <span className="filter-row-label">장기·직능:</span>
          <button
            type="button"
            className={`chip ${roleFilter === '전체' ? 'is-active' : ''}`}
            onClick={() => setRoleFilter('전체')}
          >
            전체
          </button>
          {ROLE_ORDER.map((r) => {
            const meta = ROLE_META[r];
            return (
              <button
                key={r}
                type="button"
                className={`chip ${roleFilter === r ? 'is-active' : ''}`}
                title={meta.desc}
                style={
                  roleFilter === r
                    ? { backgroundColor: meta.color, borderColor: meta.color, color: '#fff' }
                    : undefined
                }
                onClick={() => setRoleFilter(r)}
              >
                {meta.icon} {meta.label}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="empty-note">조건에 해당하는 인물이 없습니다.</div>
      ) : groupByFaction ? (
        <div className="faction-groups">
          {grouped.map((g) => (
            <section key={g.faction} className="faction-group-block">
              <div className="faction-group-header">
                <div className="faction-group-title">
                  <span
                    className="camp-badge"
                    style={{ backgroundColor: getCampColor(g.camp) }}
                  >
                    {g.camp}
                  </span>
                  <h2>{g.faction}</h2>
                  <span className="faction-group-count">{g.members.length}명</span>
                </div>
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => onSelectFaction(g.faction)}
                >
                  세력 설정 보기 →
                </button>
              </div>
              <div className="portrait-grid">
                {g.members.map((ch) => {
                  const roles = getCharacterRoles(ch);
                  const affils = getCharacterAffiliations(ch.name);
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
                        {affils.length > 0 && (
                          <div className="char-card-affil">
                            연계: {affils.map((a) => a.faction).join(', ')}
                          </div>
                        )}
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
            </section>
          ))}
        </div>
      ) : (
        <div className="portrait-grid portrait-grid--wide">
          {filtered.map((ch) => {
            const roles = getCharacterRoles(ch);
            const affils = getCharacterAffiliations(ch.name);
            return (
              <button
                key={ch.name}
                type="button"
                className="char-card"
                onClick={() => onSelectCharacter(ch.name)}
              >
                <div className="char-card-img-wrap">
                  <PortraitImage character={ch} />
                  <span
                    className="char-card-camp"
                    style={{ backgroundColor: getCampColor(ch.camp) }}
                  >
                    {ch.faction}
                  </span>
                  <span className="char-card-realm">{ch.realm}</span>
                </div>
                <div className="char-card-info">
                  <div className="char-card-name">{ch.name}</div>
                  <div className="char-card-title">{ch.title}</div>
                  {affils.length > 0 && (
                    <div className="char-card-affil">
                      연계: {affils.map((a) => a.faction).join(', ')}
                    </div>
                  )}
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
      )}
    </div>
  );
};
