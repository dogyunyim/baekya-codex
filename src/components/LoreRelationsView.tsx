import React, { useMemo, useState } from 'react';
import {
  CAMP_DESC,
  CAMP_ORDER,
  getCampColor,
  getRealmTier,
  REALM_TIERS,
  WORLD,
} from '../lib/world';
import type { RelationVisibility } from '../types/story';

interface LoreRelationsViewProps {
  onSelectCharacter: (name: string) => void;
  showSpoilers: boolean;
  onToggleSpoilers: () => void;
}

const REALM_GUIDE: Array<{ tier: string; desc: string }> = [
  { tier: '천인합일', desc: '천지의 기운과 하나가 된 전설적 경지. 강호 수백 년에 한두 명 날까 말까 한 신화적 존재.' },
  { tier: '생사경', desc: '생사의 관문을 뚫고 육신과 정신의 한계를 초월한 천하제일인급 절대 고수.' },
  { tier: '현경', desc: '만물의 이치를 검과 장에 담아내는 무림의 태산북두. 일파의 태상장로나 천마급.' },
  { tier: '화경', desc: '초식이 형식을 벗어나 자연과 어우러지는 대종사 경지. 구파일방 장문인과 오대세가 가주급.' },
  { tier: '초절정', desc: '강호 어디서든 일가를 이루는 일대 고수. 문파 장로와 천하십대고수 반열.' },
  { tier: '절정', desc: '검기와 호신강기를 자유로이 운용하는 정예 고수. 각 문파의 핵심 전력.' },
  { tier: '일류', desc: '강호에서 이름을 알린 숙련된 무인. 표국 총표두나 문파의 정예 제자급.' },
  { tier: '이류', desc: '문파 무공을 일정 수준 익혀 강호 행보가 가능한 중견 무인.' },
  { tier: '삼류', desc: '기초 심법과 초식을 막 익힌 입문 무인.' },
  { tier: '무공 없음', desc: '무공 대신 상단·의술·정보·정치·문치로 강호를 움직이는 인물들.' },
];

export const LoreRelationsView: React.FC<LoreRelationsViewProps> = ({
  onSelectCharacter,
  showSpoilers,
  onToggleSpoilers,
}) => {
  const [relQuery, setRelQuery] = useState('');
  const [visFilter, setVisFilter] = useState<'all' | RelationVisibility>('all');

  const campStats = useMemo(() => {
    return CAMP_ORDER.map((camp) => {
      const factions = WORLD.factions.filter((f) => f.camp === camp).length;
      const chars = WORLD.characters.filter((c) => c.camp === camp).length;
      return { camp, factions, chars };
    });
  }, []);

  const realmCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ch of WORLD.characters) {
      const tier = getRealmTier(ch.realm);
      counts[tier] = (counts[tier] ?? 0) + 1;
    }
    return counts;
  }, []);

  const visCounts = useMemo(() => {
    let pub = 0;
    let rum = 0;
    let sec = 0;
    for (const r of WORLD.relations) {
      const v = r.visibility ?? 'public';
      if (v === 'secret') sec++;
      else if (v === 'rumor') rum++;
      else pub++;
    }
    return { pub, rum, sec, total: WORLD.relations.length };
  }, []);

  const filteredRelations = useMemo(() => {
    const q = relQuery.trim().toLowerCase();
    return WORLD.relations.filter((rel) => {
      const v = rel.visibility ?? 'public';
      if (!showSpoilers && v !== 'public') return false;
      if (visFilter !== 'all' && v !== visFilter) return false;
      if (!q) return true;
      return (
        rel.source.toLowerCase().includes(q) ||
        rel.target.toLowerCase().includes(q) ||
        (rel.kind?.toLowerCase().includes(q) ?? false) ||
        rel.description.toLowerCase().includes(q)
      );
    });
  }, [relQuery, visFilter, showSpoilers]);

  const loreSections = useMemo(() => {
    const lines = WORLD.lore.split('\n');
    const sections: Array<{ title: string; items: string[] }> = [];
    let current: { title: string; items: string[] } | null = null;

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;
      if (line.startsWith('#')) {
        const title = line.replace(/^#+\s*/, '').trim();
        current = { title, items: [] };
        sections.push(current);
      } else {
        if (!current) {
          current = { title: '세계관 개요', items: [] };
          sections.push(current);
        }
        current.items.push(line.replace(/^[-*]\s+/, ''));
      }
    }
    return sections.filter((s) => s.items.length > 0);
  }, []);

  const renderInlineBold = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={idx}>{part.slice(2, -2)}</strong>;
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="lore-view">
      {/* 상단 세계관 개요 */}
      <section className="lore-panel">
        <div className="lore-hero-banner">
          <span className="badge-region">무림력 312년 · 대명 중기</span>
          <h1>《백야잠룡》 강호 세계관 총람</h1>
          <p>
            중원 {WORLD.locations.length}개 주요 거점, {WORLD.factions.length}개 세력,{' '}
            {WORLD.characters.length}명의 인물과 {WORLD.relations.length}개의 인연이 얽힌
            정통 무협 세계관 도감입니다.
          </p>
        </div>

        <div className="lore-prose-grid">
          {loreSections.map((sec, i) => (
            <div key={i} className="lore-prose-card">
              <h3 className="lore-card-title">{sec.title}</h3>
              {sec.items.map((item, j) => (
                <p key={j} style={{ marginTop: j === 0 ? 0 : 6 }}>
                  {renderInlineBold(item)}
                </p>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* 진영 분포 & 무공 경지 */}
      <div className="lore-two-col">
        <section className="lore-panel">
          <h2 className="panel-heading">⚔️ 7대 진영 판도</h2>
          <div className="camp-stats-list">
            {campStats.map(({ camp, factions, chars }) => {
              const pct = Math.round((chars / WORLD.characters.length) * 100);
              return (
                <div key={camp} className="camp-stat-row">
                  <div className="camp-stat-top">
                    <span
                      className="camp-badge"
                      style={{ backgroundColor: getCampColor(camp) }}
                    >
                      {camp}
                    </span>
                    <span className="camp-stat-nums">
                      세력 {factions}곳 · 인물 {chars}명 ({pct}%)
                    </span>
                  </div>
                  <div className="stat-bar-track">
                    <div
                      className="stat-bar-fill"
                      style={{
                        width: `${Math.max(4, pct * 2.2)}%`,
                        backgroundColor: getCampColor(camp),
                      }}
                    />
                  </div>
                  <p className="camp-stat-desc">{CAMP_DESC[camp]}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lore-panel">
          <h2 className="panel-heading">🏔️ 무공 경지 서열</h2>
          <div className="realm-ladder">
            {REALM_GUIDE.filter((r) => REALM_TIERS.includes(r.tier as (typeof REALM_TIERS)[number])).map(
              (item) => (
                <div key={item.tier} className="realm-row">
                  <div className="realm-row-head">
                    <strong className="realm-name">{item.tier}</strong>
                    <span className="realm-count">
                      {realmCounts[item.tier] ?? 0}명
                    </span>
                  </div>
                  <p className="realm-desc">{item.desc}</p>
                </div>
              )
            )}
          </div>
        </section>
      </div>

      {/* 전체 관계망 탐색기 */}
      <section className="lore-panel">
        <div className="detail-section-head">
          <h2 className="panel-heading">
            🔗 강호 인연 · 관계망 도감 ({filteredRelations.length} / {visCounts.total}건)
          </h2>
          <button
            type="button"
            className={`btn-toggle ${showSpoilers ? 'is-active' : ''}`}
            onClick={onToggleSpoilers}
          >
            {showSpoilers
              ? '🔓 풍문·비화 표시 중'
              : `🔒 풍문(${visCounts.rum})·비화(${visCounts.sec}) 숨김`}
          </button>
        </div>

        <div className="rel-explorer-controls">
          <input
            type="search"
            className="codex-input"
            placeholder="인물 이름·관계 유형·내용 검색..."
            value={relQuery}
            onChange={(e) => setRelQuery(e.target.value)}
          />
          <div className="camp-chips">
            <button
              type="button"
              className={`chip ${visFilter === 'all' ? 'is-active' : ''}`}
              onClick={() => setVisFilter('all')}
            >
              전체
            </button>
            <button
              type="button"
              className={`chip ${visFilter === 'public' ? 'is-active' : ''}`}
              onClick={() => setVisFilter('public')}
            >
              공식 ({visCounts.pub})
            </button>
            {showSpoilers && (
              <>
                <button
                  type="button"
                  className={`chip ${visFilter === 'rumor' ? 'is-active' : ''}`}
                  onClick={() => setVisFilter('rumor')}
                >
                  풍문 ({visCounts.rum})
                </button>
                <button
                  type="button"
                  className={`chip ${visFilter === 'secret' ? 'is-active' : ''}`}
                  onClick={() => setVisFilter('secret')}
                >
                  비화 ({visCounts.sec})
                </button>
              </>
            )}
          </div>
        </div>

        <div className="relations-list relations-list--grid">
          {filteredRelations.map((rel, idx) => (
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
      </section>
    </div>
  );
};
