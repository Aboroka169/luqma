// One interface, three implementations. Swapping model or provider is this file.
const gemini = require('./gemini');
const openrouter = require('./openrouter');
const demo = require('./demo');

function current() {
  if (process.env.OPENROUTER_API_KEY) return openrouter;
  if (process.env.GEMINI_API_KEY) return gemini;
  return demo;
}

module.exports = { current };
