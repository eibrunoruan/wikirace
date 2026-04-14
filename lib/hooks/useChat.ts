'use client';
import { useEffect, useState, useCallback, useRef } from 'react';
import { getSocket } from '../socket';

export interface ChatMessage {
  id: string;
  nickname: string;
  text: string;
  timestamp: number;
  system?: boolean;
}

export function useChat(roomCode: string | undefined) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const socketRef = useRef(getSocket());

  useEffect(() => {
    const socket = socketRef.current;

    const onReceiveMessage = (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    };

    const onPlayerJoined = ({ nickname }: { nickname: string }) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `sys-${Date.now()}`,
          nickname: 'sistema',
          text: `${nickname} entrou na sala`,
          timestamp: Date.now(),
          system: true,
        },
      ]);
    };

    const onPlayerLeft = ({ nickname }: { nickname: string }) => {
      setMessages((prev) => [
        ...prev,
        {
          id: `sys-${Date.now()}`,
          nickname: 'sistema',
          text: `${nickname} saiu da sala`,
          timestamp: Date.now(),
          system: true,
        },
      ]);
    };

    socket.on('receive-message', onReceiveMessage);
    socket.on('player-joined', onPlayerJoined);
    socket.on('player-left', onPlayerLeft);

    return () => {
      socket.off('receive-message', onReceiveMessage);
      socket.off('player-joined', onPlayerJoined);
      socket.off('player-left', onPlayerLeft);
    };
  }, []);

  const sendMessage = useCallback(
    (text: string, nickname: string) => {
      if (!text.trim() || !roomCode) return;
      socketRef.current.emit('chat-message', { roomCode, nickname, text: text.trim() });
    },
    [roomCode]
  );

  return { messages, sendMessage };
}
