import { Server, Socket } from 'socket.io';
import { db } from '../db';

interface BuzzEntry {
  playerId: string;
  playerName: string;
  teamId?: string;
  teamName?: string;
  timestamp: number;
}

interface GameState {
  sessionId: string;
  status: 'lobby' | 'playing' | 'clue' | 'buzzing' | 'answered' | 'daily-double' | 'final-jeopardy' | 'game-over';
  buzzersOpen: boolean;
  buzzQueue: BuzzEntry[];
  currentClue: any | null;
  revealedClues: Set<string>;
  currentBuzzerIndex: number;
  allowBuzzQueue: boolean;
  timerDuration: number;
  timerRunning: boolean;
  timerEnd: number | null;
  dailyDoubleWager: number | null;
  finalJeopardyWagers: Map<string, number>;
  finalJeopardyAnswers: Map<string, string>;
  teamBuzzedThisQuestion: Set<string>;
  teamBuzzMode: boolean;
}

const gameStates = new Map<string, GameState>();

function getOrCreateState(sessionId: string): GameState {
  if (!gameStates.has(sessionId)) {
    gameStates.set(sessionId, {
      sessionId,
      status: 'lobby',
      buzzersOpen: false,
      buzzQueue: [],
      currentClue: null,
      revealedClues: new Set(),
      currentBuzzerIndex: 0,
      allowBuzzQueue: true,
      timerDuration: 30,
      timerRunning: false,
      timerEnd: null,
      dailyDoubleWager: null,
      finalJeopardyWagers: new Map(),
      finalJeopardyAnswers: new Map(),
      teamBuzzedThisQuestion: new Set(),
      teamBuzzMode: false,
    });
  }
  return gameStates.get(sessionId)!;
}

function serializeState(state: GameState) {
  return {
    ...state,
    revealedClues: Array.from(state.revealedClues),
    finalJeopardyWagers: Object.fromEntries(state.finalJeopardyWagers),
    finalJeopardyAnswers: Object.fromEntries(state.finalJeopardyAnswers),
    teamBuzzedThisQuestion: Array.from(state.teamBuzzedThisQuestion),
  };
}

function getPlayersWithTeams(sessionId: string) {
  const players = db.prepare('SELECT * FROM players WHERE sessionId = ?').all(sessionId) as any[];
  for (const p of players) {
    p.team = p.teamId ? db.prepare('SELECT * FROM teams WHERE id = ?').get(p.teamId) || null : null;
  }
  return players;
}

function getTeams(sessionId: string) {
  return db.prepare('SELECT * FROM teams WHERE sessionId = ?').all(sessionId);
}

export function setupSocketHandlers(io: Server) {
  io.on('connection', (socket: Socket) => {

    socket.on('session:join', (sessionId: string) => {
      socket.join(`session:${sessionId}`);
      const state = getOrCreateState(sessionId);
      socket.emit('game:state', serializeState(state));
    });

    socket.on('game:start', ({ sessionId }) => {
      const state = getOrCreateState(sessionId);
      state.status = 'playing';
      db.prepare("UPDATE game_sessions SET status = 'playing' WHERE id = ?").run(sessionId);
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
      io.to(`session:${sessionId}`).emit('game:started');
    });

    socket.on('clue:select', ({ sessionId, clue }) => {
      const state = getOrCreateState(sessionId);
      state.currentClue = clue;
      state.buzzQueue = [];
      state.currentBuzzerIndex = 0;
      state.buzzersOpen = false;
      state.teamBuzzedThisQuestion = new Set();
      state.dailyDoubleWager = null;
      state.revealedClues.add(clue.id);

      if (clue.isDailyDouble) {
        state.status = 'daily-double';
        io.to(`session:${sessionId}`).emit('game:daily-double', { clue });
      } else {
        state.status = 'clue';
        io.to(`session:${sessionId}`).emit('clue:show', { clue });
      }
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('daily-double:wager', ({ sessionId, playerId, wager }) => {
      const state = getOrCreateState(sessionId);
      state.dailyDoubleWager = wager;
      state.status = 'clue';
      io.to(`session:${sessionId}`).emit('clue:show', { clue: state.currentClue, wager });
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('buzzer:open', ({ sessionId }) => {
      const state = getOrCreateState(sessionId);
      state.buzzersOpen = true;
      state.status = 'buzzing';
      state.timerRunning = true;
      state.timerEnd = Date.now() + state.timerDuration * 1000;
      io.to(`session:${sessionId}`).emit('buzzer:opened', {
        timerDuration: state.timerDuration,
        timerEnd: state.timerEnd,
      });
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('buzzer:lock', ({ sessionId }) => {
      const state = getOrCreateState(sessionId);
      state.buzzersOpen = false;
      state.timerRunning = false;
      io.to(`session:${sessionId}`).emit('buzzer:locked');
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('buzzer:buzz', ({ sessionId, playerId, playerName, teamId, teamName }) => {
      const state = getOrCreateState(sessionId);
      if (!state.buzzersOpen) return;

      if (state.teamBuzzMode && teamId && state.teamBuzzedThisQuestion.has(teamId)) {
        socket.emit('buzzer:rejected', { reason: 'Your team already buzzed this question' });
        return;
      }

      const alreadyBuzzed = state.buzzQueue.some(b => b.playerId === playerId);
      if (alreadyBuzzed) return;

      const entry: BuzzEntry = { playerId, playerName, teamId, teamName, timestamp: Date.now() };
      state.buzzQueue.push(entry);
      if (teamId) state.teamBuzzedThisQuestion.add(teamId);

      if (state.buzzQueue.length === 1) {
        state.buzzersOpen = !state.allowBuzzQueue ? false : state.buzzersOpen;
        state.timerRunning = false;
        io.to(`session:${sessionId}`).emit('buzzer:first', entry);
      }

      io.to(`session:${sessionId}`).emit('buzzer:queue', state.buzzQueue);
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('answer:correct', ({ sessionId, playerId, value }) => {
      const state = getOrCreateState(sessionId);
      const points = state.dailyDoubleWager ?? value;
      db.prepare('UPDATE players SET score = score + ? WHERE id = ?').run(points, playerId);
      const player = db.prepare('SELECT * FROM players WHERE id = ?').get(playerId) as any;
      if (player?.teamId) {
        db.prepare('UPDATE teams SET score = score + ? WHERE id = ?').run(points, player.teamId);
      }
      state.buzzersOpen = false;
      state.status = 'playing';
      state.currentClue = null;
      state.timerRunning = false;
      io.to(`session:${sessionId}`).emit('answer:result', { correct: true, playerId, points });
      io.to(`session:${sessionId}`).emit('scores:update', { players: getPlayersWithTeams(sessionId), teams: getTeams(sessionId) });
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('answer:incorrect', ({ sessionId, playerId, value }) => {
      const state = getOrCreateState(sessionId);
      const points = state.dailyDoubleWager ?? value;
      db.prepare('UPDATE players SET score = score - ? WHERE id = ?').run(points, playerId);
      const player = db.prepare('SELECT * FROM players WHERE id = ?').get(playerId) as any;
      if (player?.teamId) {
        db.prepare('UPDATE teams SET score = score - ? WHERE id = ?').run(points, player.teamId);
      }
      state.currentBuzzerIndex++;
      if (state.allowBuzzQueue && state.currentBuzzerIndex < state.buzzQueue.length) {
        io.to(`session:${sessionId}`).emit('buzzer:next', state.buzzQueue[state.currentBuzzerIndex]);
      } else if (state.allowBuzzQueue) {
        state.buzzersOpen = true;
        state.timerRunning = true;
        state.timerEnd = Date.now() + state.timerDuration * 1000;
        io.to(`session:${sessionId}`).emit('buzzer:reopened', { timerDuration: state.timerDuration, timerEnd: state.timerEnd });
      }
      io.to(`session:${sessionId}`).emit('answer:result', { correct: false, playerId, points });
      io.to(`session:${sessionId}`).emit('scores:update', { players: getPlayersWithTeams(sessionId), teams: getTeams(sessionId) });
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('clue:skip', ({ sessionId }) => {
      const state = getOrCreateState(sessionId);
      state.buzzersOpen = false;
      state.status = 'playing';
      state.currentClue = null;
      state.timerRunning = false;
      io.to(`session:${sessionId}`).emit('clue:skipped');
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('timer:set', ({ sessionId, duration }) => {
      const state = getOrCreateState(sessionId);
      state.timerDuration = duration;
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('settings:update', ({ sessionId, allowBuzzQueue, teamBuzzMode, timerDuration }) => {
      const state = getOrCreateState(sessionId);
      if (allowBuzzQueue !== undefined) state.allowBuzzQueue = allowBuzzQueue;
      if (teamBuzzMode !== undefined) state.teamBuzzMode = teamBuzzMode;
      if (timerDuration !== undefined) state.timerDuration = timerDuration;
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('final-jeopardy:start', ({ sessionId }) => {
      const state = getOrCreateState(sessionId);
      state.status = 'final-jeopardy';
      state.finalJeopardyWagers = new Map();
      state.finalJeopardyAnswers = new Map();
      io.to(`session:${sessionId}`).emit('final-jeopardy:started');
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('final-jeopardy:wager', ({ sessionId, playerId, wager }) => {
      const state = getOrCreateState(sessionId);
      state.finalJeopardyWagers.set(playerId, wager);
      io.to(`session:${sessionId}`).emit('final-jeopardy:wager-received', { playerId });
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('final-jeopardy:answer', ({ sessionId, playerId, answer }) => {
      const state = getOrCreateState(sessionId);
      state.finalJeopardyAnswers.set(playerId, answer);
      io.to(`session:${sessionId}`).emit('final-jeopardy:answer-received', { playerId });
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('final-jeopardy:judge', ({ sessionId, playerId, correct }) => {
      const state = getOrCreateState(sessionId);
      const wager = state.finalJeopardyWagers.get(playerId) || 0;
      const delta = correct ? wager : -wager;
      db.prepare('UPDATE players SET score = score + ? WHERE id = ?').run(delta, playerId);
      const player = db.prepare('SELECT * FROM players WHERE id = ?').get(playerId) as any;
      if (player?.teamId) {
        db.prepare('UPDATE teams SET score = score + ? WHERE id = ?').run(delta, player.teamId);
      }
      io.to(`session:${sessionId}`).emit('scores:update', { players: getPlayersWithTeams(sessionId), teams: getTeams(sessionId) });
      io.to(`session:${sessionId}`).emit('final-jeopardy:judged', { playerId, correct, wager, delta });
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('game:end', ({ sessionId }) => {
      const state = getOrCreateState(sessionId);
      state.status = 'game-over';
      db.prepare("UPDATE game_sessions SET status = 'completed' WHERE id = ?").run(sessionId);
      const players = getPlayersWithTeams(sessionId).sort((a: any, b: any) => b.score - a.score);
      const teams = (getTeams(sessionId) as any[]).sort((a: any, b: any) => b.score - a.score);
      io.to(`session:${sessionId}`).emit('game:over', { players, teams });
      io.to(`session:${sessionId}`).emit('game:state', serializeState(state));
    });

    socket.on('score:adjust', ({ sessionId, playerId, amount }) => {
      db.prepare('UPDATE players SET score = score + ? WHERE id = ?').run(amount, playerId);
      const player = db.prepare('SELECT * FROM players WHERE id = ?').get(playerId) as any;
      if (player?.teamId) {
        db.prepare('UPDATE teams SET score = score + ? WHERE id = ?').run(amount, player.teamId);
      }
      io.to(`session:${sessionId}`).emit('scores:update', { players: getPlayersWithTeams(sessionId), teams: getTeams(sessionId) });
    });

    socket.on('disconnect', () => {});
  });
}
