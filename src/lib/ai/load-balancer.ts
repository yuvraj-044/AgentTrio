/** Parses a comma-separated environment variable into unique trimmed entries. */
export function parseCsvEnvList(raw: string | undefined): string[] {
  if (!raw) {
    return [];
  }

  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    if (trimmed.length > 0 && !seen.has(trimmed)) {
      seen.add(trimmed);
      result.push(trimmed);
    }
  }
  return result;
}

/**
 * Stateless-friendly round-robin cursor for distributing concurrent requests
 * across API keys or model pools without external state.
 */
export class RoundRobinCursor {
  private index = 0;

  nextOffset(length: number): number {
    if (length <= 1) {
      return 0;
    }
    const offset = this.index % length;
    this.index = (this.index + 1) % Number.MAX_SAFE_INTEGER;
    return offset;
  }

  rotate<T>(items: readonly T[], enabled = true): T[] {
    if (!enabled || items.length <= 1) {
      return [...items];
    }
    const offset = this.nextOffset(items.length);
    return [...items.slice(offset), ...items.slice(0, offset)];
  }
}

export interface ProviderAttemptTarget {
  apiKey: string;
  keySlot: number;
  model: string;
}

/**
 * Builds a bounded failover sequence of `(apiKey, model)` pairs.
 * Concurrent calls rotate across keys (and optionally models) to balance RPM/TPM load.
 */
export function buildAttemptTargets(options: {
  keys: readonly string[];
  models: readonly string[];
  keyCursor: RoundRobinCursor;
  modelCursor?: RoundRobinCursor;
  rotateModels?: boolean;
  maxAttempts?: number;
}): ProviderAttemptTarget[] {
  const { keys, models, keyCursor, modelCursor, rotateModels = false, maxAttempts = 4 } = options;

  if (keys.length === 0 || models.length === 0) {
    return [];
  }

  const indexedKeys = keys.map((apiKey, idx) => ({ apiKey, keySlot: idx + 1 }));
  const rotatedKeys = keyCursor.rotate(indexedKeys, indexedKeys.length > 1);
  const rotatedModels =
    rotateModels && modelCursor ? modelCursor.rotate(models, models.length > 1) : [...models];

  const totalSlots = Math.min(maxAttempts, Math.max(rotatedKeys.length, rotatedModels.length));
  const targets: ProviderAttemptTarget[] = [];
  const seenPairs = new Set<string>();

  for (let i = 0; i < totalSlots; i += 1) {
    const keyEntry = rotatedKeys[i % rotatedKeys.length];
    const model = rotatedModels[i % rotatedModels.length];
    const pairKey = `${keyEntry.keySlot}:${model}`;
    if (!seenPairs.has(pairKey)) {
      seenPairs.add(pairKey);
      targets.push({
        apiKey: keyEntry.apiKey,
        keySlot: keyEntry.keySlot,
        model,
      });
    }
  }

  return targets;
}
