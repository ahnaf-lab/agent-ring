import { JudgeProvider } from './provider.js';

/**
 * Deterministic fake judge used in tests and demos in place of a live LLM
 * judge. It stands in for the call a real judge would make — "read this
 * rubric and this transcript, return scores" — by returning a verdict that
 * was recorded ahead of time, keyed by contestant name.
 *
 * Unlike FakeModel (scripted by position in an ongoing conversation), a judge
 * only ever sees one finished transcript per call, so there is no "step" to
 * advance through: the same contestant name always yields the same recorded
 * verdict, which is exactly what makes scoring reproducible in tests.
 */
export class FakeJudge extends JudgeProvider {
  constructor(recordedVerdicts) {
    super();
    if (!(recordedVerdicts instanceof Map) || recordedVerdicts.size === 0) {
      throw new Error('FakeJudge requires a non-empty recordedVerdicts Map keyed by contestant name');
    }
    this.recordedVerdicts = recordedVerdicts;
  }

  score(context) {
    const verdict = this.recordedVerdicts.get(context.contestant);
    if (verdict === undefined) {
      throw new Error(`FakeJudge has no recorded verdict for contestant "${context.contestant}"`);
    }
    return verdict;
  }
}
