/**
 * Judge interface that every model backing rubric scoring must implement.
 *
 * Mirrors the shape of src/providers/provider.js on purpose: a judge is also
 * a pure decision function, just over a finished transcript instead of an
 * in-progress one, and keeping it behind an interface is what lets this
 * milestone run against a deterministic fake judge in tests and, later,
 * against a real LLM judge without changing the scoring harness at all.
 *
 * context shape passed to score():
 *   {
 *     task: string,
 *     rubric: Array<{ key, label, weight, maxScore, description }>,
 *     contestant: string,
 *     transcript: { status, output?, reason?, history }
 *   }
 *
 * Return value (a "verdict"):
 *   { scores: { [criterionKey]: number }, rationale: string }
 */
export class JudgeProvider {
  score(_context) {
    throw new Error('JudgeProvider.score must be implemented by a subclass');
  }
}
