import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../utils/api';
import { Game } from '../../types';
import { motion } from 'framer-motion';

export default function Home() {
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.games.list().then(g => { setGames(g); setLoading(false); });
  }, []);

  const startSession = async (gameId: string, teamMode: boolean) => {
    const session = await api.sessions.create(gameId, teamMode);
    navigate(`/lobby/${session.pin}`);
  };

  const deleteGame = async (id: string) => {
    if (!confirm('Delete this game?')) return;
    await api.games.delete(id);
    setGames(prev => prev.filter(g => g.id !== id));
  };

  const handleImport = async () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      const data = JSON.parse(text);
      const game = await api.games.import(data);
      setGames(prev => [game, ...prev]);
    };
    input.click();
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue p-8">
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto"
      >
        <div className="text-center mb-12">
          <h1 className="text-6xl font-bold text-jeopardy-gold mb-4 tracking-wider">
            BUZZINGA!
          </h1>
          <p className="text-xl text-gray-300">Jeopardy-Style Game Show</p>
        </div>

        <div className="flex gap-4 justify-center mb-10">
          <button onClick={() => navigate('/editor')} className="btn-primary text-lg">
            + Create New Game
          </button>
          <button onClick={handleImport} className="btn-secondary text-lg">
            Import Game
          </button>
        </div>

        {loading ? (
          <div className="text-center text-gray-400 text-lg">Loading games...</div>
        ) : games.length === 0 ? (
          <div className="card text-center">
            <p className="text-gray-300 text-lg">No games yet. Create one to get started!</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {games.map(game => (
              <motion.div
                key={game.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                className="card flex items-center justify-between"
              >
                <div>
                  <h2 className="text-xl font-bold text-jeopardy-gold">{game.title}</h2>
                  <p className="text-gray-400 text-sm">
                    {game.categories.length} categories &middot;{' '}
                    {game.categories.reduce((sum, c) => sum + c.clues.length, 0)} clues
                    {game.finalJeopardy && ' · Final Jeopardy'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => startSession(game.id, false)}
                    className="btn-primary text-sm"
                  >
                    Play Solo
                  </button>
                  <button
                    onClick={() => startSession(game.id, true)}
                    className="btn-secondary text-sm"
                  >
                    Play Teams
                  </button>
                  <button
                    onClick={() => navigate(`/editor/${game.id}`)}
                    className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 text-sm"
                  >
                    Edit
                  </button>
                  <button
                    onClick={async () => {
                      const data = await api.games.export(game.id);
                      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${game.title}.json`;
                      a.click();
                    }}
                    className="px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-600 text-sm"
                  >
                    Export
                  </button>
                  <button
                    onClick={() => deleteGame(game.id)}
                    className="px-4 py-2 bg-red-800/50 text-red-300 rounded-lg hover:bg-red-700/50 text-sm"
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
