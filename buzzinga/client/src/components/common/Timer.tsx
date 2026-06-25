import { useState, useEffect } from 'react';
import { sounds } from '../../utils/sounds';

interface Props {
  endTime: number;
  duration: number;
}

export default function Timer({ endTime, duration }: Props) {
  const [remaining, setRemaining] = useState(duration);

  useEffect(() => {
    const interval = setInterval(() => {
      const left = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
      setRemaining(left);
      if (left <= 5 && left > 0) sounds.timerWarning();
      if (left === 0) clearInterval(interval);
    }, 100);
    return () => clearInterval(interval);
  }, [endTime]);

  const pct = (remaining / duration) * 100;

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm text-gray-400">Timer</span>
        <span className={`text-lg font-bold ${remaining <= 5 ? 'text-red-400 animate-pulse' : 'text-jeopardy-gold'}`}>
          {remaining}s
        </span>
      </div>
      <div className="w-full bg-jeopardy-darkBlue/50 rounded-full h-3">
        <div
          className={`h-3 rounded-full transition-all duration-200 ${
            remaining <= 5 ? 'bg-red-500' : remaining <= 10 ? 'bg-yellow-500' : 'bg-jeopardy-gold'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
