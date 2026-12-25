/**
 * Provider interface that every model backing the agent loop must implement.
 *
 * A provider is a pure decision function: given the task and the history of
 * actions/observations so far, it decides the next step. Keeping this as an
 * interface (rather than calling a specific API directly) is what lets the
 * agent loop run against a deterministic fake model in tests and, later,
 * against a real model without any change to the loop itself.
 *
 * context shape passed to generate():
 *   {
 *     task: string,
 *     tools: Array<{ name: string, description: string }>,
 *     history: Array<{ action: Action, observation: Observation }>
 *   }
 *
 * Action returned by generate() is one of:
 *   { type: 'tool_call', tool: string, args: object }
 *   { type: 'plan', steps: Array<{ tool: string, args: object }> }
 *   { type: 'final', output: string }
 *
 * 'tool_call' and 'final' are used by the ReAct strategy (one decision per
 * round); 'plan' and 'final' are used by the plan-and-execute strategy
 * (a whole sequence of tool calls decided at once). See src/strategies/.
 */
export class Provider {
  generate(_context) {
    throw new Error('Provider.generate must be implemented by a subclass');
  }
}
