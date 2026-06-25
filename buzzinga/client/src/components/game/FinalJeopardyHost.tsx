import { useState, useEffect } from 'react';
import { GameSession, GameState, Player } from '../../types';
import { sounds } from '../../utils/sounds';
import { motion } from 'framer-motion';
import MediaPlayer from '../media/MediaPlayer';

interface Props {
  session: GameSession;
  gameState: GameState;
  players: Player[];
  emit: (event: string, data?: any) => void;
  on: (event: string, handler: (...args: any[]) => void) => (() => void) | undefined;
  onEnd: () => void;
}

export default function FinalJeopardyHost({ session, gameState, players, emit, on, onEnd }: Props) {
  const fj = session.game.finalJeopardy!;
  const [phase, setPhase] = useState<'category' | 'wagers' | 'clue' | 'answers' | 'judging'>('category');
  const [judgingIdx, setJudgingIdx] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);

  useEffect(() => {
    sounds.finalJeopardy();
  }, []);

  const wagersReceived = Object.keys(gameState.finalJeopardyWagers).length;
  const answersReceived = Object.keys(gameState.finalJeopardyAnswers).length;
  const currentJudge = players[judgingIdx];

  const judgePlayer = (playerId: string, correct: boolean) => {
    emit('final-jeopardy:judge', { sessionId: session.id, playerId, correct });
    if (judgingIdx + 1 < players.length) {
      setJudgingIdx(judgingIdx + 1);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-jeopardy-purple to-jeopardy-darkBlue flex items-center justify-center p-8">
      <div className="max-w-3xl w-full">
        {phase === 'category' && (
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-center">
            <h1 className="text-5xl font-bold text-jeopardy-gold mb-4">Final Jeopardy!</h1>
            <div className="card">
              <h2 className="text-3xl font-bold text-white mb-6">Category:</h2>
              <h3 className="text-4xl font-bold text-jeopardy-gold mb-8">{fj.category}</h3>
              <p className="text-gray-400 mb-4">Players will now enter their wagers on their devices.</p>
              <button onClick={() => setPhase('wagers')} className="btn-primary text-lg">
                Open Wagers
              </button>
            </div>
          </motion.div>
        )}

        {phase === 'wagers' && (
          <div className="text-center">
            <h1 className="text-3xl font-bold text-jeopardy-gold mb-6">Waiting for Wagers</h1>
            <div className="card">
              <p className="text-xl text-gray-300 mb-4">
                {wagersReceived} of {players.length} wagers received
              </p>
              <div className="space-y-2 mb-6">
                {players.map(p => (
                  <div key={p.id} className="flex items-center justify-between bg-jeopardy-darkBlue/40 rounded px-4 py-2">
                    <span>{p.name}</span>
                    <span className={gameState.finalJeopardyWagers[p.id] !== undefined ? 'text-green-400' : 'text-gray-500'}>
                      {gameState.finalJeopardyWagers[p.id] !== undefined ? 'Submitted' : 'Waiting...'}
                    </span>
                  </div>
                ))}
              </div>
              <button onClick={() => setPhase('clue')} className="btn-primary" disabled={wagersReceived === 0}>
                Show Clue
              </button>
            </div>
          </div>
        )}

        {phase === 'clue' && (
          <div className="text-center">
            <div className="bg-jeopardy-blue rounded-xl p-12 shadow-2xl border-4 border-jeopardy-gold/30 mb-6">
              <div className="text-sm text-jeopardy-gold mb-4 font-bold uppercase">{fj.category}</div>
              {fj.mediaUrl && (
                <div className="mb-6 max-w-xl mx-auto">
                  <MediaPlayer mediaType={fj.mediaType || ''} mediaUrl={fj.mediaUrl} serverUrl="" />
                </div>
              )}
              <p className="text-3xl font-bold text-white">{fj.question}</p>
            </div>
            <p className="text-gray-400 mb-4">{answersReceived} of {players.length} answers received</p>
            <button onClick={() => { setPhase('judging'); setShowAnswer(true); }} className="btn-primary" disabled={answersReceived === 0}>
              Reveal Answers
            </button>
          </div>
        )}

        {phase === 'judging' && (
          <div className="text-center">
            {showAnswer && (
              <div className="card mb-6">
                <div className="text-sm text-gray-400 mb-1">Correct Answer</div>
                <div className="text-3xl font-bold text-jeopardy-gold">{fj.answer}</div>
              </div>
            )}
            <div className="space-y-4">
              {players.map((p, i) => (
                <div key={p.id} className="card">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xl font-bold">{p.name}</span>
                    <span className="text-gray-400">
                      Wager: ${(gameState.finalJeopardyWagers[p.id] || 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="text-lg text-white bg-jeopardy-darkBlue/40 rounded p-3 mb-3">
                    {gameState.finalJeopardyAnswers[p.id] || <span className="text-gray-500">(no answer)</span>}
                  </div>
                  <div className="flex gap-3 justify-center">
                    <button onClick={() => judgePlayer(p.id, true)} className="btn-primary bg-green-600 hover:bg-green-500">
                      Correct
                    </button>
                    <button onClick={() => judgePlayer(p.id, false)} className="btn-danger">
                      Incorrect
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button onClick={onEnd} className="btn-primary text-xl mt-8">
              End Game - Show Results
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
