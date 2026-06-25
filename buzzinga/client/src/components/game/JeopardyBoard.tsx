import { Category, Clue } from '../../types';
import { motion } from 'framer-motion';

interface Props {
  categories: Category[];
  revealedClues: Set<string>;
  onSelectClue: (clue: Clue) => void;
}

export default function JeopardyBoard({ categories, revealedClues, onSelectClue }: Props) {
  const maxClues = Math.max(...categories.map(c => c.clues.length));

  return (
    <div className="p-4">
      <div
        className="grid gap-2"
        style={{ gridTemplateColumns: `repeat(${categories.length}, 1fr)` }}
      >
        {categories.map((cat, ci) => (
          <motion.div
            key={cat.id}
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: ci * 0.05 }}
            className="bg-jeopardy-blue text-white text-center font-bold py-4 px-2 rounded shadow-lg
                       text-sm md:text-base lg:text-lg uppercase tracking-wider border-2 border-jeopardy-gold/20
                       min-h-[60px] flex items-center justify-center"
          >
            {cat.name}
          </motion.div>
        ))}

        {Array.from({ length: maxClues }).map((_, rowIdx) =>
          categories.map((cat) => {
            const clue = cat.clues[rowIdx];
            if (!clue) return <div key={`${cat.id}-${rowIdx}`} />;

            const revealed = revealedClues.has(clue.id);

            return (
              <motion.button
                key={clue.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: rowIdx * 0.05 }}
                className={`jeopardy-cell min-h-[80px] text-2xl md:text-3xl lg:text-4xl ${
                  revealed
                    ? 'bg-jeopardy-darkBlue/30 text-jeopardy-darkBlue/30 cursor-default border-transparent'
                    : 'hover:scale-105 active:scale-95'
                }`}
                onClick={() => !revealed && onSelectClue(clue)}
                disabled={revealed}
              >
                {revealed ? '' : `$${clue.value}`}
              </motion.button>
            );
          })
        )}
      </div>
    </div>
  );
}
