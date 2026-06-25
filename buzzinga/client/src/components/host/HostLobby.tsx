import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../utils/api';
import { useSocket } from '../../hooks/useSocket';
import { GameSession, Team } from '../../types';
import { motion, AnimatePresence } from 'framer-motion';

const TEAM_COLORS = ['#e74c3c', '#3498db', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c', '#e67e22', '#e91e63'];

export default function HostLobby() {
  const { pin } = useParams<{ pin: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<GameSession | null>(null);
  const [teamName, setTeamName] = useState('');

  const { connected, players, teams, emit, on, setPlayers, setTeams } = useSocket(session?.id);

  useEffect(() => {
    if (pin) {
      api.sessions.get(pin).then(s => {
        setSession(s);
        setPlayers(s.players);
        setTeams(s.teams);
      });
    }
  }, [pin]);

  const addTeam = async () => {
    if (!pin || !teamName.trim()) return;
    const color = TEAM_COLORS[teams.length % TEAM_COLORS.length];
    await api.sessions.createTeam(pin, teamName.trim(), color);
    setTeamName('');
  };

  const startGame = () => {
    if (!session) return;
    emit('game:start', { sessionId: session.id });
    navigate(`/host/${pin}`);
  };

  if (!session) return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading...</div>;

  return (
    <div className="min-h-screen bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue p-8">
      <div className="max-w-4xl mx-auto">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
          <h1 className="text-4xl font-bold text-jeopardy-gold mb-2">Game Lobby</h1>
          <h2 className="text-xl text-gray-300">{session.game.title}</h2>
        </motion.div>

        <div className="grid grid-cols-2 gap-8">
          <div className="card text-center">
            <h3 className="text-lg text-gray-400 mb-4">Scan to Join</h3>
            {session.qrCode && (
              <img src={session.qrCode} alt="QR Code" className="mx-auto w-64 h-64 rounded-lg bg-white p-2" />
            )}
            <div className="mt-4">
              <div className="text-sm text-gray-400">Game PIN</div>
              <div className="text-5xl font-bold text-jeopardy-gold tracking-[0.3em] mt-1">
                {session.pin}
              </div>
            </div>
            <div className="mt-4 text-sm text-gray-400 break-all">
              {session.joinUrl}
            </div>
          </div>

          <div>
            <div className="card mb-4">
              <h3 className="text-lg font-bold text-jeopardy-gold mb-3">
                Players ({players.length})
              </h3>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                <AnimatePresence>
                  {players.map(player => (
                    <motion.div
                      key={player.id}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-3 bg-jeopardy-darkBlue/40 rounded-lg px-4 py-2"
                    >
                      <div className="w-3 h-3 rounded-full bg-green-500" />
                      <span className="font-medium">{player.name}</span>
                      {player.team && (
                        <span
                          className="text-xs px-2 py-0.5 rounded-full"
                          style={{ backgroundColor: player.team.color + '40', color: player.team.color }}
                        >
                          {player.team.name}
                        </span>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
                {players.length === 0 && (
                  <div className="text-gray-500 text-center py-4">Waiting for players...</div>
                )}
              </div>
            </div>

            {session.teamMode && (
              <div className="card mb-4">
                <h3 className="text-lg font-bold text-jeopardy-gold mb-3">Teams</h3>
                <div className="flex gap-2 mb-3">
                  <input
                    className="input-field flex-1"
                    value={teamName}
                    onChange={e => setTeamName(e.target.value)}
                    placeholder="Team name"
                    onKeyDown={e => e.key === 'Enter' && addTeam()}
                  />
                  <button onClick={addTeam} className="btn-primary text-sm">Add</button>
                </div>
                <div className="space-y-2">
                  {teams.map(team => (
                    <div
                      key={team.id}
                      className="flex items-center gap-3 rounded-lg px-4 py-2"
                      style={{ backgroundColor: team.color + '20', borderLeft: `4px solid ${team.color}` }}
                    >
                      <span className="font-medium" style={{ color: team.color }}>{team.name}</span>
                      <span className="text-sm text-gray-400">
                        ({players.filter(p => p.teamId === team.id).length} players)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button
              onClick={startGame}
              disabled={players.length === 0}
              className="btn-primary w-full text-xl py-4"
            >
              Start Game
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
