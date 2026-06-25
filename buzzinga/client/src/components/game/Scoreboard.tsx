import { Player, Team } from '../../types';
import { motion } from 'framer-motion';

interface Props {
  players: Player[];
  teams: Team[];
  teamMode: boolean;
  onAdjustScore?: (playerId: string, amount: number) => void;
}

export default function Scoreboard({ players, teams, teamMode, onAdjustScore }: Props) {
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
  const sortedTeams = [...teams].sort((a, b) => b.score - a.score);

  return (
    <div className="card">
      <h2 className="text-2xl font-bold text-jeopardy-gold text-center mb-6">Scoreboard</h2>

      {teamMode && sortedTeams.length > 0 && (
        <div className="mb-6">
          <h3 className="text-lg text-gray-400 mb-3">Teams</h3>
          <div className="space-y-2">
            {sortedTeams.map((team, i) => (
              <motion.div
                key={team.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center justify-between rounded-lg px-4 py-3"
                style={{ backgroundColor: team.color + '20', borderLeft: `4px solid ${team.color}` }}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl font-bold text-gray-500">#{i + 1}</span>
                  <span className="font-bold text-lg" style={{ color: team.color }}>{team.name}</span>
                </div>
                <span className="text-2xl font-bold text-jeopardy-gold">
                  ${team.score.toLocaleString()}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="text-lg text-gray-400 mb-3">Players</h3>
        <div className="space-y-2">
          {sortedPlayers.map((player, i) => (
            <motion.div
              key={player.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between bg-jeopardy-darkBlue/40 rounded-lg px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="text-lg font-bold text-gray-500">#{i + 1}</span>
                <span className="font-medium">{player.name}</span>
                {player.team && (
                  <span
                    className="text-xs px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: player.team.color + '40', color: player.team.color }}
                  >
                    {player.team.name}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {onAdjustScore && (
                  <>
                    <button
                      onClick={() => onAdjustScore(player.id, -100)}
                      className="w-7 h-7 rounded bg-red-800/50 text-red-300 hover:bg-red-700/50 text-sm"
                    >
                      -
                    </button>
                    <button
                      onClick={() => onAdjustScore(player.id, 100)}
                      className="w-7 h-7 rounded bg-green-800/50 text-green-300 hover:bg-green-700/50 text-sm"
                    >
                      +
                    </button>
                  </>
                )}
                <span className={`text-xl font-bold min-w-[80px] text-right ${
                  player.score >= 0 ? 'text-jeopardy-gold' : 'text-red-400'
                }`}>
                  ${player.score.toLocaleString()}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
