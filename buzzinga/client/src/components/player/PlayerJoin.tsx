import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../../utils/api';
import { GameSession, Team } from '../../types';
import { motion } from 'framer-motion';

export default function PlayerJoin() {
  const { pin } = useParams<{ pin: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<GameSession | null>(null);
  const [name, setName] = useState('');
  const [selectedTeam, setSelectedTeam] = useState<string>('');
  const [teams, setTeams] = useState<Team[]>([]);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (pin) {
      api.sessions.get(pin).then(s => {
        setSession(s);
        setTeams(s.teams);
      }).catch(() => setError('Game not found. Check your PIN.'));
    }
  }, [pin]);

  const handleJoin = async () => {
    if (!pin || !name.trim()) return;
    setJoining(true);
    try {
      const player = await api.sessions.join(pin, name.trim(), selectedTeam || undefined);
      localStorage.setItem('playerId', player.id);
      localStorage.setItem('playerName', player.name);
      localStorage.setItem('sessionPin', pin);
      navigate(`/play/${pin}`);
    } catch (err: any) {
      setError('Failed to join. Try again.');
      setJoining(false);
    }
  };

  if (error && !session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue p-4">
        <div className="card text-center max-w-sm">
          <div className="text-4xl mb-4">😕</div>
          <p className="text-red-400 text-lg">{error}</p>
          <div className="mt-4">
            <input
              className="input-field text-center text-2xl tracking-[0.3em]"
              placeholder="Enter PIN"
              maxLength={6}
              onChange={e => {
                const newPin = e.target.value;
                if (newPin.length === 6) {
                  navigate(`/join/${newPin}`);
                }
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  if (!session) {
    return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading...</div>;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card max-w-sm w-full text-center"
      >
        <h1 className="text-3xl font-bold text-jeopardy-gold mb-2">BUZZINGA!</h1>
        <h2 className="text-lg text-gray-300 mb-6">{session.game.title}</h2>

        <div className="mb-4">
          <input
            className="input-field text-center text-xl"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Your Name"
            maxLength={20}
            onKeyDown={e => e.key === 'Enter' && handleJoin()}
            autoFocus
          />
        </div>

        {session.teamMode && teams.length > 0 && (
          <div className="mb-4">
            <label className="block text-sm text-gray-400 mb-2">Choose Team</label>
            <div className="grid grid-cols-2 gap-2">
              {teams.map(team => (
                <button
                  key={team.id}
                  onClick={() => setSelectedTeam(team.id)}
                  className={`px-4 py-3 rounded-lg font-bold transition-all border-2 ${
                    selectedTeam === team.id
                      ? 'scale-105 shadow-lg'
                      : 'opacity-60 hover:opacity-80'
                  }`}
                  style={{
                    backgroundColor: team.color + '30',
                    borderColor: selectedTeam === team.id ? team.color : 'transparent',
                    color: team.color,
                  }}
                >
                  {team.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {error && <p className="text-red-400 text-sm mb-3">{error}</p>}

        <button
          onClick={handleJoin}
          disabled={!name.trim() || joining || (session.teamMode && teams.length > 0 && !selectedTeam)}
          className="btn-primary w-full text-xl py-4"
        >
          {joining ? 'Joining...' : 'Join Game'}
        </button>
      </motion.div>
    </div>
  );
}
