import React, { useEffect, useState } from 'react';
import { getCampColor, getPortraitUrl } from '../lib/world';
import type { WorldCharacter } from '../types/story';

interface PortraitImageProps {
  character: WorldCharacter;
  compact?: boolean;
}

export const PortraitImage: React.FC<PortraitImageProps> = ({
  character,
  compact = false,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [character.name, character.portrait]);

  if (!character.hasPortrait || failed) {
    const color = getCampColor(character.camp);
    const monogram = character.name.slice(0, compact ? 1 : 2);
    return (
      <div
        className={`portrait-placeholder ${compact ? 'is-compact' : ''}`}
        style={{ '--ph-color': color } as React.CSSProperties}
        aria-label={`${character.name} 초상화 준비 중`}
      >
        <span className="portrait-ph-seal">{monogram}</span>
        {!compact && <span className="portrait-ph-label">초상화 준비 중</span>}
      </div>
    );
  }

  return (
    <img
      src={getPortraitUrl(character)}
      alt={character.name}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
};
