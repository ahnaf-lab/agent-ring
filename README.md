# agent-ring

A terminal tool where tool-calling agent strategies compete to solve the same
fixed task against a deterministic fake model. This milestone adds the first
two contestants — a **ReAct** strategy and a **plan-and-execute** strategy —
and has them race against the exact same fixed fixture task, on top of the
plan/act/observe/retry agent loop built in the previous milestone.

## Install

Requires Node.js 18+. No external dependencies.

```sh
npm install
```

## Usage

Run the bundled race, which has both contestants attempt the same fixed
fixture task ("find the maximum of a list, then double it") against their
own scripted fake model, and prints each one's transcript:

```sh
npm start
```

Example output:

```
task: Find the maximum of [3, 7, 2, 9, 4], then double it.

-- ReAct --
round 1: max({"values":[3,7,2,9,4]}) -> 9
round 2: double({"value":9}) -> 18
status: done, output: 18

-- Plan-and-Execute --
round 1: max({"values":[3,7,2,9,4]}) -> 9
round 2: double({"value":9}) -> 18
status: done, output: 18

-- summary --
ReAct: 2 tool call(s), status done
Plan-and-Execute: 2 tool call(s), status done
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

Run the test suite:

```sh
npm test
```

## What this demonstrates

- **Agent orchestration (two competing planning strategies):** `src/strategies/react.js`
  and `src/strategies/planAndExecute.js` implement two different agent
  architectures — reason-then-act-one-step-at-a-time versus
  decide-a-whole-plan-then-execute-it — against the identical fixed task
  defined once in `src/fixtures/task.js`, so the comparison between them is
  fair. The underlying plan/act/observe/retry mechanics (tool dispatch,
  failure handling, step budgets) live in `runAgentLoop` and the shared
  `act` helper in `src/agentLoop.js`, and tool registration is handled by
  `createTool` in `src/tools.js`.
- **LLM evaluation (deterministic test harness for a model interface):** the
  model either strategy talks to is defined purely by the `Provider`
  interface in `src/providers/provider.js`. `FakeModel` in
  `src/providers/fakeModel.js` implements that interface as a pure function
  of conversation history length — scriptable either as a flat array (for
  strategies that add one history entry per decision) or as a `Map` keyed by
  history length (for strategies like plan-and-execute whose single
  decisions can add many history entries at once). This lets
  `test/agentLoop.test.js` and `test/strategies.test.js` assert exact
  transcripts, including retry and replan paths, for both strategies without
  ever calling a live model. Later milestones reuse this same interface for
  real providers and for the judge that scores transcripts.

## Status

Built autonomously, one milestone at a time. Each milestone is gated on its
automated tests passing before it is accepted.
