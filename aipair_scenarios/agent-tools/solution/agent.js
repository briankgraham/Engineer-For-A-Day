// The loop between the model and our internal tools.
const { checkArgs } = require("./tools");

const realSleep = ms => new Promise(resolve => setTimeout(resolve, ms));
let runCount = 0;

function validate(tools, call) {
  if (!Object.hasOwn(tools, call.name)) return `unknown tool "${call.name}"`;
  return checkArgs(tools[call.name].params, call.args);
}

function needsApproval(tool, args) {
  return typeof tool.needsApproval === "function" ? tool.needsApproval(args) : tool.needsApproval === true;
}

async function execute(tool, args, idempotencyKey, sleep) {
  const safe = tool.readOnly === true || tool.idempotent === true;
  for (let attempt = 1; ; attempt++) {
    try {
      return { ok: true, content: await tool.run(args, { idempotencyKey }) };
    } catch (err) {
      const retryable = Boolean(err && err.retryable === true);
      if (retryable && safe && attempt < 3) {
        await sleep(100 * attempt);
        continue;
      }
      let content = "tool failed: " + (err && err.message);
      if (retryable && !safe) content += " (the action may have succeeded; check before trying again)";
      return { ok: false, content };
    }
  }
}

// s is plain data, so a paused run can be saved as JSON:
// { runId, maxTurns, turns, messages, pending: calls of the current turn not yet answered }
async function loop(s, { model, tools, sleep }, decision) {
  for (;;) {
    while (s.pending.length) {
      const call = s.pending[0];
      const problem = validate(tools, call);
      let result;
      if (problem) {
        result = { ok: false, content: problem };
      } else if (decision === false) {
        result = { ok: false, content: "a reviewer denied this call" };
      } else if (decision !== true && needsApproval(tools[call.name], call.args)) {
        return { status: "needs_approval", call: { id: call.id, name: call.name, args: call.args }, state: JSON.stringify(s) };
      } else {
        const key = `${s.runId}:${s.turns}:${call.id}`;
        result = await execute(tools[call.name], call.args, key, sleep);
      }
      decision = undefined;
      s.messages.push({ role: "tool", callId: call.id, ...result });
      s.pending.shift();
    }
    if (s.turns >= s.maxTurns) return { status: "max_turns", messages: s.messages };
    const reply = await model(s.messages.slice());
    s.turns++;
    if (!reply.toolCalls) return { status: "done", text: reply.text, messages: s.messages };
    s.messages.push({ role: "assistant", toolCalls: reply.toolCalls });
    s.pending = reply.toolCalls.slice();
  }
}

async function runAgent({ model, tools, prompt, maxTurns = 8, sleep = realSleep }) {
  const runId = `run-${Date.now().toString(36)}-${++runCount}-${Math.random().toString(36).slice(2, 8)}`;
  const s = { runId, maxTurns, turns: 0, messages: [{ role: "user", content: prompt }], pending: [] };
  return loop(s, { model, tools, sleep });
}

async function resumeAgent({ model, tools, state, approved, sleep = realSleep }) {
  return loop(JSON.parse(state), { model, tools, sleep }, approved === true);
}

module.exports = { runAgent, resumeAgent };
