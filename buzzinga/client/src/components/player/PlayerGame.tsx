import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../utils/api';
import { useSocket } from '../../hooks/useSocket';
import { GameSession, Clue } from '../../types';
import { sounds } from '../../utils/sounds';
import { motion, AnimatePresence } from 'framer-motion';

export default function PlayerGame() {
  const { pin } = useParams<{ pin: string }>();
  const [session, setSession] = useState<GameSession | null>(null);
  const [hasBuzzed, setHasBuzzed] = useState(false);
  const [buzzResult, setBuzzResult] = useState<string | null>(null);
  const [currentClue, setCurrentClue] = useState<Clue | null>(null);
  const [fjWager, setFjWager] = useState('');
  const [fjAnswer, setFjAnswer] = useState('');
  const [fjWagerSubmitted, setFjWagerSubmitted] = useState(false);
  const [fjAnswerSubmitted, setFjAnswerSubmitted] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  const playerId = localStorage.getItem('playerId') || '';
  const playerName = localStorage.getItem('playerName') || '';

  const { gameState, players, teams, emit, on } = useSocket(session?.id);

  useEffect(() => {
    if (pin) {
      api.sessions.get(pin).then(s => setSession(s));
    }
  }, [pin]);

  useEffect(() => {
    const unsubs = [
      on('clue:show', ({ clue }: { clue: Clue }) => {
        setCurrentClue(clue);
        setHasBuzzed(false);
        setBuzzResult(null);
      }),
      on('buzzer:opened', () => {
        setBuzzResult(null);
      }),
      on('buzzer:locked', () => {
        if (!hasBuzzed) setBuzzResult('locked');
      }),
      on('buzzer:first', ({ playerId: buzzerId }: { playerId: string }) => {
        if (buzzerId === playerId) {
          setBuzzResult('first');
          sounds.buzz();
        }
      }),
      on('buzzer:rejected', ({ reason }: { reason: string }) => {
        setBuzzResult(reason);
      }),
      on('answer:result', ({ correct, playerId: pid }: { correct: boolean; playerId: string }) => {
        if (pid === playerId) {
          setBuzzResult(correct ? 'correct' : 'incorrect');
          if (correct) sounds.correct();
          else sounds.incorrect();
        }
      }),
      on('clue:skipped', () => {
        setCurrentClue(null);
        setHasBuzzed(false);
        setBuzzResult(null);
      }),
      on('game:daily-double', () => {
        setCurrentClue(null);
        setHasBuzzed(false);
      }),
      on('final-jeopardy:started', () => {
        setFjWagerSubmitted(false);
        setFjAnswerSubmitted(false);
        setFjWager('');
        setFjAnswer('');
      }),
      on('game:over', () => setIsGameOver(true)),
    ];
    return () => unsubs.forEach(u => u?.());
  }, [on, playerId, hasBuzzed]);

  const buzz = useCallback(() => {
    if (!session || hasBuzzed || !gameState?.buzzersOpen) return;
    const player = players.find(p => p.id === playerId);
    emit('buzzer:buzz', {
      sessionId: session.id,
      playerId,
      playerName,
      teamId: player?.teamId,
      teamName: player?.team?.name,
    });
    setHasBuzzed(true);
  }, [session, hasBuzzed, gameState, players, playerId, playerName, emit]);

  const submitFjWager = () => {
    if (!session) return;
    emit('final-jeopardy:wager', { sessionId: session.id, playerId, wager: parseInt(fjWager) || 0 });
    setFjWagerSubmitted(true);
  };

  const submitFjAnswer = () => {
    if (!session) return;
    emit('final-jeopardy:answer', { sessionId: session.id, playerId, answer: fjAnswer });
    setFjAnswerSubmitted(true);
  };

  const myScore = players.find(p => p.id === playerId)?.score ?? 0;

  if (!session || !gameState) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue">
        <div className="text-gray-400 text-lg">Connecting...</div>
      </div>
    );
  }

  if (isGameOver) {
    const sortedPlayers = [...players].sort((a, b) => b.score - a.score);
    const rank = sortedPlayers.findIndex(p => p.id === playerId) + 1;
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue p-4">
        <div className="card text-center max-w-sm w-full">
          <h1 className="text-3xl font-bold text-jeopardy-gold mb-4">Game Over!</h1>
          <div className="text-6xl mb-4">
            {rank === 1 ? '🏆' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '🎮'}
          </div>
          <div className="text-2xl font-bold mb-2">#{rank} Place</div>
          <div className={`text-3xl font-bold ${myScore >= 0 ? 'text-jeopardy-gold' : 'text-red-400'}`}>
            ${myScore.toLocaleString()}
          </div>
        </div>
      </div>
    );
  }

  if (gameState.status === 'final-jeopardy') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue p-4">
        <div className="card text-center max-w-sm w-full">
          <h1 className="text-2xl font-bold text-jeopardy-gold mb-4">Final Jeopardy!</h1>
          <div className="text-lg text-gray-300 mb-4">Your score: ${myScore.toLocaleString()}</div>

          {!fjWagerSubmitted ? (
            <div>
              <label className="block text-gray-400 mb-2">Enter Your Wager</label>
              <input
                type="number"
                className="input-field text-center text-2xl mb-4"
                value={fjWager}
                onChange={e => setFjWager(e.target.value)}
                placeholder="Wager amount"
                max={Math.max(myScore, 0)}
              />
              <button onClick={submitFjWager} disabled={!fjWager} className="btn-primary w-full text-lg">
                Submit Wager
              </button>
            </div>
          ) : !fjAnswerSubmitted ? (
            <div>
              <p className="text-gray-400 mb-2">Wager: ${parseInt(fjWager).toLocaleString()}</p>
              <label className="block text-gray-400 mb-2">Enter Your Answer</label>
              <textarea
                className="input-field text-center text-lg mb-4"
                rows={3}
                value={fjAnswer}
                onChange={e => setFjAnswer(e.target.value)}
                placeholder="Type your answer..."
              />
              <button onClick={submitFjAnswer} disabled={!fjAnswer.trim()} className="btn-primary w-full text-lg">
                Submit Answer
              </button>
            </div>
          ) : (
            <div className="text-green-400 text-lg">
              Answer submitted! Waiting for results...
            </div>
          )}
        </div>
      </div>
    );
  }

  if (gameState.status === 'lobby') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue p-4">
        <div className="card text-center max-w-sm w-full">
          <h1 className="text-2xl font-bold text-jeopardy-gold mb-2">Welcome, {playerName}!</h1>
          <p className="text-gray-400 text-lg">Waiting for the host to start the game...</p>
          <div className="mt-6">
            <div className="w-8 h-8 border-4 border-jeopardy-gold border-t-transparent rounded-full animate-spin mx-auto" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue">
      <div className="flex items-center justify-between px-4 py-2 bg-black/40">
        <span className="font-bold text-jeopardy-gold">{playerName}</span>
        <span className={`font-bold text-lg ${myScore >= 0 ? 'text-jeopardy-gold' : 'text-red-400'}`}>
          ${myScore.toLocaleString()}
        </span>
      </div>

      <div className="flex-1 flex items-center justify-center p-4">
        <AnimatePresence mode="wait">
          {gameState.buzzersOpen && !hasBuzzed ? (
            <motion.button
              key="buzz"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              whileTap={{ scale: 0.9 }}
              onClick={buzz}
              className="w-64 h-64 rounded-full bg-red-600 hover:bg-red-500 active:bg-red-700
                         text-white text-4xl font-bold shadow-2xl border-8 border-red-400
                         animate-pulse-fast flex items-center justify-center"
              style={{ WebkitTapHighlightColor: 'transparent' }}
            >
              BUZZ!
            </motion.button>
          ) : hasBuzzed ? (
            <motion.div
              key="buzzed"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center"
            >
              <div className={`w-48 h-48 rounded-full flex items-center justify-center mx-auto mb-4 ${
                buzzResult === 'first' ? 'bg-green-600 border-4 border-green-400' :
                buzzResult === 'correct' ? 'bg-green-600 border-4 border-green-400' :
                buzzResult === 'incorrect' ? 'bg-red-600 border-4 border-red-400' :
                'bg-yellow-600 border-4 border-yellow-400'
              }`}>
                <span className="text-5xl">
                  {buzzResult === 'first' ? '🔔' :
                   buzzResult === 'correct' ? '✓' :
                   buzzResult === 'incorrect' ? '✗' : '⏳'}
                </span>
              </div>
              <p className="text-xl text-gray-300">
                {buzzResult === 'first' ? 'You buzzed first!' :
                 buzzResult === 'correct' ? 'Correct!' :
                 buzzResult === 'incorrect' ? 'Incorrect' :
                 'Buzzed! Waiting...'}
              </p>
            </motion.div>
          ) : gameState.currentClue ? (
            <motion.div
              key="waiting"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center"
            >
              <div className="text-6xl mb-4">🎯</div>
              <p className="text-xl text-gray-300">
                {buzzResult === 'locked' ? 'Buzzers locked' : 'Waiting for buzzers to open...'}
              </p>
              {gameState.currentClue && (
                <div className="mt-4 card max-w-xs">
                  <div className="text-jeopardy-gold font-bold">${gameState.currentClue.value}</div>
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center"
            >
              <div className="text-4xl mb-4">📺</div>
              <p className="text-lg text-gray-400">Watch the board!</p>
              <p className="text-sm text-gray-500 mt-2">Waiting for the host to select a clue...</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
