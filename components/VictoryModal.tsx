'use client';
import * as Dialog from '@radix-ui/react-dialog';
import type { GameWon } from '@/lib/hooks/useGame';
import type { Player } from '@/lib/hooks/useGame';

interface VictoryModalProps {
  gameWon: GameWon;
  currentNickname: string;
  isHost: boolean;
  onRematch: () => void;
  onBackToLobby: () => void;
  allPlayers?: Player[];
}

const MEDALS = ['🥇', '🥈', '🥉'];

function formatTime(ms: number | null): string {
  if (!ms) return '--';
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

export default function VictoryModal({
  gameWon,
  currentNickname,
  isHost,
  onRematch,
  onBackToLobby,
  allPlayers = [],
}: VictoryModalProps) {
  const iWon = gameWon.winner === currentNickname;

  // Build leaderboard from allPlayers (finished first, then by moves desc)
  const finished = allPlayers
    .filter((p) => p.finished)
    .sort((a, b) => (a.finishTime ?? 0) - (b.finishTime ?? 0));
  const unfinished = allPlayers
    .filter((p) => !p.finished)
    .sort((a, b) => b.moves - a.moves);
  const leaderboard = [...finished, ...unfinished];

  return (
    <Dialog.Root open>
      <Dialog.Portal>
        <Dialog.Overlay className="victory-overlay">
          {/* Confetti dots */}
          {iWon && (
            <div className="confetti-container" aria-hidden>
              {Array.from({ length: 30 }).map((_, i) => (
                <div
                  key={i}
                  className="confetti-dot"
                  style={{
                    left: `${Math.random() * 100}%`,
                    animationDelay: `${Math.random() * 2}s`,
                    background: ['#00FF88', '#4F46E5', '#F59E0B', '#EC4899', '#06B6D4'][i % 5],
                  }}
                />
              ))}
            </div>
          )}
        </Dialog.Overlay>

        <Dialog.Content className="victory-modal glass-card" aria-describedby="victory-desc">
          <div className="victory-emoji">{iWon ? '🏆' : '🎉'}</div>

          <Dialog.Title className="victory-title">
            {iWon ? 'Você venceu!' : `${gameWon.winner} venceu!`}
          </Dialog.Title>

          <p id="victory-desc" className="victory-subtitle">
            {iWon
              ? `Em ${gameWon.moves} cliques e ${formatTime(gameWon.time)}`
              : `Em ${gameWon.moves} cliques e ${formatTime(gameWon.time)}`}
          </p>

          {/* Winner Path */}
          {gameWon.path.length > 0 && (
            <div className="victory-path">
              <div className="victory-path-label">Caminho vencedor</div>
              <div className="victory-path-scroll">
                {gameWon.path.map((article, i) => (
                  <span key={i} className="path-step">
                    {i > 0 && <span className="path-arrow">→</span>}
                    <span className={i === 0 ? 'path-start' : i === gameWon.path.length - 1 ? 'path-end' : 'path-mid'}>
                      {article}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Leaderboard */}
          {leaderboard.length > 0 && (
            <div className="victory-leaderboard">
              <div className="leaderboard-label">Placar</div>
              {leaderboard.map((player, i) => (
                <div
                  key={player.nickname}
                  className={`leaderboard-row ${player.nickname === currentNickname ? 'leaderboard-me' : ''}`}
                >
                  <span className="lb-rank">{MEDALS[i] ?? `#${i + 1}`}</span>
                  <span className="lb-name">{player.nickname}</span>
                  <span className="lb-stats">
                    {player.finished
                      ? `${player.moves} cliques · ${formatTime(player.finishTime)}`
                      : `${player.moves} cliques · não terminou`}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="victory-actions">
            {isHost ? (
              <button className="btn btn-primary btn-lg" onClick={onRematch} id="rematch-btn">
                🔄 Revanche
              </button>
            ) : (
              <div className="waiting-host">
                <div className="loading-spinner" style={{ margin: '0 auto 8px' }} />
                Aguardando host iniciar revanche...
              </div>
            )}
            <button className="btn btn-secondary" onClick={onBackToLobby} id="back-home-btn">
              🏠 Voltar ao início
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
