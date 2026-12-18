'use client';

import { useEffect, useState } from 'react';

export function useTimer(startedAt?: string | null, active = false) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!active) return;
    const startMs = startedAt ? new Date(startedAt).getTime() : Date.now();
    const update = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    };
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [startedAt, active]);

  return elapsedSeconds;
}
