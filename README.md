# agent-ring

A terminal tool where tool-calling agent strategies compete to solve the same
fixed task against a deterministic fake model. This milestone builds the
foundation underneath that: a minimal plan/act/observe/retry agent loop
running against a swappable provider interface.

## Install

Requires Node.js 18+. No external dependencies.

```sh
npm install
```

## Usage

Run the bundled demo, which wires a scripted fake model and two arithmetic
tools (`add`, `multiply`) into the agent loop and prints each round:

```sh
npm start
```

Example output:

```
round 1: subtract({"a":2,"b":3}) -> error: Unknown tool: subtract
round 2: add({"a":2,"b":3}) -> 5
round 3: multiply({"a":5,"b":4}) -> 20
status: done, output: 20
```

Round 1 deliberately calls a tool that does not exist, so the transcript also
shows the loop's retry path: the failure is recorded as an observation and
fed back to the model, which tries again on the next round.

Run the test suite:

```sh
npm test
```

## What this demonstrates

- **Agent orchestration (tool calling, planning loop):** the plan/act/observe/retry
  cycle lives in `runAgentLoop` in `src/agentLoop.js`. Each round asks the
  provider what to do (`model.generate`), executes the chosen tool
  (`act` in `src/agentLoop.js`), records the outcome into history, and retries
  on failure up to `maxRetries` before giving up. Tools are plain functions
  registered via `createTool` in `src/tools.js`.
- **LLM evaluation (deterministic test harness for a model interface):** the
  model the loop talks to is defined purely by the `Provider` interface in
  `src/providers/provider.js`. `FakeModel` in `src/providers/fakeModel.js`
  implements that interface as a pure, scripted function of conversation
  length, so `test/agentLoop.test.js` can assert exact transcripts —
  including the retry-after-failure path — without ever calling a live
  model. Later milestones reuse this same interface for real providers and
  for the judge that scores transcripts.

## Status

Built autonomously, one milestone at a time. Each milestone is gated on its
automated tests passing before it is accepted.
