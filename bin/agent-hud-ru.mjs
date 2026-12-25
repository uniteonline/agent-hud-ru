#!/usr/bin/env node
import os from 'node:os';
import path from 'node:path';
import {
  PRESETS,
  buildAgentConfigs,
  detectLocalAgents,
  evaluateNewApiStatus,
  mergeJsonFile,
} from '../lib/config.mjs';

const args = process.argv.slice(2);
const cmd = args[0] || 'help';

function getFlag(name, fallback = '') {
  const idx = args.indexOf(name);
  if (idx === -1) return fallback;
  const val = args[idx + 1];
  return val && !val.startsWith('--') ? val : fallback;
}
const hasFlag = (name) => args.includes(name);

async function probeRelay(origin) {
  const clean = origin.replace(/\/+$/, '');
  const host = new URL(clean).host;
  const statusUrl = `${clean}/api/status`;
  const pricingUrl = `${clean}/api/pricing`;
  const res = await fetch(statusUrl, {
    headers: { 'User-Agent': 'agent-hud-ru/0.1.0' },
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) {
    return { ok: false, statusUrl, httpStatus: res.status, error: `HTTP ${res.status}` };
  }
  const payload = await res.json();
  const evalRes = evaluateNewApiStatus(payload, host);

  let pricedModels = 0;
  try {
    const pRes = await fetch(pricingUrl, {
      headers: { 'User-Agent': 'agent-hud-ru/0.1.0' },
      signal: AbortSignal.timeout(10000),
    });
    if (pRes.ok) {
      const pJson = await pRes.json();
      if (Array.isArray(pJson?.data)) pricedModels = pJson.data.length;
    }
  } catch {
    // pricing endpoint is optional
  }

  return { ok: true, statusUrl, pricedModels, ...evalRes };
}

async function runDoctor() {
  const jsonMode = hasFlag('--json');
  const origin = getFlag('--origin', PRESETS.modelseed.origin);
  const agents = detectLocalAgents();
  let relay = null;
  if (!hasFlag('--offline')) {
    try {
      relay = await probeRelay(origin);
    } catch (err) {
      relay = { ok: false, origin, error: err.message };
    }
  }

  const report = {
    tool: 'agent-hud-ru',
    version: '0.1.0',
    platform: process.platform,
    node: process.version,
    locale: Intl.DateTimeFormat().resolvedOptions().locale,
    detectedAgents: agents,
    relayProbe: relay,
  };

  if (jsonMode) {
    console.log(JSON.stringify(report, null, 2));
    return;
  }

  console.log('=== agent-hud-ru · Диагностика среды (MIT) ===');
  console.log(`ОС: ${report.platform} | Node.js: ${report.node} | Локаль: ${report.locale}`);
  console.log('\nОбнаруженные агенты и каталоги:');
  for (const a of agents) {
    console.log(`  ${a.found ? '[OK]' : '[--]'} ${a.label}${a.path ? ` -> ${a.path}` : ''}`);
  }
  if (relay) {
    console.log(`\nПроверка автосовместимости релея (${origin}):`);
    if (relay.ok && relay.compatible) {
      console.log(`  [OK] ${relay.note}`);
      if (relay.pricedModels > 0) {
        console.log(`  [OK] В /api/pricing обнаружено моделей с прайсом: ${relay.pricedModels}`);
      } else {
        console.log('  [OK] Баланс читается напрямую через /api/status + /api/usage/token/ (оценка расхода по встроенным тарифам Agent HUD).');
      }
    } else {
      console.log(`  [!!] ${relay.note || relay.error}`);
    }
  }
  console.log('\nСледующие шаги:');
  console.log('  1. Установить Agent HUD: npx @agenthud/install  (или собрать нашу ветку с русским UI)');
  console.log('  2. Сгенерировать конфиги без VPN: node bin/agent-hud-ru.mjs config --provider modelseed');
  console.log('  3. Бесплатный тестовый ключ (200+ кр., без VPN, СБП): ' + PRESETS.modelseed.signupUrl);
}

async function runRelayCheck() {
  const origin = getFlag('--origin', PRESETS.modelseed.origin);
  const res = await probeRelay(origin);
  console.log(JSON.stringify(res, null, 2));
  if (!res.ok || !res.compatible) process.exitCode = 1;
}

function runConfig() {
  const provider = getFlag('--provider', 'modelseed');
  const apiKey = getFlag('--api-key', process.env.MODELSEED_API_KEY || 'sk-ВАШ-КЛЮЧ-MODELSEED');
  const customOrigin = getFlag('--origin', '');
  const client = getFlag('--client', 'all');
  const applyClaude = hasFlag('--apply-claude');

  const cfg = buildAgentConfigs({ provider, apiKey, customOrigin });

  if (applyClaude) {
    const claudeSettingsPath = path.join(os.homedir(), '.claude', 'settings.json');
    mergeJsonFile(claudeSettingsPath, cfg.claudeCodeSettings);
    console.log(`[OK] Обновлён конфиг Claude Code: ${claudeSettingsPath}`);
    console.log('Перезапустите Claude Code и откройте Agent HUD — баланс релея появится автоматически.');
    return;
  }

  if (client === 'claude' || client === 'all') {
    console.log('--- ~/.claude/settings.json (Claude Code) ---');
    console.log(JSON.stringify(cfg.claudeCodeSettings, null, 2));
  }
  if (client === 'codex' || client === 'all') {
    console.log('\n--- ~/.codex/config.toml (OpenAI Codex) ---');
    console.log(cfg.codexConfigToml);
  }
  if (client === 'powershell' || client === 'all') {
    console.log('--- PowerShell (Windows) ---');
    console.log(cfg.powershellEnvSnippet);
  }
  if (client === 'bash') {
    console.log('--- Bash / Zsh (macOS / Linux) ---');
    console.log(cfg.bashEnvSnippet);
  }
}

function showHelp() {
  console.log([
    'agent-hud-ru — Русскоязычный MIT-компаньон для Agent HUD (Claude Code, Codex, 29+ агентов)',
    '',
    'Команды:',
    '  doctor [--json] [--offline] [--origin URL]      Проверить агентов и совместимость релея с Agent HUD',
    '  relay-check [--origin https://ruapi.modelseed.dev] Проверить /api/status и /api/pricing для баланса HUD',
    '  config [--provider modelseed|ollama] [--client all|claude|codex|powershell|bash] [--api-key KEY]',
    '  config --apply-claude --api-key sk-...          Записать настройки релея прямо в ~/.claude/settings.json',
    '',
    'Ссылки:',
    '  Форк с русским UI (PR в upstream): https://github.com/uniteonline/agent-hud-open',
    '  Гайд на русском: https://modelseed.dev/blog/agent-hud-na-russkom-monitoring-claude-code-codex/',
  ].join('\n'));
}

if (cmd === 'doctor') {
  await runDoctor();
} else if (cmd === 'relay-check') {
  await runRelayCheck();
} else if (cmd === 'config') {
  runConfig();
} else {
  showHelp();
}
