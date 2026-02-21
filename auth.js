const fs = require('fs');
const path = require('path');

const CREDENTIALS_PATH = path.join(process.env.HOME, '.codex', 'auth.json');

function loadTokens() {
  try {
    const raw = fs.readFileSync(CREDENTIALS_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveApiKey(apiKey) {
  const dir = path.dirname(CREDENTIALS_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(CREDENTIALS_PATH, JSON.stringify({ api_key: apiKey }, null, 2), 'utf8');
}

function getApiKey() {
  const tokens = loadTokens();
  return tokens?.api_key || null;
}

module.exports = { loadTokens, saveApiKey, getApiKey };
