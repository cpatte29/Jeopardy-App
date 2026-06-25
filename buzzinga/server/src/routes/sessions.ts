import { Router } from 'express';
import { Server } from 'socket.io';
import QRCode from 'qrcode';
import { db, uuid } from '../db';
import { generatePIN, getLocalIP } from '../utils/network';

function getFullGame(gameId: string) {
  const game = db.prepare('SELECT * FROM games WHERE id = ?').get(gameId) as any;
  if (!game) return null;
  const categories = db.prepare('SELECT * FROM categories WHERE gameId = ? ORDER BY orderNum').all(gameId) as any[];
  for (const cat of categories) {
    cat.clues = db.prepare('SELECT * FROM clues WHERE categoryId = ? ORDER BY orderNum').all(cat.id) as any[];
    for (const clue of cat.clues) clue.isDailyDouble = !!clue.isDailyDouble;
  }
  game.categories = categories;
  game.finalJeopardy = db.prepare('SELECT * FROM final_jeopardy WHERE gameId = ?').get(gameId) || null;
  return game;
}

export function sessionRoutes(io: Server) {
  const router = Router();

  router.post('/', async (req, res) => {
    const { gameId, teamMode } = req.body;
    const id = uuid();
    const pin = generatePIN();
    db.prepare('INSERT INTO game_sessions (id, pin, gameId, teamMode) VALUES (?, ?, ?, ?)').run(id, pin, gameId, teamMode ? 1 : 0);

    const session = db.prepare('SELECT * FROM game_sessions WHERE id = ?').get(id) as any;
    session.teamMode = !!session.teamMode;
    session.game = getFullGame(gameId);
    session.players = [];
    session.teams = [];

    const localIP = getLocalIP();
    const joinUrl = `http://${localIP}:5173/join/${pin}`;
    const qrCode = await QRCode.toDataURL(joinUrl);
    res.json({ ...session, joinUrl, qrCode });
  });

  router.get('/:pin', async (req, res) => {
    const session = db.prepare('SELECT * FROM game_sessions WHERE pin = ?').get(req.params.pin) as any;
    if (!session) return res.status(404).json({ error: 'Session not found' });
    session.teamMode = !!session.teamMode;
    session.game = getFullGame(session.gameId);
    session.players = (db.prepare('SELECT * FROM players WHERE sessionId = ?').all(session.id) as any[]).map(p => {
      if (p.teamId) {
        p.team = db.prepare('SELECT * FROM teams WHERE id = ?').get(p.teamId);
      } else {
        p.team = null;
      }
      return p;
    });
    session.teams = db.prepare('SELECT * FROM teams WHERE sessionId = ?').all(session.id);

    const localIP = getLocalIP();
    const joinUrl = `http://${localIP}:5173/join/${session.pin}`;
    const qrCode = await QRCode.toDataURL(joinUrl);
    res.json({ ...session, joinUrl, qrCode });
  });

  router.post('/:pin/join', (req, res) => {
    const { name, teamId } = req.body;
    const session = db.prepare('SELECT * FROM game_sessions WHERE pin = ?').get(req.params.pin) as any;
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const id = uuid();
    db.prepare('INSERT INTO players (id, name, sessionId, teamId) VALUES (?, ?, ?, ?)').run(id, name, session.id, teamId || null);
    const player = db.prepare('SELECT * FROM players WHERE id = ?').get(id) as any;
    if (player.teamId) {
      player.team = db.prepare('SELECT * FROM teams WHERE id = ?').get(player.teamId);
    } else {
      player.team = null;
    }

    io.to(`session:${session.id}`).emit('player:joined', player);
    res.json(player);
  });

  router.post('/:pin/teams', (req, res) => {
    const { name, color } = req.body;
    const session = db.prepare('SELECT * FROM game_sessions WHERE pin = ?').get(req.params.pin) as any;
    if (!session) return res.status(404).json({ error: 'Session not found' });

    const id = uuid();
    db.prepare('INSERT INTO teams (id, name, color, sessionId) VALUES (?, ?, ?, ?)').run(id, name, color, session.id);
    const team = db.prepare('SELECT * FROM teams WHERE id = ?').get(id) as any;
    io.to(`session:${session.id}`).emit('team:created', team);
    res.json(team);
  });

  router.get('/:pin/teams', (req, res) => {
    const session = db.prepare('SELECT * FROM game_sessions WHERE pin = ?').get(req.params.pin) as any;
    if (!session) return res.status(404).json({ error: 'Session not found' });
    const teams = db.prepare('SELECT * FROM teams WHERE sessionId = ?').all(session.id) as any[];
    for (const team of teams) {
      team.players = db.prepare('SELECT * FROM players WHERE teamId = ?').all(team.id);
    }
    res.json(teams);
  });

  return router;
}
