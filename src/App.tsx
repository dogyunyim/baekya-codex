import React, { useEffect, useState } from 'react';
import { AtlasView } from './components/AtlasView';
import { CharacterModal } from './components/CharacterModal';
import { CharactersView } from './components/CharactersView';
import { FactionsView } from './components/FactionsView';
import { LoreRelationsView } from './components/LoreRelationsView';
import { PasscodeGate, UNLOCK_STORAGE_KEY } from './components/PasscodeGate';
import { WORLD } from './lib/world';

type ActiveTab = 'atlas' | 'factions' | 'characters' | 'lore';
type ThemeMode = 'hanji' | 'ink';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('atlas');
  const [selectedLocationId, setSelectedLocationId] = useState<string>('murim');
  const [selectedFactionName, setSelectedFactionName] = useState<string>('무림맹');
  const [selectedCharacterName, setSelectedCharacterName] = useState<string | null>(null);
  const [showSpoilers, setShowSpoilers] = useState<boolean>(false);
  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(UNLOCK_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem('baekya-codex-theme') === 'ink' ? 'ink' : 'hanji';
    } catch {
      return 'hanji';
    }
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('baekya-codex-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const handleJumpToMap = (locationId: string) => {
    setSelectedLocationId(locationId);
    setActiveTab('atlas');
  };

  const handleJumpToFaction = (factionName: string) => {
    setSelectedFactionName(factionName);
    setActiveTab('factions');
  };

  const handleLock = () => {
    try {
      sessionStorage.removeItem(UNLOCK_STORAGE_KEY);
    } catch {
      // ignore
    }
    setUnlocked(false);
  };

  if (!unlocked) {
    return <PasscodeGate onUnlock={() => setUnlocked(true)} />;
  }

  return (
    <div className="codex-app">
      <header className="codex-header">
        <div className="codex-brand" onClick={() => setActiveTab('atlas')}>
          <span className="brand-seal">白夜</span>
          <div className="brand-text">
            <strong>백야잠룡 강호 지리지</strong>
            <span>세력 · 인물 · 본거지 전도 도감</span>
          </div>
        </div>

        <nav className="codex-nav" aria-label="주요 메뉴">
          <button
            type="button"
            className={`nav-tab ${activeTab === 'atlas' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('atlas')}
          >
            <span className="nav-icon">🗺️</span>
            <span>중원 전도</span>
            <span className="nav-count">{WORLD.locations.length}</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'factions' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('factions')}
          >
            <span className="nav-icon">🏛️</span>
            <span>세력 지리지</span>
            <span className="nav-count">{WORLD.factions.length}</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'characters' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('characters')}
          >
            <span className="nav-icon">👤</span>
            <span>인물 명감</span>
            <span className="nav-count">{WORLD.characters.length}</span>
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === 'lore' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('lore')}
          >
            <span className="nav-icon">📜</span>
            <span>세계관·관계망</span>
          </button>
        </nav>

        <div className="codex-header-actions">
          <button
            type="button"
            className={`header-pill ${showSpoilers ? 'is-active' : ''}`}
            title="풍문·비화 관계 표시 토글"
            onClick={() => setShowSpoilers((v) => !v)}
          >
            {showSpoilers ? '🔓 비화 공개' : '🔒 비화 숨김'}
          </button>
          <button
            type="button"
            className="header-pill"
            title="한지 / 먹빛 테마 전환"
            onClick={() => setTheme((t) => (t === 'hanji' ? 'ink' : 'hanji'))}
          >
            {theme === 'hanji' ? '🌙 먹빛' : '☀️ 한지'}
          </button>
          <button
            type="button"
            className="header-pill"
            title="지리지 잠그기"
            onClick={handleLock}
          >
            🔐 잠금
          </button>
        </div>
      </header>

      <main className="codex-main">
        {activeTab === 'atlas' && (
          <AtlasView
            selectedLocationId={selectedLocationId}
            onSelectLocation={setSelectedLocationId}
            onSelectFaction={handleJumpToFaction}
            onSelectCharacter={setSelectedCharacterName}
          />
        )}

        {activeTab === 'factions' && (
          <FactionsView
            selectedFactionName={selectedFactionName}
            onSelectFaction={setSelectedFactionName}
            onJumpToMap={handleJumpToMap}
            onSelectCharacter={setSelectedCharacterName}
            showSpoilers={showSpoilers}
            onToggleSpoilers={() => setShowSpoilers((v) => !v)}
          />
        )}

        {activeTab === 'characters' && (
          <CharactersView
            onSelectCharacter={setSelectedCharacterName}
            onSelectFaction={handleJumpToFaction}
          />
        )}

        {activeTab === 'lore' && (
          <LoreRelationsView
            onSelectCharacter={setSelectedCharacterName}
            showSpoilers={showSpoilers}
            onToggleSpoilers={() => setShowSpoilers((v) => !v)}
          />
        )}
      </main>

      {/* 모바일 하단 내비게이션 */}
      <nav className="mobile-bottom-nav" aria-label="모바일 하단 메뉴">
        <button
          type="button"
          className={activeTab === 'atlas' ? 'is-active' : ''}
          onClick={() => setActiveTab('atlas')}
        >
          <span>🗺️</span>
          <span>전도</span>
        </button>
        <button
          type="button"
          className={activeTab === 'factions' ? 'is-active' : ''}
          onClick={() => setActiveTab('factions')}
        >
          <span>🏛️</span>
          <span>세력</span>
        </button>
        <button
          type="button"
          className={activeTab === 'characters' ? 'is-active' : ''}
          onClick={() => setActiveTab('characters')}
        >
          <span>👤</span>
          <span>인물</span>
        </button>
        <button
          type="button"
          className={activeTab === 'lore' ? 'is-active' : ''}
          onClick={() => setActiveTab('lore')}
        >
          <span>📜</span>
          <span>세계관</span>
        </button>
      </nav>

      <CharacterModal
        characterName={selectedCharacterName}
        onClose={() => setSelectedCharacterName(null)}
        onSelectCharacter={setSelectedCharacterName}
        onJumpToFaction={handleJumpToFaction}
        onJumpToMap={handleJumpToMap}
        showSpoilers={showSpoilers}
        onToggleSpoilers={() => setShowSpoilers((v) => !v)}
      />
    </div>
  );
};

export default App;
