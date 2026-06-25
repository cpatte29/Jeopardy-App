import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { getLocalIP } from './utils/network';
import { gameRoutes } from './routes/games';
import { sessionRoutes } from './routes/sessions';
import { mediaRoutes } from './routes/media';
import { templateRoutes } from './routes/templates';
import { setupSocketHandlers } from './socket/handlers';

const app = express();
const server = createServer(app);
const PORT = process.env.PORT || 3001;
const localIP = getLocalIP();

const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
  pingTimeout: 60000,
  pingInterval: 25000,
});

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/api/games', gameRoutes);
app.use('/api/sessions', sessionRoutes(io));
app.use('/api/media', mediaRoutes);
app.use('/api/templates', templateRoutes);

app.get('/api/network-info', (_req, res) => {
  res.json({ ip: localIP, port: PORT });
});

setupSocketHandlers(io);

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n🎮 Buzzinga Server Running!');
  console.log('━'.repeat(50));
  console.log(`  Local:    http://localhost:${PORT}`);
  console.log(`  Network:  http://${localIP}:${PORT}`);
  console.log(`  Players join at: http://${localIP}:5173`);
  console.log('━'.repeat(50));
  console.log('');
});
