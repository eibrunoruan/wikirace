'use client';
import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useGame } from '@/lib/hooks/useGame';

export default function HomePage() {
  const router = useRouter();
  const [nickname, setNickname] = useState('');
  const [language, setLanguage] = useState<'pt' | 'en'>('pt');
  const [roomCode, setRoomCode] = useState('');
  const [mode, setMode] = useState<'menu' | 'join'>('menu');
  const [joining, setJoining] = useState(false);

  const { createRoom, joinRoom, error } = useGame(undefined, undefined, {
    onRoomCreated: (code) => {
      sessionStorage.setItem(`wikirace-nick-${code}`, nickname.trim());
      router.push(`/party/${code}`);
    },
    onJoinedRoom: (code) => {
      if (joining) {
        router.push(`/party/${code}`);
      }
    },
  });

  const handleCreate = useCallback(() => {
    if (!nickname.trim()) return;
    createRoom(nickname.trim(), language);
  }, [nickname, language, createRoom]);

  const handleJoin = useCallback(() => {
    if (!nickname.trim() || !roomCode.trim()) return;
    setJoining(true);
    sessionStorage.setItem(`wikirace-nick-${roomCode.trim().toUpperCase()}`, nickname.trim());
    joinRoom(roomCode.trim().toUpperCase(), nickname.trim());
  }, [nickname, roomCode, joinRoom]);

  return (
    <main className="landing">
      <div className="bg-gradient" />

      <div className="logo">
        <span className="emoji-race">🏁</span>
        <h1>WikiRace</h1>
        <p className="subtitle">Corrida no Wikipedia — quem chega primeiro, vence!</p>
      </div>

      {mode === 'menu' && (
        <div className="landing-card glass-card">
          <div className="form-group">
            <label htmlFor="nickname-input">Seu apelido</label>
            <input
              id="nickname-input"
              className="input input-lg"
              type="text"
              placeholder="Digite seu nickname..."
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={20}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && nickname.trim() && handleCreate()}
            />
          </div>

          <div className="form-group">
            <label>Idioma do Wikipedia</label>
            <div className="lang-selector">
              <button
                className={`lang-btn ${language === 'pt' ? 'active' : ''}`}
                onClick={() => setLanguage('pt')}
              >
                🇧🇷 Português
              </button>
              <button
                className={`lang-btn ${language === 'en' ? 'active' : ''}`}
                onClick={() => setLanguage('en')}
              >
                🇺🇸 English
              </button>
            </div>
          </div>

          <div className="btn-group" style={{ marginTop: 24 }}>
            <button
              className="btn btn-primary btn-lg"
              onClick={handleCreate}
              disabled={!nickname.trim()}
              id="create-room-btn"
            >
              ✨ Criar Sala
            </button>
            <button
              className="btn btn-secondary btn-lg"
              onClick={() => {
                if (!nickname.trim()) return;
                setMode('join');
              }}
              disabled={!nickname.trim()}
              id="join-room-btn"
            >
              🚪 Entrar em Sala
            </button>
          </div>
        </div>
      )}

      {mode === 'join' && (
        <div className="landing-card glass-card">
          <h2>Entrar em uma Sala</h2>

          <div className="form-group">
            <label htmlFor="room-code-input">Código da Sala</label>
            <input
              id="room-code-input"
              className="input input-code"
              type="text"
              placeholder="ABC123"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              maxLength={6}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
            />
          </div>

          <div className="btn-group" style={{ marginTop: 24 }}>
            <button
              className="btn btn-primary btn-lg"
              onClick={handleJoin}
              disabled={!roomCode.trim() || roomCode.trim().length < 4}
              id="confirm-join-btn"
            >
              🚀 Entrar
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setMode('menu')}
            >
              ← Voltar
            </button>
          </div>
        </div>
      )}

      {error && <div className="error-toast">{error}</div>}
    </main>
  );
}
