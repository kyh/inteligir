import { useEffect, useState } from "react";

const TICK_MS = 60_000;

/** The time, a minute at a time, for the "2h ago" a screen shows while it stays open. */
export const useNow = () => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const tick = setInterval(() => {
      setNow(Date.now());
    }, TICK_MS);

    return () => {
      clearInterval(tick);
    };
  }, []);

  return now;
};
