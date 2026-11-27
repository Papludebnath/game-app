import React, { createContext, useCallback, useContext, useState } from 'react';

const DarkMatterPointsContext = createContext(null);

export function DarkMatterPointsProvider({ children }) {
  const [count, setCount] = useState(0);
  const collect = useCallback((amount) => {
    setCount((previous) => previous + amount);
  }, []);
  const spend = useCallback(() => {
    setCount((previous) => Math.max(0, previous - 1));
  }, []);

  return (
    <DarkMatterPointsContext.Provider value={{ count, collect, spend }}>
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