import { useCallback, useState } from 'react';
import { addSearchHistory, clearSearchHistory, getSearchHistory } from '@/services';

export function useSearchHistory() {
  const [history, setHistory] = useState<string[]>(() => getSearchHistory());

  const add = useCallback((query: string) => {
    setHistory(addSearchHistory(query));
  }, []);

  const clear = useCallback(() => {
    clearSearchHistory();
    setHistory([]);
  }, []);

  return { history, add, clear };
}