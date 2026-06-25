import { Clue } from '../../types';
import { motion } from 'framer-motion';
import MediaPlayer from '../media/MediaPlayer';

interface Props {
  clue: Clue;
  showAnswer: boolean;
  serverUrl: string;
}

export default function ClueDisplay({ clue, showAnswer, serverUrl }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-4xl mx-auto"
    >
      <div className="bg-jeopardy-blue rounded-xl p-8 md:p-12 shadow-2xl border-4 border-jeopardy-gold/30 min-h-[300px] flex flex-col items-center justify-center text-center">
        <div className="text-jeopardy-gold text-sm mb-4 font-bold">
          ${clue.value}
        </div>

        {clue.mediaUrl && (
          <div className="mb-6 w-full max-w-2xl">
            <MediaPlayer
              mediaType={clue.mediaType || ''}
              mediaUrl={clue.mediaUrl}
              serverUrl={serverUrl}
            />
          </div>
        )}

        <div className="text-white text-2xl md:text-4xl font-bold leading-relaxed mb-6">
          {clue.question}
        </div>

        {showAnswer && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 pt-4 border-t-2 border-jeopardy-gold/30"
          >
            <div className="text-jeopardy-gold text-xl md:text-3xl font-bold">
              {clue.answer}
            </div>
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
