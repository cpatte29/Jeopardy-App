import { Router } from 'express';
import { db, uuid } from '../db';

const router = Router();

router.get('/', (_req, res) => {
  const templates = db.prepare('SELECT * FROM game_templates ORDER BY updatedAt DESC').all();
  res.json(templates);
});

router.post('/', (req, res) => {
  const { name, data } = req.body;
  const id = uuid();
  db.prepare('INSERT INTO game_templates (id, name, data) VALUES (?, ?, ?)').run(id, name, JSON.stringify(data));
  const template = db.prepare('SELECT * FROM game_templates WHERE id = ?').get(id);
  res.json(template);
});

router.delete('/:id', (req, res) => {
  db.prepare('DELETE FROM game_templates WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

export { router as templateRoutes };
