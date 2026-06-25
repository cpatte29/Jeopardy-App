import { Routes, Route } from 'react-router-dom';
import Home from './components/host/Home';
import GameEditor from './components/host/GameEditor';
import HostLobby from './components/host/HostLobby';
import HostGame from './components/host/HostGame';
import PlayerJoin from './components/player/PlayerJoin';
import PlayerGame from './components/player/PlayerGame';

export default function App() {
  return (
    <div className="min-h-screen">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/editor" element={<GameEditor />} />
        <Route path="/editor/:id" element={<GameEditor />} />
        <Route path="/lobby/:pin" element={<HostLobby />} />
        <Route path="/host/:pin" element={<HostGame />} />
        <Route path="/join/:pin" element={<PlayerJoin />} />
        <Route path="/play/:pin" element={<PlayerGame />} />
      </Routes>
    </div>
  );
}
