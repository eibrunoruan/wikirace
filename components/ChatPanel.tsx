'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import type { ChatMessage } from '@/lib/hooks/useChat';

interface ChatPanelProps {
  messages: ChatMessage[];
  nickname: string;
  onSend: (text: string) => void;
  compact?: boolean;
}

export default function ChatPanel({ messages, nickname, onSend, compact = false }: ChatPanelProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = useCallback(() => {
    if (!input.trim()) return;
    onSend(input.trim());
    setInput('');
  }, [input, onSend]);

  const formatTime = (ts: number) => {
    const d = new Date(ts);
    return `${d.getHours().toString().padStart(2, '0')}:${d.getMinutes().toString().padStart(2, '0')}`;
  };

  return (
    <div className={`chat-panel ${compact ? 'chat-compact' : ''}`}>
      <div className="chat-header">
        <span className="chat-icon">💬</span>
        <span>Chat</span>
        <span className="chat-badge">{messages.length}</span>
      </div>

      <div className="chat-messages">
        {messages.length === 0 && (
          <p className="chat-empty">Sem mensagens ainda. Seja o primeiro!</p>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`chat-msg ${msg.system ? 'chat-msg-system' : ''} ${msg.nickname === nickname ? 'chat-msg-mine' : ''}`}
          >
            {!msg.system && (
              <div className="chat-msg-header">
                <span className={`chat-nick ${msg.nickname === nickname ? 'mine' : ''}`}>
                  {msg.nickname === nickname ? 'Você' : msg.nickname}
                </span>
                <span className="chat-time">{formatTime(msg.timestamp)}</span>
              </div>
            )}
            <div className="chat-msg-text">{msg.text}</div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-row">
        <input
          className="input chat-input"
          type="text"
          placeholder="Mensagem..."
          value={input}
          maxLength={200}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
        />
        <button
          className="btn btn-primary chat-send-btn"
          onClick={handleSend}
          disabled={!input.trim()}
          aria-label="Enviar"
        >
          ↑
        </button>
      </div>
    </div>
  );
}
