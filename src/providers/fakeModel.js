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
 */
export class FakeModel extends Provider {
  constructor(script) {
    super();
    if (!Array.isArray(script) || script.length === 0) {
      throw new Error('FakeModel requires a non-empty script array');
    }
    this.script = script;
  }

  generate(context) {
    const step = context.history.length;
    if (step >= this.script.length) {
      throw new Error(`FakeModel script exhausted at step ${step}`);
    }
    return this.script[step];
  }
}
