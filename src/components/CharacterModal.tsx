import React, { useEffect, useMemo } from 'react';
import {
  getCharacterAffiliations,
  getCharacterRoles,
  ROLE_META,
} from '../data/character-profiles';
import { PortraitImage } from './PortraitImage';
import {
  getCampColor,
  getCharacter,
  getCharacterRelations,
  getLocation,
} from '../lib/world';
import type { WorldCharacter } from '../types/story';

interface CharacterModalProps {
  characterName: string | null;
  onClose: () => void;
  onSelectCharacter: (name: string) => void;
  onJumpToFaction: (factionName: string) => void;
  onJumpToMap: (locationId: string) => void;
  showSpoilers: boolean;
  onToggleSpoilers: () => void;
}

export const CharacterModal: React.FC<CharacterModalProps> = ({
  characterName,
  onClose,
  onSelectCharacter,
  onJumpToFaction,
  onJumpToMap,
  showSpoilers,
  onToggleSpoilers,
}) => {
  const char: WorldCharacter | undefined = characterName
    ? getCharacter(characterName)
    : undefined;

  useEffect(() => {
    if (!char) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [char, onClose]);

  const relations = useMemo(
    () => (char ? getCharacterRelations(char.name) : []),
    [char]
  );

  if (!char) return null;

  const loc = getLocation(char.locationId);
  const roles = getCharacterRoles(char);
  const affiliations = getCharacterAffiliations(char.name);
  const visibleRelations = showSpoilers
    ? relations
    : relations.filter((r) => (r.visibility ?? 'public') === 'public');
  const hiddenCount = relations.length - visibleRelations.length;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`${char.name} 상세 정보`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="char-modal">
        <button
          type="button"
          className="modal-close-btn"
          aria-label="닫기"
          onClick={onClose}
        >
          ✕
        </button>

        <div className="char-modal-portrait">
          <PortraitImage character={char} />
        </div>

        <div className="char-modal-body">
          <div className="char-modal-header">
            <div className="char-modal-badges">
              <span
                className="camp-badge"
                style={{ backgroundColor: getCampColor(char.camp) }}
              >
                {char.camp}
              </span>
              <button
                type="button"
                className="badge-link"
                onClick={() => {
                  onClose();
                  onJumpToFaction(char.faction);
                }}
              >
                🏛️ {char.faction} →
              </button>
              {affiliations.map((aff) => (
                <button
                  key={aff.faction}
                  type="button"
                  className="badge-link badge-link--affil"
                  title={aff.note}
                  onClick={() => {
                    onClose();
                    onJumpToFaction(aff.faction);
                  }}
                >
                  🔗 {aff.faction} ({aff.note.split('(')[0].trim()}) →
                </button>
              ))}
              {loc && (
                <button
                  type="button"
                  className="badge-link"
                  onClick={() => {
                    onClose();
                    onJumpToMap(loc.id);
                  }}
                >
                  📍 {loc.name} →
                </button>
              )}
            </div>
            <h2 className="char-modal-name">{char.name}</h2>
            <p className="char-modal-title">{char.title}</p>
          </div>

          <div className="char-meta-grid">
            <div className="char-meta-box">
              <span className="meta-label">무공 경지</span>
              <strong>{char.realm}</strong>
            </div>
            <div className="char-meta-box">
              <span className="meta-label">연령 · 성별</span>
              <strong>
                {char.age}
                {char.gender ? ` · ${char.gender}` : ''}
              </strong>
            </div>
            <div className="char-meta-box char-meta-box--full">
              <span className="meta-label">장기 · 직능</span>
              <div className="role-badges-row role-badges-row--lg">
                {roles.map((r, idx) => (
                  <span
                    key={r}
                    className="role-badge role-badge--lg"
                    style={{ borderColor: ROLE_META[r].color, color: ROLE_META[r].color }}
                  >
                    {ROLE_META[r].icon} {ROLE_META[r].label}
                    <small className="role-badge-sub">
                      {idx === 0 ? '주 장기' : '부 장기'} · {ROLE_META[r].desc}
                    </small>
                  </span>
                ))}
              </div>
            </div>
            {char.personality && (
              <div className="char-meta-box char-meta-box--full">
                <span className="meta-label">성격</span>
                <strong>{char.personality}</strong>
              </div>
            )}
          </div>

          <div className="char-modal-section">
            <h3>인물 열전</h3>
            <p>{char.description}</p>
          </div>

          {char.voice && (
            <div className="char-modal-section">
              <h3>화법 · 어조</h3>
              <p className="voice-quote">{char.voice}</p>
            </div>
          )}

          <div className="char-modal-section">
            <div className="detail-section-head">
              <h3>
                인연 · 관계망 ({visibleRelations.length}
                {hiddenCount > 0 ? ` / 전체 ${relations.length}` : ''})
              </h3>
              {hiddenCount > 0 && (
                <button
                  type="button"
                  className="btn-ghost-sm"
                  onClick={onToggleSpoilers}
                >
                  🔒 비화·풍문 {hiddenCount}건 보기
                </button>
              )}
            </div>

            {visibleRelations.length === 0 ? (
              <p className="muted-hint">
                {hiddenCount > 0
                  ? '공개된 관계는 없으나 숨겨진 풍문·비화가 있습니다.'
                  : '기록된 개별 관계가 없습니다.'}
              </p>
            ) : (
              <div className="modal-rel-list">
                {visibleRelations.map((rel, idx) => {
                  const otherName =
                    rel.source === char.name ? rel.target : rel.source;
                  const other = getCharacter(otherName);
                  return (
                    <div
                      key={`${rel.source}-${rel.target}-${idx}`}
                      className={`modal-rel-item vis-${rel.visibility ?? 'public'}`}
                    >
                      <div className="modal-rel-top">
                        <button
                          type="button"
                          className="modal-rel-peer"
                          onClick={() => onSelectCharacter(otherName)}
                        >
                          {other && (
                            <span className="tiny-avatar-frame">
                              <PortraitImage character={other} compact />
                            </span>
                          )}
                          <strong>{otherName}</strong>
                          {other && (
                            <span className="peer-faction">{other.faction}</span>
                          )}
                        </button>
                        {rel.kind && (
                          <span className="relation-kind">{rel.kind}</span>
                        )}
                        {rel.visibility && rel.visibility !== 'public' && (
                          <span className={`vis-badge vis-badge--${rel.visibility}`}>
                            {rel.visibility === 'secret' ? '비화' : '풍문'}
                          </span>
                        )}
                      </div>
                      <p className="relation-desc">{rel.description}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
