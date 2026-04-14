// Game Manager — handles rooms, players, and game state in-memory
const { getRandomPair } = require('./articlePairs');

/** @type {Map<string, Room>} */
const rooms = new Map();

/**
 * Generate a 6-character room code
 */
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No I,O,0,1 to avoid confusion
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  // Make sure it's unique
  if (rooms.has(code)) return generateRoomCode();
  return code;
}

/**
 * Create a new room
 * @param {string} hostNickname
 * @param {'en'|'pt'} language
 * @returns {Room}
 */
function createRoom(hostNickname, language = 'pt') {
  const code = generateRoomCode();
  const room = {
    code,
    host: hostNickname,
    language,
    difficulty: null,
    maxPlayers: 10,
    lobbyTimer: null,
    players: new Map(),
    status: 'waiting', // waiting | countdown | playing | finished
    startArticle: '',
    targetArticle: '',
    startTime: null,
    winner: null,
    round: 0,
    createdAt: Date.now(),
  };

  rooms.set(code, room);
  return room;
}

/**
 * Add a player to a room
 */
function addPlayer(roomCode, nickname, socketId) {
  const room = rooms.get(roomCode);
  if (!room) return { error: 'Sala não encontrada' };
  if (room.players.size >= room.maxPlayers) return { error: 'Sala lotada (máximo 10 jogadores)' };
  if (room.status === 'playing') {
    // Check if reconnecting
    const existingPlayer = room.players.get(nickname);
    if (existingPlayer) {
      existingPlayer.socketId = socketId;
      existingPlayer.connected = true;
      return { room, reconnected: true, player: existingPlayer };
    }
    return { error: 'Partida já em andamento' };
  }

  // Check for duplicate nickname
  if (room.players.has(nickname)) {
    // Could be reconnection in lobby
    const existing = room.players.get(nickname);
    existing.socketId = socketId;
    existing.connected = true;
    return { room, reconnected: true, player: existing };
  }

  const player = {
    socketId,
    nickname,
    path: [],
    moves: 0,
    currentPage: '',
    finished: false,
    finishTime: null,
    connected: true,
  };

  room.players.set(nickname, player);
  return { room, player };
}

/**
 * Remove a player from a room
 */
function removePlayer(roomCode, nickname) {
  const room = rooms.get(roomCode);
  if (!room) return null;

  if (room.status === 'playing') {
    // Don't remove, just mark disconnected (they might rejoin)
    const player = room.players.get(nickname);
    if (player) {
      player.connected = false;
      player.socketId = null;
    }
  } else {
    room.players.delete(nickname);
  }

  // If room is empty, delete it
  const connectedPlayers = [...room.players.values()].filter(p => p.connected);
  if (connectedPlayers.length === 0 && room.status !== 'playing') {
    cleanupRoom(roomCode);
    return null;
  }

  // If host left, assign new host
  if (nickname === room.host) {
    const newHost = connectedPlayers[0];
    if (newHost) {
      room.host = newHost.nickname;
    }
  }

  return room;
}

/**
 * Start a game in a room
 * @param {string} roomCode
 * @param {'easy'|'medium'|'hard'|'impossible'} difficulty
 * @param {string} [customStart]
 * @param {string} [customTarget]
 */
function startGame(roomCode, difficulty, customStart, customTarget) {
  const room = rooms.get(roomCode);
  if (!room) return { error: 'Sala não encontrada' };

  let start, target;

  if (customStart && customTarget) {
    start = customStart;
    target = customTarget;
    room.difficulty = 'custom';
  } else {
    const pair = getRandomPair(difficulty, room.language);
    start = pair.start;
    target = pair.target;
    room.difficulty = difficulty;
  }

  room.startArticle = start;
  room.targetArticle = target;
  room.status = 'playing';
  room.startTime = Date.now();
  room.winner = null;
  room.round += 1;

  // Reset all players
  for (const [, player] of room.players) {
    player.path = [start];
    player.moves = 0;
    player.currentPage = start;
    player.finished = false;
    player.finishTime = null;
  }

  // Clear lobby timer
  if (room.lobbyTimer) {
    clearTimeout(room.lobbyTimer);
    room.lobbyTimer = null;
  }

  return { room, start, target };
}

/**
 * Navigate a player to a new article
 */
function navigatePlayer(roomCode, nickname, articleTitle) {
  const room = rooms.get(roomCode);
  if (!room || room.status !== 'playing') return { error: 'Jogo não está em andamento' };

  const player = room.players.get(nickname);
  if (!player) return { error: 'Jogador não encontrado' };
  if (player.finished) return { error: 'Você já terminou!' };

  player.path.push(articleTitle);
  player.moves += 1;
  player.currentPage = articleTitle;

  // Check if player reached the target
  const normalizedTarget = room.targetArticle.toLowerCase().replace(/_/g, ' ');
  const normalizedCurrent = articleTitle.toLowerCase().replace(/_/g, ' ');

  if (normalizedCurrent === normalizedTarget) {
    player.finished = true;
    player.finishTime = Date.now() - room.startTime;

    if (!room.winner) {
      room.winner = nickname;
      room.status = 'finished';
      return {
        room,
        player,
        won: true,
        time: player.finishTime,
      };
    }
  }

  return { room, player, won: false };
}

/**
 * Go back to previous article
 */
function goBack(roomCode, nickname) {
  const room = rooms.get(roomCode);
  if (!room || room.status !== 'playing') return { error: 'Jogo não está em andamento' };

  const player = room.players.get(nickname);
  if (!player) return { error: 'Jogador não encontrado' };
  if (player.finished) return { error: 'Você já terminou!' };
  if (player.path.length <= 1) return { error: 'Não pode voltar mais' };

  player.path.pop();
  player.currentPage = player.path[player.path.length - 1];
  // Don't decrement moves — going back still counts

  return { room, player };
}

/**
 * Get room state for sending to clients
 */
function getRoomState(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return null;

  return {
    code: room.code,
    host: room.host,
    language: room.language,
    difficulty: room.difficulty,
    status: room.status,
    startArticle: room.startArticle,
    targetArticle: room.targetArticle,
    startTime: room.startTime,
    winner: room.winner,
    round: room.round,
    players: [...room.players.values()].map((p) => ({
      nickname: p.nickname,
      moves: p.moves,
      currentPage: p.currentPage,
      finished: p.finished,
      finishTime: p.finishTime,
      connected: p.connected,
      pathLength: p.path.length,
    })),
  };
}

/**
 * Get player state for reconnection
 */
function getPlayerState(roomCode, nickname) {
  const room = rooms.get(roomCode);
  if (!room) return null;

  const player = room.players.get(nickname);
  if (!player) return null;

  return {
    nickname: player.nickname,
    path: player.path,
    moves: player.moves,
    currentPage: player.currentPage,
    finished: player.finished,
    finishTime: player.finishTime,
  };
}

/**
 * Find which room a socket is in
 */
function findRoomBySocket(socketId) {
  for (const [code, room] of rooms) {
    for (const [nickname, player] of room.players) {
      if (player.socketId === socketId) {
        return { code, nickname, room };
      }
    }
  }
  return null;
}

/**
 * Reset room for rematch
 */
function resetForRematch(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return null;

  room.status = 'waiting';
  room.startArticle = '';
  room.targetArticle = '';
  room.startTime = null;
  room.winner = null;
  room.difficulty = null;

  for (const [, player] of room.players) {
    player.path = [];
    player.moves = 0;
    player.currentPage = '';
    player.finished = false;
    player.finishTime = null;
  }

  return room;
}

/**
 * Clean up a room
 */
function cleanupRoom(roomCode) {
  const room = rooms.get(roomCode);
  if (room?.lobbyTimer) {
    clearTimeout(room.lobbyTimer);
  }
  rooms.delete(roomCode);
}

/**
 * Get room by code
 */
function getRoom(roomCode) {
  return rooms.get(roomCode);
}

module.exports = {
  rooms,
  generateRoomCode,
  createRoom,
  addPlayer,
  removePlayer,
  startGame,
  navigatePlayer,
  goBack,
  getRoomState,
  getPlayerState,
  findRoomBySocket,
  resetForRematch,
  cleanupRoom,
  getRoom,
};
