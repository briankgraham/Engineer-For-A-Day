// Argument checking. This file works.
// A tool's params is { argName: "string" | "number" | "boolean" }, and every param is required.
// checkArgs returns null when args are fine, or a message saying what is wrong.
function checkArgs(params, args) {
  if (args === null || typeof args !== "object" || Array.isArray(args)) return "arguments must be an object";
  for (const [key, type] of Object.entries(params)) {
    if (!Object.hasOwn(args, key)) return `missing argument "${key}"`;
    if (typeof args[key] !== type) return `argument "${key}" must be a ${type}`;
  }
  for (const key of Object.keys(args)) {
    if (!Object.hasOwn(params, key)) return `unknown argument "${key}"`;
  }
  return null;
}

module.exports = { checkArgs };
