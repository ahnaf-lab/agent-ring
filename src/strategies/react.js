import { runAgentLoop } from '../agentLoop.js';

/**
 * Contestant 1: ReAct.
 *
 * Decides one tool call at a time, always looking at the full history before
 * choosing the next action. This is exactly the plan/act/observe/retry cycle
 * already implemented in agentLoop.js — "ReAct" names the strategy of
 * reasoning and acting in lockstep, one step at a time, rather than adding
 * new mechanics.
 */
export const REACT_STRATEGY_NAME = 'ReAct';

export async function runReactStrategy({ model, tools, task, maxSteps, maxRetries }) {
  return runAgentLoop({ model, tools, task, maxSteps, maxRetries });
}
