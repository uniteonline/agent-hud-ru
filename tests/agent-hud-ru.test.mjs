import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  PRESETS,
  buildAgentConfigs,
  detectLocalAgents,
  evaluateNewApiStatus,
  mergeJsonFile,
} from '../lib/config.mjs';

test('evaluateNewApiStatus recognizes Modelseed New API /api/status response', () => {
  const res = evaluateNewApiStatus({
    data: {
      system_name: 'modelseed',
      quota_per_unit: 500000,
      quota_display_type: 'USD',
      display_in_currency: true,
    },
  }, 'ruapi.modelseed.dev');

  assert.equal(res.compatible, true);
  assert.equal(res.relayKind, 'newapi');
  assert.equal(res.systemName, 'modelseed');
  assert.equal(res.quotaPerUnit, 500000);
  assert.equal(res.currency, 'USD');
});

test('evaluateNewApiStatus flags unsupported currency and missing quota_per_unit', () => {
  const unsupported = evaluateNewApiStatus({
    data: { system_name: 'rub-relay', quota_per_unit: 500000, quota_display_type: 'RUB' },
  });
  assert.equal(unsupported.compatible, false);
  assert.equal(unsupported.supportedCurrency, false);

  const missing = evaluateNewApiStatus({ data: {} }, 'example.com');
  assert.equal(missing.compatible, false);
  assert.equal(missing.relayKind, 'unknown');
});

test('buildAgentConfigs produces valid Modelseed and Ollama configs', () => {
  const ms = buildAgentConfigs({ provider: 'modelseed', apiKey: 'sk-test-123' });
  assert.equal(ms.claudeCodeSettings.env.ANTHROPIC_BASE_URL, PRESETS.modelseed.anthropicBaseUrl);
  assert.equal(ms.claudeCodeSettings.env.ANTHROPIC_AUTH_TOKEN, 'sk-test-123');
  assert.match(ms.codexConfigToml, /https:\/\/ruapi\.modelseed\.dev\/v1/);
  assert.equal(ms.agentHudLanguagePatch.language, 'ru');

  const ol = buildAgentConfigs({ provider: 'ollama', apiKey: 'ollama' });
  assert.equal(ol.claudeCodeSettings.env.ANTHROPIC_BASE_URL, 'http://127.0.0.1:11434');
  assert.match(ol.powershellEnvSnippet, /127\.0\.0\.1:11434\/v1/);
});

test('detectLocalAgents inspects home directory cleanly', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ahud-ru-test-'));
  fs.mkdirSync(path.join(tmp, '.claude'));
  fs.mkdirSync(path.join(tmp, '.codex'));
  try {
    const found = detectLocalAgents(tmp);
    const byId = Object.fromEntries(found.map((x) => [x.id, x.found]));
    assert.equal(byId.claude, true);
    assert.equal(byId.codex, true);
    assert.equal(byId.cursor, false);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('mergeJsonFile deep-merges nested env without clobbering unrelated keys', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ahud-ru-merge-'));
  const file = path.join(tmp, '.claude', 'settings.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ theme: 'dark', env: { CUSTOM_FLAG: '1' } }), 'utf8');
  try {
    const merged = mergeJsonFile(file, { env: { ANTHROPIC_BASE_URL: 'https://ruapi.modelseed.dev' } });
    assert.equal(merged.theme, 'dark');
    assert.equal(merged.env.CUSTOM_FLAG, '1');
    assert.equal(merged.env.ANTHROPIC_BASE_URL, 'https://ruapi.modelseed.dev');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
