import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const PRESETS = {
  modelseed: {
    id: 'modelseed',
    name: 'Modelseed (RU-узел без VPN · СБП / USDT)',
    origin: 'https://ruapi.modelseed.dev',
    openaiBaseUrl: 'https://ruapi.modelseed.dev/v1',
    anthropicBaseUrl: 'https://ruapi.modelseed.dev',
    defaultClaudeModel: 'claude-sonnet-5-6',
    defaultCodexModel: 'gpt-6.2-astra',
    defaultFastModel: 'deepseek-v4.1-flash',
    relayKind: 'newapi',
    signupUrl: 'https://console.modelseed.dev/sign-up?tool=agent-hud-ru&utm_source=github&utm_medium=cli&utm_campaign=agent-hud-ru',
  },
  ollama: {
    id: 'ollama',
    name: 'Локальный Ollama (100% оффлайн)',
    origin: 'http://127.0.0.1:11434',
    openaiBaseUrl: 'http://127.0.0.1:11434/v1',
    anthropicBaseUrl: 'http://127.0.0.1:11434',
    defaultClaudeModel: 'qwen3-coder:32b',
    defaultCodexModel: 'qwen3-coder:32b',
    defaultFastModel: 'qwen3:8b',
    relayKind: 'none',
    signupUrl: 'https://ollama.com/',
  },
};

/**
 * Mirrors Agent HUD's `src/crates/agents/src/relays/new_api.rs` and `balance.rs`
 * handshake checks so users can verify before launch that Agent HUD will
 * auto-detect live balance and pricing from their New API / OpenAI relay.
 */
export function evaluateNewApiStatus(payload, fallbackHost = 'relay') {
  const data = payload?.data ?? payload ?? {};
  const quotaPerUnit = Number(data.quota_per_unit);
  const hasPerUnit = Number.isFinite(quotaPerUnit) && quotaPerUnit > 0;
  const shownRaw = typeof data.quota_display_type === 'string'
    ? data.quota_display_type.trim().toUpperCase()
    : (data.display_in_currency === false ? 'TOKENS' : 'USD');
  const supportedCurrency = shownRaw === 'USD' || shownRaw === 'CNY';
  const systemName = typeof data.system_name === 'string' && data.system_name.trim()
    ? data.system_name.trim().slice(0, 40)
    : fallbackHost;

  return {
    compatible: hasPerUnit && supportedCurrency,
    relayKind: hasPerUnit ? 'newapi' : 'unknown',
    systemName,
    quotaPerUnit: hasPerUnit ? quotaPerUnit : null,
    currency: shownRaw,
    supportedCurrency,
    note: !hasPerUnit
      ? 'Эндпоинт /api/status не вернул положительный quota_per_unit — Agent HUD не опознает его автоматически как New API.'
      : !supportedCurrency
        ? `Валюта ${shownRaw} пока не поддерживается в upstream new_api.rs (ожидается USD или CNY).`
        : `Полная автосовместимость с Agent HUD: HUD автоматически покажет баланс «${systemName}» в ${shownRaw} (500000 ед. = $1 при quota_per_unit=${quotaPerUnit}).`,
  };
}

export function buildAgentConfigs({ provider = 'modelseed', apiKey = 'sk-ВАШ-КЛЮЧ', customOrigin = '' } = {}) {
  const preset = PRESETS[provider] || PRESETS.modelseed;
  const origin = (customOrigin || preset.origin).replace(/\/+$/, '');
  const openaiBaseUrl = `${origin}/v1`;
  const anthropicBaseUrl = origin;

  return {
    provider: preset.id,
    origin,
    claudeCodeSettings: {
      env: {
        ANTHROPIC_BASE_URL: anthropicBaseUrl,
        ANTHROPIC_AUTH_TOKEN: apiKey,
        ANTHROPIC_MODEL: preset.defaultClaudeModel,
        ANTHROPIC_SMALL_FAST_MODEL: preset.defaultFastModel,
      },
    },
    codexConfigToml: [
      `model_provider = "${preset.id}"`,
      `model = "${preset.defaultCodexModel}"`,
      '',
      `[model_providers.${preset.id}]`,
      `name = "${preset.name}"`,
      `base_url = "${openaiBaseUrl}"`,
      'env_key = "OPENAI_API_KEY"',
      'wire_api = "responses"',
      '',
    ].join('\n'),
    powershellEnvSnippet: [
      `# Подключение Claude Code / Codex / OpenCode к ${preset.name}`,
      `$env:ANTHROPIC_BASE_URL = "${anthropicBaseUrl}"`,
      `$env:ANTHROPIC_AUTH_TOKEN = "${apiKey}"`,
      `$env:OPENAI_BASE_URL = "${openaiBaseUrl}"`,
      `$env:OPENAI_API_KEY = "${apiKey}"`,
      '# После этого Agent HUD автоматически подхватит релей и его живой баланс',
    ].join('\n'),
    bashEnvSnippet: [
      `# Подключение Claude Code / Codex / OpenCode к ${preset.name}`,
      `export ANTHROPIC_BASE_URL="${anthropicBaseUrl}"`,
      `export ANTHROPIC_AUTH_TOKEN="${apiKey}"`,
      `export OPENAI_BASE_URL="${openaiBaseUrl}"`,
      `export OPENAI_API_KEY="${apiKey}"`,
    ].join('\n'),
    agentHudLanguagePatch: {
      language: 'ru',
    },
  };
}

export function detectLocalAgents(homeDir = os.homedir()) {
  const checks = [
    { id: 'agent-hud', label: 'Agent HUD (конфиг/данные)', paths: [path.join(homeDir, '.agent-hud'), path.join(homeDir, 'AppData', 'Roaming', 'Agent HUD'), path.join(homeDir, 'Library', 'Application Support', 'Agent HUD')] },
    { id: 'claude', label: 'Claude Code (~/.claude)', paths: [path.join(homeDir, '.claude')] },
    { id: 'codex', label: 'OpenAI Codex (~/.codex)', paths: [path.join(homeDir, '.codex')] },
    { id: 'cursor', label: 'Cursor (~/.cursor)', paths: [path.join(homeDir, '.cursor')] },
    { id: 'opencode', label: 'OpenCode (~/.config/opencode)', paths: [path.join(homeDir, '.config', 'opencode'), path.join(homeDir, '.opencode')] },
    { id: 'deepseek', label: 'DeepSeek Harness (~/.deepseek)', paths: [path.join(homeDir, '.deepseek')] },
  ];

  return checks.map((c) => {
    const foundPath = c.paths.find((p) => fs.existsSync(p)) || null;
    return {
      id: c.id,
      label: c.label,
      found: Boolean(foundPath),
      path: foundPath,
    };
  });
}

export function mergeJsonFile(filePath, patchObj) {
  let existing = {};
  if (fs.existsSync(filePath)) {
    const raw = fs.readFileSync(filePath, 'utf8').trim();
    if (raw) existing = JSON.parse(raw);
  }
  const merged = deepMerge(existing, patchObj);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(merged, null, 2) + '\n', 'utf8');
  return merged;
}

function deepMerge(target, patch) {
  const out = { ...target };
  for (const [k, v] of Object.entries(patch)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && out[k] && typeof out[k] === 'object' && !Array.isArray(out[k])) {
      out[k] = deepMerge(out[k], v);
    } else {
      out[k] = v;
    }
  }
  return out;
}
