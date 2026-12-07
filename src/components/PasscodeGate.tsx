import React, { useState } from 'react';

const PASS_HASH =
  'e509ef90c74120f674041077c10a1a334e61308b562d2453735ddd1c29580457';
const PASS_SALT = 'baekya-codex:';
export const UNLOCK_STORAGE_KEY = 'baekya-codex-unlocked-v1';

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

interface PasscodeGateProps {
  onUnlock: () => void;
}

export const PasscodeGate: React.FC<PasscodeGateProps> = ({ onUnlock }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) {
      setError('비밀번호를 입력해 주세요.');
      return;
    }
    setChecking(true);
    setError('');
    try {
      const hex = await sha256Hex(`${PASS_SALT}${trimmed}`);
      if (hex === PASS_HASH) {
        try {
          sessionStorage.setItem(UNLOCK_STORAGE_KEY, '1');
        } catch {
          // ignore storage errors
        }
        onUnlock();
      } else {
        setError('비밀번호가 일치하지 않습니다.');
        setCode('');
      }
    } catch {
      setError('인증 처리 중 오류가 발생했습니다. HTTPS 환경에서 다시 시도해 주세요.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="gate-screen">
      <div className="gate-card">
        <div className="gate-seal">白夜</div>
        <h1 className="gate-title">《백야잠룡》 강호 지리지</h1>
        <p className="gate-subtitle">
          비공개 세계관 · 세력 · 인물 도감입니다.
          <br />
          열람을 위해 입장 비밀번호를 입력해 주세요.
        </p>

        <form className="gate-form" onSubmit={handleSubmit}>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            className="codex-input gate-input"
            placeholder="비밀번호 6자리 입력"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              if (error) setError('');
            }}
            disabled={checking}
          />
          {error && <p className="gate-error">{error}</p>}
          <button
            type="submit"
            className="btn-primary gate-submit"
            disabled={checking}
          >
            {checking ? '확인 중...' : '지리지 열람하기'}
          </button>
        </form>
      </div>
    </div>
  );
};
