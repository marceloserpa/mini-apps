// Set PACE_MS (e.g. PACE_MS=1500) to pause between steps so a person can follow the
// recorded video. Off by default; no step waits on it.
const PACE_MS = Number(process.env.PACE_MS ?? 0);

export const pace = () => (PACE_MS > 0 ? new Promise((resolve) => setTimeout(resolve, PACE_MS)) : undefined);
