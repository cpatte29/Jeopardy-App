import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../utils/api';
import { useSocket } from '../../hooks/useSocket';
import { GameSession, Clue, BuzzEntry } from '../../types';
import { sounds } from '../../utils/sounds';
import { motion, AnimatePresence } from 'framer-motion';
import JeopardyBoard from '../game/JeopardyBoard';
import ClueDisplay from '../game/ClueDisplay';
import Scoreboard from '../game/Scoreboard';
import Timer from '../common/Timer';
import FinalJeopardyHost from '../game/FinalJeopardyHost';
import GameOver from '../game/GameOver';

export default function HostGame() {
  const { pin } = useParams<{ pin: string }>();
  const [session, setSession] = useState<GameSession | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [buzzQueue, setBuzzQueue] = useState<BuzzEntry[]>([]);
  const [currentBuzzer, setCurrentBuzzer] = useState<BuzzEntry | null>(null);
  const [showScoreboard, setShowScoreboard] = useState(false);
  const [dailyDoubleClue, setDailyDoubleClue] = useState<Clue | null>(null);
  const [ddWager, setDdWager] = useState('');
  const [ddPlayer, setDdPlayer] = useState('');
  const [settings, setSettings] = useState({
    allowBuzzQueue: true,
    teamBuzzMode: false,
    timerDuration: 30,
  });

  const { gameState, players, teams, emit, on, setPlayers, setTeams } = useSocket(session?.id);

  useEffect(() => {
    if (pin) {
      api.sessions.get(pin).then(s => {
        setSession(s);
        setPlayers(s.players);
        setTeams(s.teams);
      });
    }
  }, [pin]);

  useEffect(() => {
    const unsubs = [
      on('buzzer:first', (entry: BuzzEntry) => {
        setCurrentBuzzer(entry);
        sounds.buzz();
      }),
      on('buzzer:queue', (queue: BuzzEntry[]) => setBuzzQueue(queue)),
      on('buzzer:next', (entry: BuzzEntry) => {
        setCurrentBuzzer(entry);
        sounds.buzz();
      }),
      on('game:daily-double', ({ clue }: { clue: Clue }) => {
        setDailyDoubleClue(clue);
        sounds.dailyDouble();
      }),
      on('answer:result', ({ correct }: { correct: boolean }) => {
        if (correct) sounds.correct();
        else sounds.incorrect();
      }),
    ];
    return () => unsubs.forEach(u => u?.());
  }, [on]);

  const selectClue = useCallback((clue: Clue) => {
    if (!session) return;
    setShowAnswer(false);
    setCurrentBuzzer(null);
    setBuzzQueue([]);
    setDailyDoubleClue(null);
    emit('clue:select', { sessionId: session.id, clue });
  }, [session, emit]);

  const openBuzzers = useCallback(() => {
    if (!session) return;
    emit('buzzer:open', { sessionId: session.id });
  }, [session, emit]);

  const lockBuzzers = useCallback(() => {
    if (!session) return;
    emit('buzzer:lock', { sessionId: session.id });
  }, [session, emit]);

  const markCorrect = useCallback(() => {
    if (!session || !currentBuzzer || !gameState?.currentClue) return;
    emit('answer:correct', {
      sessionId: session.id,
      playerId: currentBuzzer.playerId,
      value: gameState.currentClue.value,
    });
    setCurrentBuzzer(null);
    setShowAnswer(false);
  }, [session, currentBuzzer, gameState, emit]);

  const markIncorrect = useCallback(() => {
    if (!session || !currentBuzzer || !gameState?.currentClue) return;
    emit('answer:incorrect', {
      sessionId: session.id,
      playerId: currentBuzzer.playerId,
      value: gameState.currentClue.value,
    });
    setCurrentBuzzer(null);
  }, [session, currentBuzzer, gameState, emit]);

  const skipClue = useCallback(() => {
    if (!session) return;
    emit('clue:skip', { sessionId: session.id });
    setShowAnswer(false);
    setCurrentBuzzer(null);
    setBuzzQueue([]);
    setDailyDoubleClue(null);
  }, [session, emit]);

  const submitDailyDouble = useCallback(() => {
    if (!session || !ddPlayer) return;
    const wager = parseInt(ddWager) || 0;
    emit('daily-double:wager', { sessionId: session.id, playerId: ddPlayer, wager });
    setDailyDoubleClue(null);
    setDdWager('');
  }, [session, ddPlayer, ddWager, emit]);

  const startFinalJeopardy = useCallback(() => {
    if (!session) return;
    emit('final-jeopardy:start', { sessionId: session.id });
  }, [session, emit]);

  const endGame = useCallback(() => {
    if (!session) return;
    emit('game:end', { sessionId: session.id });
    sounds.gameOver();
  }, [session, emit]);

  const updateSettings = useCallback((newSettings: Partial<typeof settings>) => {
    if (!session) return;
    const updated = { ...settings, ...newSettings };
    setSettings(updated);
    emit('settings:update', { sessionId: session.id, ...updated });
  }, [session, settings, emit]);

  const adjustScore = useCallback((playerId: string, amount: number) => {
    if (!session) return;
    emit('score:adjust', { sessionId: session.id, playerId, amount });
  }, [session, emit]);

  if (!session || !gameState) {
    return <div className="min-h-screen flex items-center justify-center text-gray-400">Loading...</div>;
  }

  if (gameState.status === 'game-over') {
    return <GameOver players={players} teams={teams} teamMode={session.teamMode} />;
  }

  if (gameState.status === 'final-jeopardy' && session.game.finalJeopardy) {
    return (
      <FinalJeopardyHost
        session={session}
        gameState={gameState}
        players={players}
        emit={emit}
        on={on}
        onEnd={endGame}
      />
    );
  }

  const revealedSet = new Set(gameState.revealedClues);
  const allRevealed = session.game.categories.every(c => c.clues.every(q => revealedSet.has(q.id)));

  return (
    <div className="min-h-screen bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue">
      <div className="flex items-center justify-between px-4 py-2 bg-black/40">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-bold text-jeopardy-gold">{session.game.title}</h1>
          <span className="text-sm text-gray-400">PIN: {session.pin}</span>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowScoreboard(s => !s)} className="text-sm btn-secondary py-1 px-3">
            Scores
          </button>
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-400">
              <input
                type="checkbox"
                checked={settings.allowBuzzQueue}
                onChange={e => updateSettings({ allowBuzzQueue: e.target.checked })}
                className="mr-1"
              />
              Buzz Queue
            </label>
            {session.teamMode && (
              <label className="text-xs text-gray-400">
                <input
                  type="checkbox"
                  checked={settings.teamBuzzMode}
                  onChange={e => updateSettings({ teamBuzzMode: e.target.checked })}
                  className="mr-1"
                />
                1 Buzz/Team
              </label>
            )}
            <label className="text-xs text-gray-400">
              Timer:
              <select
                className="ml-1 bg-jeopardy-darkBlue text-white text-xs rounded px-1"
                value={settings.timerDuration}
                onChange={e => updateSettings({ timerDuration: parseInt(e.target.value) })}
              >
                {[10, 15, 20, 30, 45, 60].map(s => (
                  <option key={s} value={s}>{s}s</option>
                ))}
              </select>
            </label>
          </div>
          {allRevealed && session.game.finalJeopardy && (
            <button onClick={startFinalJeopardy} className="btn-primary text-sm py-1 px-3">
              Final Jeopardy
            </button>
          )}
          {allRevealed && !session.game.finalJeopardy && (
            <button onClick={endGame} className="btn-danger text-sm py-1 px-3">
              End Game
            </button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {gameState.currentClue ? (
          <motion.div
            key="clue"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="p-4"
          >
            <ClueDisplay
              clue={gameState.currentClue}
              showAnswer={showAnswer}
              serverUrl=""
            />

            <div className="max-w-4xl mx-auto mt-4">
              {gameState.timerRunning && gameState.timerEnd && (
                <Timer endTime={gameState.timerEnd} duration={gameState.timerDuration} />
              )}

              {currentBuzzer && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="card text-center mb-4 border-2 border-jeopardy-gold"
                >
                  <div className="text-lg text-gray-400 mb-1">BUZZED FIRST</div>
                  <div className="text-4xl font-bold text-jeopardy-gold mb-1">
                    {currentBuzzer.playerName}
                  </div>
                  {currentBuzzer.teamName && (
                    <div className="text-xl text-gray-300 mb-4">Team: {currentBuzzer.teamName}</div>
                  )}
                  <div className="flex gap-4 justify-center mt-4">
                    <button onClick={markCorrect} className="px-8 py-4 bg-green-600 hover:bg-green-500 text-white text-xl font-bold rounded-xl shadow-lg active:scale-95 transition-all">
                      ✓ Correct (+${gameState.dailyDoubleWager ?? gameState.currentClue?.value})
                    </button>
                    <button onClick={markIncorrect} className="px-8 py-4 bg-red-600 hover:bg-red-500 text-white text-xl font-bold rounded-xl shadow-lg active:scale-95 transition-all">
                      ✗ Wrong (-${gameState.dailyDoubleWager ?? gameState.currentClue?.value})
                    </button>
                  </div>
                </motion.div>
              )}

              {buzzQueue.length > 1 && (
                <div className="card mb-4">
                  <h3 className="text-sm text-gray-400 mb-2">Buzz Order</h3>
                  <div className="flex gap-2 flex-wrap">
                    {buzzQueue.map((b, i) => (
                      <span
                        key={b.playerId}
                        className={`px-3 py-1 rounded-full text-sm ${
                          i === gameState.currentBuzzerIndex
                            ? 'bg-jeopardy-gold text-black font-bold'
                            : 'bg-jeopardy-darkBlue/50 text-gray-400'
                        }`}
                      >
                        {i + 1}. {b.playerName}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 justify-center">
                {!gameState.buzzersOpen && !currentBuzzer && (
                  <button onClick={openBuzzers} className="btn-primary text-lg">
                    Open Buzzers
                  </button>
                )}
                {gameState.buzzersOpen && (
                  <button onClick={lockBuzzers} className="btn-danger">
                    Lock Buzzers
                  </button>
                )}
                <button onClick={() => setShowAnswer(s => !s)} className="btn-secondary">
                  {showAnswer ? 'Hide Answer' : 'Show Answer'}
                </button>
                <button onClick={skipClue} className="btn-secondary">
                  Back to Board
                </button>
              </div>
            </div>
          </motion.div>
        ) : dailyDoubleClue ? (
          <motion.div
            key="dd"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex items-center justify-center min-h-[80vh]"
          >
            <div className="card max-w-lg text-center">
              <h2 className="text-4xl font-bold text-jeopardy-gold mb-6 animate-pulse">
                DAILY DOUBLE!
              </h2>
              <div className="mb-4">
                <label className="block text-gray-400 mb-2">Select Player</label>
                <select
                  className="input-field"
                  value={ddPlayer}
                  onChange={e => setDdPlayer(e.target.value)}
                >
                  <option value="">Choose player...</option>
                  {players.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (${p.score})
                    </option>
                  ))}
                </select>
              </div>
              <div className="mb-6">
                <label className="block text-gray-400 mb-2">Wager Amount</label>
                <input
                  type="number"
                  className="input-field text-center text-2xl"
                  value={ddWager}
                  onChange={e => setDdWager(e.target.value)}
                  placeholder="Enter wager..."
                />
              </div>
              <button
                onClick={submitDailyDouble}
                disabled={!ddPlayer || !ddWager}
                className="btn-primary text-lg w-full"
              >
                Show Clue
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.div key="board" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <JeopardyBoard
              categories={session.game.categories}
              revealedClues={revealedSet}
              onSelectClue={selectClue}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {showScoreboard && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50" onClick={() => setShowScoreboard(false)}>
          <div onClick={e => e.stopPropagation()} className="max-w-2xl w-full">
            <Scoreboard
              players={players}
              teams={teams}
              teamMode={session.teamMode}
              onAdjustScore={adjustScore}
            />
          </div>
        </div>
      )}
    </div>
  );
}
