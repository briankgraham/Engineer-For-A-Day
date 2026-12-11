// The loop between the model and our internal tools (see the brief).
// Later levels add retries and human approval; split this into more files however your design needs.
const { checkArgs } = require("./tools");

async function runAgent({ model, tools, prompt, maxTurns = 8 }) {
  // TODO
  throw new Error("not implemented");
}

module.exports = { runAgent };
