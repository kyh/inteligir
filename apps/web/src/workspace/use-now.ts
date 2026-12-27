import { useEffect, useState } from "react";

const CLOCK_TICK_MS = 60_000;

export const useNow = () => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = setInterval(() => {
      setNow(Date.now());
    }, CLOCK_TICK_MS);

    return () => {
      clearInterval(tick);
    };
  }, []);

  return now;
};
