import { Player, Team } from '../../types';
import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { sounds } from '../../utils/sounds';

interface Props {
  players: Player[];
  teams: Team[];
  teamMode: boolean;
}

export default function GameOver({ players, teams, teamMode }: Props) {
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const sortedTeams = [...teams].sort((a, b) => b.score - a.score);
  const winner = teamMode && sortedTeams.length > 0 ? sortedTeams[0] : sortedPlayers[0];

  useEffect(() => {
    sounds.victory();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue flex items-center justify-center p-8">
      <div className="max-w-2xl w-full text-center">
        <motion.div
          initial={{ scale: 0, rotate: -10 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 200, damping: 15 }}
        >
          <h1 className="text-6xl font-bold text-jeopardy-gold mb-2 animate-glow">
            GAME OVER!
          </h1>
        </motion.div>

        {winner && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-8"
          >
            <div className="text-2xl text-gray-300 mb-2">Winner</div>
            <div className="text-5xl font-bold text-jeopardy-gold mb-4">
              {winner.name}
            </div>
            <div className="text-3xl text-white">
              ${winner.score.toLocaleString()}
            </div>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-12"
        >
          <h2 className="text-xl text-gray-400 mb-4">Final Standings</h2>
          <div className="space-y-2">
            {(teamMode ? sortedTeams : sortedPlayers).map((entry, i) => (
              <motion.div
                key={entry.id}
                initial={{ opacity: 0, x: -30 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 1 + i * 0.1 }}
                className={`flex items-center justify-between rounded-lg px-6 py-3 ${
                  i === 0
                    ? 'bg-jeopardy-gold/20 border-2 border-jeopardy-gold'
                    : i === 1
                    ? 'bg-gray-400/10 border border-gray-400/30'
                    : i === 2
                    ? 'bg-orange-700/10 border border-orange-700/30'
                    : 'bg-jeopardy-darkBlue/40'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">
                    {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`}
                  </span>
                  <span className="text-xl font-bold">{entry.name}</span>
                </div>
                <span className={`text-xl font-bold ${entry.score >= 0 ? 'text-jeopardy-gold' : 'text-red-400'}`}>
                  ${entry.score.toLocaleString()}
                </span>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 2 }}>
          <button
            onClick={() => window.location.href = '/'}
            className="btn-primary text-lg mt-10"
          >
            Back to Home
          </button>
        </motion.div>
      </div>
    </div>
  );
}
