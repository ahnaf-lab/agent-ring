# agent-ring

A terminal tool where tool-calling agent strategies compete to solve the same
fixed task against a deterministic fake model, narrated live as boxing
commentary, then scored by a rubric-based judge who declares a winner. Two
contestants — a **ReAct** strategy and a **plan-and-execute** strategy — race
against the exact same fixed fixture task, on top of the plan/act/observe/retry
agent loop built in an earlier milestone, and their tool-call history is
narrated round by round ("throws a jab", "connects for 9!") instead of
dumped as a flat transcript. Once both contestants finish, a rubric-based
LLM judge scores each final transcript on correctness, efficiency, and
reliability, and declares a knockout winner (or a split decision on an exact
tie). The judge's decision plays out as a short knockout animation, then a
final scoreboard ranks both contestants side by side by weighted total. This
milestone adds a snapshot test: the entire race — commentary, scorecards,
and verdict — is pinned character-for-character against a checked-in golden
transcript, so any change to the output is caught exactly, not just
approximately.

## Install

Requires Node.js 18+. No external dependencies.

```sh
npm install
```

## Usage

Run the bundled race, which has both contestants attempt the same fixed
fixture task ("find the maximum of a list, then double it") against their
own scripted fake model, and narrates each one's tool calls live, round by
round:

```sh
npm start
```

By default each line is paced out with a short delay for a "live" feel; set
`AGENT_RING_FAST=1` to print instantly (useful when piping output).

Example output:

```
Tonight's bout: Find the maximum of [3, 7, 2, 9, 4], then double it.

-- ReAct enters the ring --
Round 1: ReAct throws a jab — max({"values":[3,7,2,9,4]}) connects for 9!
Round 2: ReAct throws a cross — double({"value":9}) connects for 18!
ReAct lands the finishing blow — knockout with output 18!

-- Plan-and-Execute enters the ring --
Round 1: Plan-and-Execute throws a jab — max({"values":[3,7,2,9,4]}) connects for 9!
Round 2: Plan-and-Execute throws a cross — double({"value":9}) connects for 18!
Plan-and-Execute lands the finishing blow — knockout with output 18!

-- judges' scorecards --
ReAct: 2 punch(es) thrown, done
Plan-and-Execute: 2 punch(es) thrown, done

-- judge's rubric scorecards --
ReAct's scorecard — reached the correct answer, but needed a separate decision for every single tool call
  Correctness: 5/5
  Efficiency: 3/5
  Reliability: 5/5
  total: 26/30
Plan-and-Execute's scorecard — reached the correct answer by committing to the whole plan in one decision
  Correctness: 5/5
  Efficiency: 5/5
  Reliability: 5/5
  total: 30/30

Plan-and-Execute wins by judges' decision — knockout!

The bell rings for the final time...
Plan-and-Execute winds up...
K...
K.O...
K.O.!
Plan-and-Execute scores the knockout!

=== FINAL SCOREBOARD ===
Rank  Contestant        Correctness  Efficiency  Reliability  Total
1st   Plan-and-Execute  5/5  5/5  5/5  30/30  *
2nd   ReAct             5/5  3/5  5/5  26/30
```

The two strategies differ in *how* they decide, not just in outcome:

- **ReAct** (`src/strategies/react.js`) asks the model for one tool call at
  a time, always with the full history in view, and retries individually
  on failure. It is a thin wrapper over the `runAgentLoop` loop from the
  previous milestone.
- **Plan-and-Execute** (`src/strategies/planAndExecute.js`) asks the model
  for a whole sequence of tool calls up front (a `'plan'` action), executes
  that sequence blindly, and only goes back to the model — for a fresh plan
  — if a step in the middle fails.

Both strategies are addressed through the exact same `Provider.generate(context)`
interface (`src/providers/provider.js`); only the action type returned
(`'tool_call'` vs `'plan'`) differs, so one `FakeModel` class serves both
strategies in tests with no special-casing.

Once both contestants finish, their final transcripts are scored against a
fixed rubric — `RUBRIC` in `src/judge/rubric.js` — covering correctness,
efficiency, and reliability. The judge is addressed through the same kind of
interface as the model: `JudgeProvider.score(context)` in
`src/judge/provider.js`, implemented for tests and demos by `FakeJudge` in
`src/judge/fakeJudge.js`, which returns a recorded verdict (per-criterion
scores plus a one-line rationale) for each contestant by name instead of
calling a live judge. `scoreMatch` in `src/judge/scoreMatch.js` reduces each
verdict to a weighted total via `weightedTotal` and declares the
higher-scoring contestant the winner — or, on an exact tie, a split decision
with no winner, rather than picking one arbitrarily.

Run the test suite:

```sh
npm test
```

`test/snapshot.test.js` runs that exact pipeline end to end and checks the
rendered output against a golden transcript checked into
`test/fixtures/race.snapshot.txt`, plus the exact per-criterion scores and
winner. Because every model, tool, and judge involved is a scripted fake
fed by the one fixed fixture task, the whole race is reproducible byte for
byte — there is no live API, no randomness, and no clock to make the output
differ from one run to the next.

## What this demonstrates

- **Agent orchestration (two competing planning strategies):** `src/strategies/react.js`
  and `src/strategies/planAndExecute.js` implement two different agent
  architectures — reason-then-act-one-step-at-a-time versus
  decide-a-whole-plan-then-execute-it — against the identical fixed task
  defined once in `src/fixtures/task.js`, so the comparison between them is
  fair. The underlying plan/act/observe/retry mechanics (tool dispatch,
  failure handling, step budgets) live in `runAgentLoop` and the shared
  `act` helper in `src/agentLoop.js`, and tool registration is handled by
  `createTool` in `src/tools.js`. The live commentary renderer —
  `narrateRound`/`narrateVerdict` in `src/commentary.js` and `renderRace` in
  `src/tui.js` — turns each contestant's tool-call history into round-by-round
  narration, which is what makes the two strategies' different orchestration
  choices (one tool call at a time vs. a whole plan executed blindly)
  visible as they happen rather than only in a final transcript.
- **LLM evaluation (deterministic test harness, plus a rubric-based
  LLM-as-judge):** the model either strategy talks to is defined purely by
  the `Provider` interface in `src/providers/provider.js`. `FakeModel` in
  `src/providers/fakeModel.js` implements that interface as a pure function
  of conversation history length — scriptable either as a flat array (for
  strategies that add one history entry per decision) or as a `Map` keyed by
  history length (for strategies like plan-and-execute whose single
  decisions can add many history entries at once). This lets
  `test/agentLoop.test.js` and `test/strategies.test.js` assert exact
  transcripts, including retry and replan paths, for both strategies without
  ever calling a live model. The judge that scores each contestant's final
  transcript is built the same way: `JudgeProvider.score(context)` in
  `src/judge/provider.js` is the interface a real LLM judge would implement,
  `FakeJudge` in `src/judge/fakeJudge.js` stands in for it in tests and demos
  with recorded verdicts keyed by contestant name, `RUBRIC` in
  `src/judge/rubric.js` is the fixed set of weighted criteria (correctness,
  efficiency, reliability) every verdict is scored against, and `scoreMatch`
  in `src/judge/scoreMatch.js` is the eval harness that turns a judge's
  per-criterion scores into a weighted total per contestant and declares a
  winner. `test/judge.test.js` asserts this scoring end to end — including
  the tie-breaking rule — against the fake judge, never a live API. The
  verdict is then carried onto a dedicated screen: `buildKnockoutFrames` and
  `buildScoreboard` in `src/verdict.js` turn a judgment's winner (or lack of
  one) into animation frames and a ranked scoreboard respectively, purely as
  data, and `renderVerdictScreen` in `src/tui.js` paces that same `emit`
  helper used by the rest of the TUI to play it out — keeping the eval
  result (who won, and why) separate from how it's presented, the same
  separation `scoreMatch` keeps from `FakeJudge`. `test/verdict.test.js`
  asserts the ranking (including tie handling) and winner marker directly
  against those pure builders, with no timers involved. `test/snapshot.test.js`
  is the regression suite that ties all of the above together: it runs
  `runRace` in `src/index.js` end to end — both contestants, both fake
  models, the fake judge, every renderer — and diffs the exact output
  against the golden transcript in `test/fixtures/race.snapshot.txt`, plus
  the exact per-criterion scores and declared winner. Because the fixture
  task and every fake are fixed inputs with no randomness, that transcript
  is reproducible byte for byte, which is what makes an exact (rather than
  approximate, regex-based) snapshot assertion possible here, and what a
  snapshot regression test looks like once the model behind the interface
  is swapped from a fake to a real one.

## Status

Built autonomously, one milestone at a time. Each milestone is gated on its
automated tests passing before it is accepted.
