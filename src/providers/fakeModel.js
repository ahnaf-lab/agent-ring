import { Provider } from './provider.js';

/**
 * Deterministic fake model used in tests and demos in place of a live API.
 *
 * It is scripted by position in the conversation (context.history.length),
 * not by internal mutable state, so calling generate() with the same context
 * twice always returns the same action. That determinism is what lets the
 * agent loop's retry behavior be tested exactly: when a scripted action fails
 * (e.g. an unknown tool), the loop appends the failed attempt to history and
 * asks again, which simply advances the script to its next scripted step.
 *
 * The script can be:
 *   - an Array, where index === history.length (one history entry added per
 *     generate() call — the ReAct strategy's pattern), or
 *   - a Map<number, Action>, keyed explicitly by the history.length at which
 *     each action applies — needed for strategies like plan-and-execute,
 *     where a single generate() call (a 'plan') can add several history
 *     entries at once, so the next call happens at a history.length that
 *     isn't just "the previous one plus one".
 */
export class FakeModel extends Provider {
  constructor(script) {
    super();
    if (script instanceof Map) {
      if (script.size === 0) {
        throw new Error('FakeModel requires a non-empty script Map');
      }
    } else if (Array.isArray(script)) {
      if (script.length === 0) {
        throw new Error('FakeModel requires a non-empty script array');
      }
    } else {
      throw new Error('FakeModel requires a script Array or Map');
    }
    this.script = script;
  }

  generate(context) {
    const step = context.history.length;
    const action = this.script instanceof Map ? this.script.get(step) : this.script[step];
    if (action === undefined) {
      throw new Error(`FakeModel script exhausted at step ${step}`);
    }
    return action;
  }
}
