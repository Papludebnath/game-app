import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

const DarkMatterPointsContext = createContext(null);

export function DarkMatterPointsProvider({ children }) {
  const [count, setCount] = useState(0);

  // Points only ever add up when the tool collects them. Every other view only
  // reads the balance, so nothing here can drop points that were collected.
  const collect = useCallback((amount = 1) => {
    const points = Math.floor(Number(amount));
    if (!Number.isFinite(points) || points <= 0) {
      return;
    }
    setCount((previous) => previous + points);
  }, []);

  const value = useMemo(() => ({ count, collect }), [count, collect]);

  return (
    <DarkMatterPointsContext.Provider value={value}>
      {children}
    </DarkMatterPointsContext.Provider>
  );
}

export function useDarkMatterPoints() {
  const context = useContext(DarkMatterPointsContext);
  if (context === null) {
    throw new Error('useDarkMatterPoints must be used within its provider.');
  }
  return context;
}
