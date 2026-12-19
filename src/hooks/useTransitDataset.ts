import { useCallback, useEffect, useState } from 'react';
import { loadTransitDataset } from '@/services/transit';
import type { TransitLoadState } from '@/types/transit';

const INITIAL_STATE: TransitLoadState = {
  status: 'loading',
  dataset: null,
  error: null,
};

export function useTransitDataset() {
  const [state, setState] = useState<TransitLoadState>(INITIAL_STATE);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: 'loading', dataset: null, error: null });

    loadTransitDataset(controller.signal).then((result) => {
      if (!controller.signal.aborted) setState(result);
    });

    return () => controller.abort();
  }, [nonce]);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  return { ...state, reload };
}