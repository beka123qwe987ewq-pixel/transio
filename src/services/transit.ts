import type { TransitDataset, TransitLoadState } from '@/types/transit';

const DATASET_URL = `${import.meta.env.BASE_URL}transit/kyrgyzstan.json`;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isValidDataset(value: unknown): value is TransitDataset {
  if (!isRecord(value)) return false;
  if (value.schemaVersion !== 1) return false;
  if (typeof value.country !== 'string') return false;
  if (!Array.isArray(value.stops)) return false;
  if (!Array.isArray(value.routes)) return false;
  if (!Array.isArray(value.trips)) return false;
  return true;
}

export async function loadTransitDataset(
  signal?: AbortSignal
): Promise<TransitLoadState> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  const forwardAbort = () => controller.abort();

  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', forwardAbort, { once: true });
  }

  try {
    const response = await fetch(DATASET_URL, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });

    if (!response.ok) {
      return { status: 'error', dataset: null, error: `HTTP ${response.status}` };
    }

    const payload: unknown = await response.json();
    if (!isValidDataset(payload)) {
      return { status: 'error', dataset: null, error: 'invalid-dataset' };
    }

    const isEmpty =
      payload.stops.length === 0 && payload.routes.length === 0 && payload.trips.length === 0;

    return {
      status: isEmpty ? 'empty' : 'available',
      dataset: payload,
      error: null,
    };
  } catch (error) {
    if (controller.signal.aborted) {
      return { status: 'error', dataset: null, error: 'timeout' };
    }
    return {
      status: 'error',
      dataset: null,
      error: error instanceof Error ? error.message : 'network',
    };
  } finally {
    clearTimeout(timeout);
    if (signal) signal.removeEventListener('abort', forwardAbort);
  }
}