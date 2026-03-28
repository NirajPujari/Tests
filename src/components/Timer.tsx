'use client';

import { useEffect, useState, useRef } from 'react';
import { Timer as TimerIcon } from 'lucide-react';

interface TimerProps {
  durationInMinutes: number;
  onTimeUp: () => void;
}

export default function Timer({ durationInMinutes, onTimeUp }: TimerProps) {
  const [timeLeft, setTimeLeft] = useState(durationInMinutes * 60);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          onTimeUp();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [onTimeUp]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isLowTime = timeLeft < 60;

  return (
    <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border transition-all ${
      isLowTime 
        ? 'bg-red-50 border-red-200 text-red-600 dark:bg-red-900/20 dark:border-red-800 animate-pulse' 
        : 'bg-white border-gray-100 text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300'
    }`}>
      <TimerIcon className={`h-4 w-4 ${isLowTime ? 'text-red-500' : 'text-blue-500'}`} />
      <span className="font-mono font-bold text-lg">{formatTime(timeLeft)}</span>
    </div>
  );
}
