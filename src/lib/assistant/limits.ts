// Per-instance limits. Vercel can run several instances, so these are the
// second layer: the shared per-visitor limit is a Vercel WAF rule, and the
// shared daily ceiling is Cloudflare's own free-plan cap, which returns an
// error instead of billing. See docs/CIVIC-ASSISTANT.md.

// Philippine mobile networks put many people behind one address, so the
// per-visitor limits leave room for a shared connection.
const REQUESTS_PER_MINUTE = 15;
const ANSWERS_PER_DAY = 40;
const CONCURRENT_PER_VISITOR = 3;
const CONCURRENT_ANSWERS = 8;
const MAX_VISITORS = 5000;
/** Leaves headroom under the 10,000 free neurons shared by the account. */
export const DAILY_NEURON_BUDGET = 9000;

type Visitor = {
  minute: number;
  requests: number;
  day: number;
  answers: number;
  active: number;
};

export const utcDay = (now: number) => Math.floor(now / 86_400_000);

export function createLimits(now: () => number = Date.now) {
  const visitors = new Map<string, Visitor>();
  let activeAnswers = 0;
  let budgetDay = utcDay(now());
  let neurons = 0;
  let exhausted = false;

  function visitor(key: string): Visitor {
    const minute = Math.floor(now() / 60_000);
    const day = utcDay(now());
    let entry = visitors.get(key);
    if (!entry) {
      if (visitors.size >= MAX_VISITORS) {
        const oldest = visitors.keys().next().value;
        if (oldest !== undefined) visitors.delete(oldest);
      }
      entry = { minute, requests: 0, day, answers: 0, active: 0 };
      visitors.set(key, entry);
    }
    if (entry.minute !== minute) Object.assign(entry, { minute, requests: 0 });
    if (entry.day !== day) Object.assign(entry, { day, answers: 0 });
    return entry;
  }

  function rollBudget() {
    const day = utcDay(now());
    if (day === budgetDay) return;
    budgetDay = day;
    neurons = 0;
    exhausted = false;
  }

  return {
    /** Counts one request; false when this visitor is sending too many. */
    allowRequest(key: string): boolean {
      const entry = visitor(key);
      entry.requests += 1;
      return entry.requests <= REQUESTS_PER_MINUTE;
    },
    /** Reserves one model call. Null means answer without the model. */
    startAnswer(key: string): (() => void) | null {
      rollBudget();
      const entry = visitor(key);
      if (
        exhausted ||
        neurons >= DAILY_NEURON_BUDGET ||
        entry.answers >= ANSWERS_PER_DAY ||
        entry.active >= CONCURRENT_PER_VISITOR ||
        activeAnswers >= CONCURRENT_ANSWERS
      ) {
        return null;
      }
      entry.answers += 1;
      entry.active += 1;
      activeAnswers += 1;
      let released = false;
      return () => {
        if (released) return;
        released = true;
        entry.active -= 1;
        activeAnswers -= 1;
      };
    },
    addNeurons(amount: number) {
      rollBudget();
      neurons += amount;
    },
    /** Cloudflare reported the daily allocation is used up. */
    markExhausted() {
      rollBudget();
      exhausted = true;
    },
  };
}

export type Limits = ReturnType<typeof createLimits>;
