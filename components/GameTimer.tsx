'use client';
import { useEffect, useState } from 'react';

interface GameTimerProps {
  startTime: number | null;
  running: boolean;
}

export default function GameTimer({ startTime, running }: GameTimerProps) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!running || !startTime) return;

    const interval = setInterval(() => {
      setElapsed(Date.now() - startTime);
    }, 1000);

    return () => clearInterval(interval);
  }, [running, startTime]);

  const minutes = Math.floor(elapsed / 60000);
  const seconds = Math.floor((elapsed % 60000) / 1000);
  const isLong = minutes >= 5;

  return (
    <div className={`game-timer ${isLong ? 'game-timer-long' : ''}`}>
      <span className="timer-icon">⏱</span>
      <span className="timer-value">
        {minutes.toString().padStart(2, '0')}:{seconds.toString().padStart(2, '0')}
      </span>
    </div>
  );
}
