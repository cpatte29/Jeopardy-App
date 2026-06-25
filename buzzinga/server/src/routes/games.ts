import { Router } from 'express';
import { db, uuid } from '../db';

const router = Router();

function getFullGame(gameId: string) {
  const game = db.prepare('SELECT * FROM games WHERE id = ?').get(gameId) as any;
  if (!game) return null;
  const categories = db.prepare('SELECT * FROM categories WHERE gameId = ? ORDER BY orderNum').all(gameId) as any[];
  for (const cat of categories) {
    cat.clues = db.prepare('SELECT * FROM clues WHERE categoryId = ? ORDER BY orderNum').all(cat.id) as any[];
    for (const clue of cat.clues) {
      clue.isDailyDouble = !!clue.isDailyDouble;
    }
  }
  game.categories = categories;
  game.finalJeopardy = db.prepare('SELECT * FROM final_jeopardy WHERE gameId = ?').get(gameId) || null;
  return game;
}

function createGameData(title: string, description: string, categories: any[], finalJeopardy: any) {
  const gameId = uuid();
  db.prepare('INSERT INTO games (id, title, description) VALUES (?, ?, ?)').run(gameId, title, description || null);

  for (let ci = 0; ci < categories.length; ci++) {
    const cat = categories[ci];
    const catId = uuid();
    db.prepare('INSERT INTO categories (id, name, orderNum, gameId) VALUES (?, ?, ?, ?)').run(catId, cat.name, ci, gameId);
    for (let qi = 0; qi < cat.clues.length; qi++) {
      const clue = cat.clues[qi];
      db.prepare(
        'INSERT INTO clues (id, question, answer, value, orderNum, isDailyDouble, mediaType, mediaUrl, categoryId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).run(uuid(), clue.question, clue.answer, clue.value, qi, clue.isDailyDouble ? 1 : 0, clue.mediaType || null, clue.mediaUrl || null, catId);
    }
  }

  if (finalJeopardy) {
    db.prepare(
      'INSERT INTO final_jeopardy (id, category, question, answer, mediaType, mediaUrl, gameId) VALUES (?, ?, ?, ?, ?, ?, ?)'
    ).run(uuid(), finalJeopardy.category, finalJeopardy.question, finalJeopardy.answer, finalJeopardy.mediaType || null, finalJeopardy.mediaUrl || null, gameId);
  }

  return getFullGame(gameId);
}

router.get('/', (_req, res) => {
  const games = db.prepare('SELECT * FROM games ORDER BY updatedAt DESC').all() as any[];
  for (const game of games) {
    game.categories = db.prepare('SELECT * FROM categories WHERE gameId = ? ORDER BY orderNum').all(game.id) as any[];
    for (const cat of game.categories) {
      cat.clues = db.prepare('SELECT * FROM clues WHERE categoryId = ? ORDER BY orderNum').all(cat.id) as any[];
      for (const clue of cat.clues) clue.isDailyDouble = !!clue.isDailyDouble;
    }
    game.finalJeopardy = db.prepare('SELECT * FROM final_jeopardy WHERE gameId = ?').get(game.id) || null;
  }
  res.json(games);
});

router.get('/:id', (req, res) => {
  const game = getFullGame(req.params.id);
  if (!game) return res.status(404).json({ error: 'Game not found' });
  res.json(game);
});

router.post('/', (req, res) => {
  const { title, description, categories, finalJeopardy } = req.body;
  const game = db.transaction(() => createGameData(title, description, categories, finalJeopardy))();
  res.json(game);
});

router.put('/:id', (req, res) => {
  const { title, description, categories, finalJeopardy } = req.body;
  const game = db.transaction(() => {
    const cats = db.prepare('SELECT id FROM categories WHERE gameId = ?').all(req.params.id) as any[];
    for (const cat of cats) {
      db.prepare('DELETE FROM clues WHERE categoryId = ?').run(cat.id);
    }
    db.prepare('DELETE FROM categories WHERE gameId = ?').run(req.params.id);
    db.prepare('DELETE FROM final_jeopardy WHERE gameId = ?').run(req.params.id);
    db.prepare("UPDATE games SET title = ?, description = ?, updatedAt = datetime('now') WHERE id = ?").run(title, description || null, req.params.id);

    for (let ci = 0; ci < categories.length; ci++) {
      const cat = categories[ci];
      const catId = uuid();
      db.prepare('INSERT INTO categories (id, name, orderNum, gameId) VALUES (?, ?, ?, ?)').run(catId, cat.name, ci, req.params.id);
      for (let qi = 0; qi < cat.clues.length; qi++) {
        const clue = cat.clues[qi];
        db.prepare(
          'INSERT INTO clues (id, question, answer, value, orderNum, isDailyDouble, mediaType, mediaUrl, categoryId) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(uuid(), clue.question, clue.answer, clue.value, qi, clue.isDailyDouble ? 1 : 0, clue.mediaType || null, clue.mediaUrl || null, catId);
      }
    }

    if (finalJeopardy) {
      db.prepare(
        'INSERT INTO final_jeopardy (id, category, question, answer, mediaType, mediaUrl, gameId) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(uuid(), finalJeopardy.category, finalJeopardy.question, finalJeopardy.answer, finalJeopardy.mediaType || null, finalJeopardy.mediaUrl || null, req.params.id);
    }

    return getFullGame(req.params.id);
  })();
  res.json(game);
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM games WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

router.get('/:id/export', (req, res) => {
  const game = getFullGame(req.params.id);
  if (!game) return res.status(404).json({ error: 'Game not found' });
  res.setHeader('Content-Disposition', `attachment; filename="${game.title}.json"`);
  res.json(game);
});

router.post('/import', (req, res) => {
  const data = req.body;
  const game = db.transaction(() => createGameData(data.title, data.description, data.categories, data.finalJeopardy))();
  res.json(game);
});

export { router as gameRoutes };
