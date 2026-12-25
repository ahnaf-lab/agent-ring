import { REACT_STRATEGY_NAME, runReactStrategy } from './react.js';
import { PLAN_AND_EXECUTE_STRATEGY_NAME, runPlanAndExecuteStrategy } from './planAndExecute.js';

export { REACT_STRATEGY_NAME, runReactStrategy, PLAN_AND_EXECUTE_STRATEGY_NAME, runPlanAndExecuteStrategy };

/**
 * The two contestants that race against the same fixed task in src/index.js.
 * Each entry pairs a strategy's display name with its runner function, both
 * of which share the exact same run({ model, tools, task, ... }) signature.
 */
export const CONTESTANTS = [
  { name: REACT_STRATEGY_NAME, run: runReactStrategy },
  { name: PLAN_AND_EXECUTE_STRATEGY_NAME, run: runPlanAndExecuteStrategy },
];
