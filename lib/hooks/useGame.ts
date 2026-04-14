'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { getSocket } from '../socket';

export interface Player {
  nickname: string;
  moves: number;
  currentPage: string;
  finished: boolean;
  finishTime: number | null;
  connected: boolean;
  pathLength: number;
}

export interface RoomState {
  code: string;
  host: string;
  language: string;
  difficulty: string | null;
  status: 'waiting' | 'countdown' | 'playing' | 'finished';
  startArticle: string;
  targetArticle: string;
  startTime: number | null;
  winner: string | null;
  round: number;
  players: Player[];
}

export interface GameWon {
  winner: string;
  path: string[];
  moves: number;
  time: number;
}

interface UseGameOptions {
  onRoomCreated?: (code: string) => void;
  onJoinedRoom?: (code: string) => void;
}

export function useGame(roomCode?: string, nickname?: string, options?: UseGameOptions) {
  const [roomState, setRoomState] = useState<RoomState | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [gameWon, setGameWon] = useState<GameWon | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [myPath, setMyPath] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState<string>('');
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(getSocket());
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const socket = socketRef.current;

    const onConnect = () => setIsConnected(true);
    const onDisconnect = () => setIsConnected(false);

    const onRoomState = (state: RoomState) => {
      setRoomState(state);
      setError(null);
      // If we just joined a room from the home page, redirect
      if (optionsRef.current?.onJoinedRoom && state.code) {
        optionsRef.current.onJoinedRoom(state.code);
      }
    };

    const onRoomCreated = ({ roomCode: code }: { roomCode: string }) => {
      optionsRef.current?.onRoomCreated?.(code);
    };

    const onCountdown = ({ seconds }: { seconds: number }) => {
      setCountdown(seconds);
      setRoomState((prev) => prev ? { ...prev, status: 'countdown' } : prev);
    };

    const onGameStarted = (data: { startArticle: string; targetArticle: string; difficulty: string; round: number }) => {
      setCountdown(null);
      setGameWon(null);
      setMyPath([data.startArticle]);
      setCurrentPage(data.startArticle);
      // CRITICAL: Update roomState so UI switches from lobby to game view
      setRoomState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          status: 'playing',
          startArticle: data.startArticle,
          targetArticle: data.targetArticle,
          difficulty: data.difficulty,
          round: data.round,
          startTime: Date.now(),
        };
      });
    };

    const onPlayerProgress = (data: { nickname: string; moves: number; currentPage: string; pathLength: number }) => {
      setRoomState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          players: prev.players.map((p) =>
            p.nickname === data.nickname
              ? { ...p, moves: data.moves, currentPage: data.currentPage, pathLength: data.pathLength }
              : p
          ),
        };
      });
    };

    const onGameWonEvent = (data: GameWon) => {
      setGameWon(data);
      setRoomState((prev) => (prev ? { ...prev, status: 'finished', winner: data.winner } : prev));
    };

    const onGoBackResult = (data: { currentPage: string; path: string[] }) => {
      setCurrentPage(data.currentPage);
      setMyPath(data.path);
    };

    const onRejoined = (data: { playerState: { currentPage: string; path: string[]; moves: number }; roomState: RoomState }) => {
      setRoomState(data.roomState);
      setCurrentPage(data.playerState.currentPage);
      setMyPath(data.playerState.path);
      setError(null);
    };

    const onRematchStarted = () => {
      setGameWon(null);
      setMyPath([]);
      setCurrentPage('');
      setCountdown(null);
    };

    const onError = ({ message }: { message: string }) => {
      setError(message);
      setTimeout(() => setError(null), 5000);
    };

    const onRoomClosed = ({ reason }: { reason: string }) => {
      setError(`Sala fechada: ${reason}`);
      setRoomState(null);
    };

    const onPlayerJoined = ({ nickname: joinedNickname }: { nickname: string }) => {
      console.log(`${joinedNickname} entrou na sala`);
    };

    const onPlayerLeft = ({ nickname: leftNickname }: { nickname: string }) => {
      console.log(`${leftNickname} saiu da sala`);
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room-state', onRoomState);
    socket.on('room-created', onRoomCreated);
    socket.on('countdown', onCountdown);
    socket.on('game-started', onGameStarted);
    socket.on('player-progress', onPlayerProgress);
    socket.on('game-won', onGameWonEvent);
    socket.on('go-back-result', onGoBackResult);
    socket.on('rejoined', onRejoined);
    socket.on('rematch-started', onRematchStarted);
    socket.on('error', onError);
    socket.on('room-closed', onRoomClosed);
    socket.on('player-joined', onPlayerJoined);
    socket.on('player-left', onPlayerLeft);

    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room-state', onRoomState);
      socket.off('room-created', onRoomCreated);
      socket.off('countdown', onCountdown);
      socket.off('game-started', onGameStarted);
      socket.off('player-progress', onPlayerProgress);
      socket.off('game-won', onGameWonEvent);
      socket.off('go-back-result', onGoBackResult);
      socket.off('rejoined', onRejoined);
      socket.off('rematch-started', onRematchStarted);
      socket.off('error', onError);
      socket.off('room-closed', onRoomClosed);
      socket.off('player-joined', onPlayerJoined);
      socket.off('player-left', onPlayerLeft);
    };
  }, []);

  const createRoom = useCallback((nick: string, language: string) => {
    socketRef.current.emit('create-room', { nickname: nick, language });
  }, []);

  const joinRoom = useCallback((code: string, nick: string) => {
    socketRef.current.emit('join-room', { roomCode: code, nickname: nick });
  }, []);

  const startGame = useCallback((difficulty: string, customStart?: string, customTarget?: string) => {
    socketRef.current.emit('start-game', { difficulty, customStart, customTarget });
  }, []);

  const navigate = useCallback((articleTitle: string) => {
    socketRef.current.emit('navigate', { articleTitle });
    setMyPath((prev) => [...prev, articleTitle]);
    setCurrentPage(articleTitle);
  }, []);

  const goBack = useCallback(() => {
    socketRef.current.emit('go-back');
  }, []);

  const rematch = useCallback(() => {
    socketRef.current.emit('rematch');
  }, []);

  return {
    roomState,
    countdown,
    gameWon,
    error,
    myPath,
    currentPage,
    isConnected,
    socket: socketRef.current,
    createRoom,
    joinRoom,
    startGame,
    navigate,
    goBack,
    rematch,
  };
}
