'use client';
import { useEffect, useState } from 'react';

interface GameHeaderProps {
  startArticle: string;
  targetArticle: string;
  startTime: number | null;
  moves: number;
  playerCount: number;
}

export default function GameHeader({ startArticle, targetArticle, startTime, moves, playerCount }: GameHeaderProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!startTime) return;

    const interval = setInterval(() => {
      setElapsed(Date.now() - startTime);
    }, 1000);

    return () => clearInterval(interval);
  }, [startTime]);

  const formatTime = (ms: number) => {
    const totalSecs = Math.floor(ms / 1000);
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="game-header">
      <div className="target-info">
        <span className="article-badge start" title={startArticle}>
          🏁 {startArticle}
        </span>
        <span className="arrow">→</span>
        <span className="article-badge target" title={targetArticle}>
          🎯 {targetArticle}
        </span>
      </div>
      <div className="stats">
        <div className="stat" title="Tempo">
          <span>⏱️</span>
          <span className="value">{formatTime(elapsed)}</span>
        </div>
        <div className="stat" title="Cliques">
          <span>📍</span>
          <span className="value">{moves}</span>
        </div>
        <div className="stat" title="Jogadores online">
          <span>👥</span>
          <span className="value">{playerCount}</span>
        </div>
      </div>
    </div>
  );
}
