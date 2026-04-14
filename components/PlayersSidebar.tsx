'use client';
import * as Progress from '@radix-ui/react-progress';
import * as Tooltip from '@radix-ui/react-tooltip';
import type { Player } from '@/lib/hooks/useGame';

interface PlayersSidebarProps {
  players: Player[];
  currentNickname: string;
  gameStatus: string;
  targetArticle?: string;
}

const AVATAR_COLORS = [
  '#00FF88', '#4F46E5', '#7C3AED', '#F59E0B',
  '#EF4444', '#06B6D4', '#EC4899', '#10B981',
  '#8B5CF6', '#F97316',
];

function formatTime(ms: number | null): string {
  if (!ms) return '--';
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return m > 0 ? `${m}m ${s % 60}s` : `${s}s`;
}

export default function PlayersSidebar({ players, currentNickname, gameStatus, targetArticle }: PlayersSidebarProps) {
  const isPlaying = gameStatus === 'playing' || gameStatus === 'finished';
  const sorted = isPlaying
    ? [...players].sort((a, b) => {
        if (a.finished && !b.finished) return -1;
        if (!a.finished && b.finished) return 1;
        if (a.finished && b.finished) return (a.finishTime ?? 0) - (b.finishTime ?? 0);
        return b.moves - a.moves;
      })
    : players;

  const maxMoves = Math.max(...players.map((p) => p.moves), 1);

  return (
    <Tooltip.Provider delayDuration={300}>
      <div className="sidebar-section">
        <h3>Jogadores {players.filter((p) => p.connected).length}/{players.length}</h3>
        <div className="sidebar-players-list">
          {sorted.map((player, i) => {
            const color = AVATAR_COLORS[players.findIndex((p) => p.nickname === player.nickname) % AVATAR_COLORS.length];
            const isMe = player.nickname === currentNickname;
            const progress = isPlaying ? Math.max(5, (player.moves / maxMoves) * 100) : 0;

            return (
              <Tooltip.Root key={player.nickname}>
                <Tooltip.Trigger asChild>
                  <div className={`sidebar-player ${isMe ? 'sidebar-player-me' : ''} ${!player.connected ? 'sidebar-player-disconnected' : ''}`}>
                    <div className="mini-avatar" style={{ background: color }}>
                      {player.nickname[0].toUpperCase()}
                      {player.finished && (
                        <span className="finish-star">🏆</span>
                      )}
                    </div>

                    <div className="player-info">
                      <div className="name-row">
                        <span className="name">
                          {player.nickname}{isMe ? ' (você)' : ''}
                        </span>
                        {!player.connected && (
                          <span className="disconnected-badge">offline</span>
                        )}
                      </div>

                      {isPlaying && (
                        <>
                          <div className="player-stats-row">
                            <span className="stat-pill">{player.moves} cliques</span>
                            {player.finished && (
                              <span className="stat-pill finish-pill">✓ {formatTime(player.finishTime)}</span>
                            )}
                          </div>
                          <Progress.Root className="progress-root" value={progress}>
                            <Progress.Indicator
                              className="progress-indicator"
                              style={{
                                width: `${progress}%`,
                                background: player.finished ? 'var(--accent-green)' : color,
                              }}
                            />
                          </Progress.Root>
                        </>
                      )}
                    </div>

                    {isPlaying && (
                      <span className="player-rank">#{i + 1}</span>
                    )}
                  </div>
                </Tooltip.Trigger>
                {isPlaying && player.currentPage && (
                  <Tooltip.Portal>
                    <Tooltip.Content className="tooltip-content" sideOffset={5}>
                      📍 {player.currentPage}
                      <Tooltip.Arrow className="tooltip-arrow" />
                    </Tooltip.Content>
                  </Tooltip.Portal>
                )}
              </Tooltip.Root>
            );
          })}
        </div>
      </div>
    </Tooltip.Provider>
  );
}
