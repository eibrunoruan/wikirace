const { createServer } = require('node:http');
const next = require('next');
const { Server } = require('socket.io');
const gm = require('./lib/gameManager');

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

const LOBBY_TIMEOUT = 5 * 60 * 1000; // 5 minutes

app.prepare().then(() => {
  const httpServer = createServer(handler);
  const io = new Server(httpServer, {
    cors: { origin: '*' },
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] Connected: ${socket.id}`);

    // ─── CREATE ROOM ───
    socket.on('create-room', ({ nickname, language }) => {
      if (!nickname || nickname.trim().length === 0) {
        return socket.emit('error', { message: 'Nickname é obrigatório' });
      }

      const room = gm.createRoom(nickname.trim(), language || 'pt');
      const result = gm.addPlayer(room.code, nickname.trim(), socket.id);

      if (result.error) {
        return socket.emit('error', { message: result.error });
      }

      socket.join(room.code);

      // Start lobby timeout
      room.lobbyTimer = setTimeout(() => {
        io.to(room.code).emit('lobby-closing', {
          reason: 'Tempo do lobby expirou (5 minutos)',
        });
        // Give 5 seconds before actually closing
        setTimeout(() => {
          if (room.status === 'waiting') {
            io.to(room.code).emit('room-closed', {
              reason: 'Lobby expirado',
            });
            gm.cleanupRoom(room.code);
          }
        }, 5000);
      }, LOBBY_TIMEOUT);

      socket.emit('room-created', { roomCode: room.code });
      socket.emit('room-state', gm.getRoomState(room.code));

      console.log(`[Room] Created: ${room.code} by ${nickname}`);
    });

    // ─── JOIN ROOM ───
    socket.on('join-room', ({ roomCode, nickname }) => {
      if (!nickname || nickname.trim().length === 0) {
        return socket.emit('error', { message: 'Nickname é obrigatório' });
      }
      if (!roomCode) {
        return socket.emit('error', { message: 'Código da sala é obrigatório' });
      }

      const code = roomCode.toUpperCase().trim();
      const result = gm.addPlayer(code, nickname.trim(), socket.id);

      if (result.error) {
        return socket.emit('error', { message: result.error });
      }

      socket.join(code);

      if (result.reconnected && result.room?.status === 'playing') {
        // Reconnection during game
        const playerState = gm.getPlayerState(code, nickname.trim());
        const roomState = gm.getRoomState(code);
        socket.emit('rejoined', {
          playerState,
          roomState,
        });
        // Notify others
        socket.to(code).emit('player-reconnected', { nickname: nickname.trim() });
        console.log(`[Room] ${nickname} reconnected to ${code}`);
      } else {
        // Normal join
        socket.emit('room-state', gm.getRoomState(code));
        socket.to(code).emit('player-joined', { nickname: nickname.trim() });
        // Send updated state to all
        io.to(code).emit('room-state', gm.getRoomState(code));
        console.log(`[Room] ${nickname} joined ${code}`);
      }
    });

    // ─── START GAME ───
    socket.on('start-game', ({ difficulty, customStart, customTarget }) => {
      const found = gm.findRoomBySocket(socket.id);
      if (!found) return socket.emit('error', { message: 'Você não está em uma sala' });

      const { code, nickname, room } = found;

      if (room.host !== nickname) {
        return socket.emit('error', { message: 'Apenas o host pode iniciar o jogo' });
      }

      if (room.players.size < 1) {
        return socket.emit('error', { message: 'Precisa de pelo menos 1 jogador' });
      }

      // Countdown
      room.status = 'countdown';
      io.to(code).emit('countdown', { seconds: 3 });

      let count = 3;
      const countdownInterval = setInterval(() => {
        count--;
        if (count > 0) {
          io.to(code).emit('countdown', { seconds: count });
        } else {
          clearInterval(countdownInterval);

          const result = gm.startGame(code, difficulty, customStart, customTarget);
          if (result.error) {
            return io.to(code).emit('error', { message: result.error });
          }

          io.to(code).emit('game-started', {
            startArticle: result.start,
            targetArticle: result.target,
            difficulty: room.difficulty,
            round: room.round,
          });

          // Also emit full room state so clients have latest data
          io.to(code).emit('room-state', gm.getRoomState(code));

          console.log(`[Game] Started in ${code}: "${result.start}" → "${result.target}" (${difficulty})`);
        }
      }, 1000);
    });

    // ─── NAVIGATE ───
    socket.on('navigate', ({ articleTitle }) => {
      const found = gm.findRoomBySocket(socket.id);
      if (!found) return;

      const { code, nickname } = found;
      const result = gm.navigatePlayer(code, nickname, articleTitle);

      if (result.error) {
        return socket.emit('error', { message: result.error });
      }

      // Broadcast progress to all players
      io.to(code).emit('player-progress', {
        nickname,
        moves: result.player.moves,
        currentPage: result.player.currentPage,
        pathLength: result.player.path.length,
      });

      if (result.won) {
        io.to(code).emit('game-won', {
          winner: nickname,
          path: result.player.path,
          moves: result.player.moves,
          time: result.player.finishTime,
        });
        console.log(`[Game] ${nickname} won in ${code}! ${result.player.moves} moves, ${Math.round(result.player.finishTime / 1000)}s`);
      }
    });

    // ─── GO BACK ───
    socket.on('go-back', () => {
      const found = gm.findRoomBySocket(socket.id);
      if (!found) return;

      const { code, nickname } = found;
      const result = gm.goBack(code, nickname);

      if (result.error) {
        return socket.emit('error', { message: result.error });
      }

      socket.emit('go-back-result', {
        currentPage: result.player.currentPage,
        path: result.player.path,
      });

      io.to(code).emit('player-progress', {
        nickname,
        moves: result.player.moves,
        currentPage: result.player.currentPage,
        pathLength: result.player.path.length,
      });
    });

    // ─── CHAT ───
    socket.on('chat-message', ({ roomCode, nickname, text }) => {
      const room = gm.getRoom(roomCode);
      if (!room) return;
      if (!text || text.trim().length === 0) return;
      const msg = {
        id: `${socket.id}-${Date.now()}`,
        nickname,
        text: text.trim().substring(0, 200),
        timestamp: Date.now(),
        system: false,
      };
      io.to(roomCode).emit('receive-message', msg);
    });

    // ─── REMATCH ───
    socket.on('rematch', () => {
      const found = gm.findRoomBySocket(socket.id);
      if (!found) return;

      const { code, nickname, room } = found;

      if (room.host !== nickname) {
        return socket.emit('error', { message: 'Apenas o host pode iniciar revanche' });
      }

      gm.resetForRematch(code);
      io.to(code).emit('room-state', gm.getRoomState(code));
      io.to(code).emit('rematch-started', {});
      console.log(`[Game] Rematch in ${code}`);
    });

    // ─── DISCONNECT ───
    socket.on('disconnect', () => {
      const found = gm.findRoomBySocket(socket.id);
      if (!found) return;

      const { code, nickname } = found;
      const room = gm.removePlayer(code, nickname);

      if (room) {
        socket.to(code).emit('player-left', { nickname });
        io.to(code).emit('room-state', gm.getRoomState(code));
        console.log(`[Room] ${nickname} disconnected from ${code}`);
      } else {
        console.log(`[Room] ${code} deleted (empty)`);
      }
    });
  });

  httpServer.listen(port, () => {
    console.log(`\n  🏁 WikiRace server ready!`);
    console.log(`  → http://localhost:${port}\n`);
  });
});
