'use client';
import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useGame } from '@/lib/hooks/useGame';
import WikipediaViewer from '@/components/WikipediaViewer';
import PlayersSidebar from '@/components/PlayersSidebar';
import PathHistory from '@/components/PathHistory';
import GameHeader from '@/components/GameHeader';
import VictoryModal from '@/components/VictoryModal';

type Difficulty = 'easy' | 'medium' | 'hard' | 'impossible';

const DIFFICULTIES: { key: Difficulty; icon: string; name: string; cssClass: string }[] = [
  { key: 'easy', icon: '🟢', name: 'Mais Fácil que tirar Leite de Criança', cssClass: 'easy' },
  { key: 'medium', icon: '🟡', name: 'Mamão com Açúcar', cssClass: 'medium' },
  { key: 'hard', icon: '🔴', name: 'Difícil', cssClass: 'hard' },
  { key: 'impossible', icon: '💀', name: 'Escapar do Epstein (Na ilha)', cssClass: 'impossible' },
];

const AVATAR_COLORS = [
  '#00FF88', '#4F46E5', '#7C3AED', '#F59E0B',
  '#EF4444', '#06B6D4', '#EC4899', '#10B981',
  '#8B5CF6', '#F97316',
];

export default function PartyPage() {
  const params = useParams();
  const code = params.code as string;

  const {
    roomState,
    countdown,
    gameWon,
    error,
    myPath,
    currentPage,
    isConnected,
    joinRoom,
    startGame,
    navigate,
    goBack,
    rematch,
  } = useGame(code);

  const [nickname, setNickname] = useState('');
  const [hasJoined, setHasJoined] = useState(false);
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('medium');
  const [useCustomTopic, setUseCustomTopic] = useState(false);
  const [customStart, setCustomStart] = useState('');
  const [customTarget, setCustomTarget] = useState('');
  const [copied, setCopied] = useState(false);
  const [lobbyTime, setLobbyTime] = useState(300); // 5 minutes in seconds

  // Try to get nickname from sessionStorage for reconnection
  useEffect(() => {
    const saved = sessionStorage.getItem(`wikirace-nick-${code}`);
    if (saved) {
      setNickname(saved);
      // Auto-rejoin
      joinRoom(code, saved);
      setHasJoined(true);
    }
  }, [code, joinRoom]);

  // Save nickname on join
  const handleJoin = useCallback(() => {
    if (!nickname.trim()) return;
    sessionStorage.setItem(`wikirace-nick-${code}`, nickname.trim());
    joinRoom(code, nickname.trim());
    setHasJoined(true);
  }, [code, nickname, joinRoom]);

  // Lobby countdown timer
  useEffect(() => {
    if (roomState?.status !== 'waiting') return;

    const interval = setInterval(() => {
      setLobbyTime((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(interval);
  }, [roomState?.status]);

  // Copy room code
  const handleCopy = useCallback(() => {
    const url = `${window.location.origin}/party/${code}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }, [code]);

  // Handle start game
  const handleStartGame = useCallback(() => {
    if (useCustomTopic && customStart.trim() && customTarget.trim()) {
      startGame(selectedDifficulty, customStart.trim(), customTarget.trim());
    } else {
      startGame(selectedDifficulty);
    }
  }, [selectedDifficulty, useCustomTopic, customStart, customTarget, startGame]);

  // Handle navigation in game
  const handleNavigate = useCallback((title: string) => {
    navigate(title);
  }, [navigate]);

  // Handle rematch
  const handleRematch = useCallback(() => {
    rematch();
  }, [rematch]);

  const isHost = roomState?.host === nickname;
  const myMoves = roomState?.players.find(p => p.nickname === nickname)?.moves ?? 0;

  // ─── NOT JOINED YET ───
  if (!hasJoined) {
    return (
      <main className="landing">
        <div className="logo">
          <span className="emoji-race">🏁</span>
          <h1>WikiRace</h1>
          <p className="subtitle">Sala: {code}</p>
        </div>

        <div className="landing-card glass-card">
          <h2>Entrar na Sala</h2>
          <div className="form-group">
            <label htmlFor="party-nickname">Seu apelido</label>
            <input
              id="party-nickname"
              className="input input-lg"
              type="text"
              placeholder="Digite seu nickname..."
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={20}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
            />
          </div>
          <button
            className="btn btn-primary btn-lg"
            onClick={handleJoin}
            disabled={!nickname.trim()}
            style={{ width: '100%', marginTop: 16 }}
          >
            🚀 Entrar
          </button>
        </div>

        {error && <div className="error-toast">{error}</div>}
      </main>
    );
  }

  // ─── LOADING ───
  if (!roomState) {
    return (
      <div className="loading-page">
        <div className="loading-spinner" />
        <p>Conectando à sala {code}...</p>
        {error && <div className="error-toast">{error}</div>}
      </div>
    );
  }

  // ─── COUNTDOWN ───
  if (countdown !== null && countdown > 0) {
    return (
      <div className="countdown-overlay">
        <div className="countdown-number" key={countdown}>
          {countdown}
        </div>
      </div>
    );
  }

  // ─── GAME PLAYING ───
  if (roomState.status === 'playing' || roomState.status === 'finished') {
    return (
      <div className="party-container">
        <div className="game-layout">
          <GameHeader
            startArticle={roomState.startArticle}
            targetArticle={roomState.targetArticle}
            startTime={roomState.startTime}
            moves={myMoves}
            playerCount={roomState.players.filter(p => p.connected).length}
          />

          <div className="game-body">
            <div className="game-content">
              <WikipediaViewer
                articleTitle={currentPage}
                language={roomState.language}
                onNavigate={handleNavigate}
              />
            </div>

            <div className="game-sidebar">
              <PlayersSidebar
                players={roomState.players}
                currentNickname={nickname}
                gameStatus={roomState.status}
              />
              <PathHistory
                path={myPath}
                startArticle={roomState.startArticle}
              />
            </div>
          </div>

          <div className="game-footer">
            <button
              className="btn btn-secondary btn-sm"
              onClick={goBack}
              disabled={myPath.length <= 1}
            >
              ← Voltar
            </button>
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              {currentPage}
            </span>
            <button
              className="btn btn-secondary btn-sm btn-icon"
              onClick={() => window.location.href = '/'}
              title="Sair"
            >
              🏠
            </button>
          </div>
        </div>

        {/* Victory Modal */}
        {gameWon && (
          <VictoryModal
            gameWon={gameWon}
            currentNickname={nickname}
            isHost={isHost}
            onRematch={handleRematch}
            onBackToLobby={() => window.location.reload()}
          />
        )}

        {error && <div className="error-toast">{error}</div>}
      </div>
    );
  }

  // ─── LOBBY ───
  return (
    <main className="lobby">
      <div className="lobby-card glass-card">
        {/* Room Code */}
        <div className="room-code-display" onClick={handleCopy}>
          <div className="label">Código da sala</div>
          <div className={`code ${copied ? 'copied-feedback' : ''}`}>
            {code}
          </div>
          <div className="copy-hint">
            {copied ? '✅ Link copiado!' : '📋 Clique para copiar o link'}
          </div>
        </div>

        {/* Lobby Timer */}
        <div className="lobby-timer">
          Lobby fecha em <span>{Math.floor(lobbyTime / 60)}:{(lobbyTime % 60).toString().padStart(2, '0')}</span>
        </div>

        {/* Players */}
        <ul className="players-list">
          {roomState.players.map((player, i) => (
            <li key={player.nickname} className="player-item">
              <div
                className="player-avatar"
                style={{ background: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
              >
                {player.nickname[0].toUpperCase()}
              </div>
              <span className="player-name">{player.nickname}</span>
              {player.nickname === roomState.host && (
                <span className="player-badge host">Host</span>
              )}
              {player.nickname === nickname && (
                <span className="player-badge you">Você</span>
              )}
            </li>
          ))}
        </ul>

        {/* Host Controls */}
        {isHost && (
          <>
            {/* Difficulty Selector */}
            <div className="difficulty-selector">
              <div className="label">Dificuldade</div>
              <div className="difficulty-grid">
                {DIFFICULTIES.map((diff) => (
                  <button
                    key={diff.key}
                    className={`diff-btn ${diff.cssClass} ${selectedDifficulty === diff.key && !useCustomTopic ? 'active' : ''}`}
                    onClick={() => {
                      setSelectedDifficulty(diff.key);
                      setUseCustomTopic(false);
                    }}
                  >
                    <span className="diff-icon">{diff.icon}</span>
                    <span className="diff-name">{diff.name}</span>
                  </button>
                ))}
              </div>

              {/* Custom Topic Toggle */}
              <button
                className={`diff-btn ${useCustomTopic ? 'active hard' : ''}`}
                onClick={() => setUseCustomTopic(!useCustomTopic)}
                style={{ width: '100%', marginTop: 8 }}
              >
                <span className="diff-icon">✏️</span>
                <span className="diff-name">Tópico Customizado</span>
              </button>

              {useCustomTopic && (
                <div className="custom-topic">
                  <div className="row">
                    <input
                      className="input"
                      placeholder="Artigo inicial (ex: Macaco)"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                    />
                  </div>
                  <div className="row">
                    <span className="arrow">→</span>
                    <input
                      className="input"
                      placeholder="Artigo alvo (ex: Revolução Francesa)"
                      value={customTarget}
                      onChange={(e) => setCustomTarget(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Start Button */}
            <button
              className="btn btn-primary btn-lg"
              onClick={handleStartGame}
              style={{ width: '100%' }}
              disabled={useCustomTopic && (!customStart.trim() || !customTarget.trim())}
              id="start-game-btn"
            >
              🚀 Iniciar Jogo
            </button>
          </>
        )}

        {!isHost && (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '16px 0' }}>
            <div className="loading-spinner" style={{ margin: '0 auto 12px' }} />
            Aguardando o host iniciar o jogo...
          </div>
        )}
      </div>

      {error && <div className="error-toast">{error}</div>}
    </main>
  );
}
