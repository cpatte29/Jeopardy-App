import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuid } from 'uuid';

const storage = multer.diskStorage({
  destination: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    let folder = 'images';
    if (['.mp4', '.webm', '.mov'].includes(ext)) folder = 'videos';
    else if (['.mp3', '.wav', '.ogg', '.m4a'].includes(ext)) folder = 'audio';
    cb(null, path.join(__dirname, '..', '..', 'uploads', folder));
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuid()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.mp4', '.webm', '.mov', '.mp3', '.wav', '.ogg', '.m4a'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error(`File type ${ext} not supported`));
  },
});

const router = Router();

router.post('/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const ext = path.extname(req.file.originalname).toLowerCase();
  let mediaType = 'image';
  if (['.mp4', '.webm', '.mov'].includes(ext)) mediaType = 'video';
  else if (['.mp3', '.wav', '.ogg', '.m4a'].includes(ext)) mediaType = 'audio';

  let folder = 'images';
  if (mediaType === 'video') folder = 'videos';
  else if (mediaType === 'audio') folder = 'audio';

  res.json({
    mediaType,
    mediaUrl: `/uploads/${folder}/${req.file.filename}`,
    originalName: req.file.originalname,
  });
});

export { router as mediaRoutes };
