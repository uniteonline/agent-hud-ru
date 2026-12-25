# `agent-hud-ru` — Русскоязычный MIT-компаньон и автонастройка релеев для Agent HUD

[![License: MIT](https://img.shields.io/badge/License-MIT-b4e348.svg)](LICENSE)
[![Node.js 18+ Zero Deps](https://img.shields.io/badge/Node.js-18%2B%200%20deps-38bdf8.svg)](package.json)
[![Merged in Agent HUD v0.7.21](https://img.shields.io/badge/Upstream-Merged%20in%20v0.7.21%20(PR%20%23346%20%2F%20%23347)-22c55e.svg)](https://github.com/jazzenchen/agent-hud-open/releases/tag/v0.7.21)

> 🎉 **Официально принято в upstream (`Agent HUD v0.7.21`)!** Наша полная русская локализация (`ru.json` на 2 214 строк + правильные русские склонения CLDR + `README.ru.md` + фикс выхода за границы массива `EXTRA` в Rust-крейте `agent-hud-l10n`) официально влита в `main` [`jazzenchen/agent-hud-open`](https://github.com/jazzenchen/agent-hud-open) ([PR #346](https://github.com/jazzenchen/agent-hud-open/pull/346) и [PR #347](https://github.com/jazzenchen/agent-hud-open/pull/347)) и вышла первым пунктом официального релиза **[`v0.7.21`](https://github.com/jazzenchen/agent-hud-open/releases/tag/v0.7.21)**.
>
> **Назначение `agent-hud-ru`:** официальный русскоязычный zero-dependency MIT-компаньон к Agent HUD `v0.7.21+` — за 10 секунд проверяет локальных агентов (`Claude Code`, `Codex`, `Antigravity`, `OpenCode`) и настраивает работу без VPN в РФ с автоматическим отображением живого баланса в HUD.
> **Нужен готовый Windows-клиент всё-в-одном?** [Modelseed Desktop v0.4.1](https://modelseed.dev/downloads/?utm_source=github&utm_medium=readme&utm_campaign=agent-hud-ru) (плавающий Agent HUD, Алиса AI-поддержка, 1-клик настройка CLI, автообновления Ed25519 — **при первом входе дарим случайный бонус $0.50–$1.00**).
> **Подробный гайд на русском:** [Agent HUD на русском →](https://modelseed.dev/blog/agent-hud-na-russkom-monitoring-claude-code-codex/?utm_source=github&utm_medium=readme&utm_campaign=agent-hud-ru)
> **API без VPN в РФ (Claude Sonnet/Opus 5.6 · GPT-6.3 Astra · DeepSeek V4.1 · СБП / USDT):** [Получить 200+ бесплатных тест-кредитов Modelseed →](https://console.modelseed.dev/sign-up?tool=agent-hud-ru&utm_source=github&utm_medium=readme&utm_campaign=agent-hud-ru)

---

## Как Agent HUD автоматически показывает живой баланс и реальные цены релея

В ядре Agent HUD (`src/crates/agents/src/relays/new_api.rs`) встроено автоопределение New API-совместимых шлюзов по `/api/status` и `/api/usage/token/`. Когда Claude Code, Codex или OpenCode подключены через `https://ruapi.modelseed.dev` (без VPN в РФ):

```mermaid
flowchart LR
    Agent["Claude Code / Codex / OpenCode / DeepSeek"] -->|"ANTHROPIC_BASE_URL / OPENAI_BASE_URL"| Relay["ruapi.modelseed.dev (New API · без VPN)"]
    HUD["Agent HUD (Tauri 2 · RU)"] -->|"GET /api/status + /api/usage/token/"| Relay
    HUD -->|"Живой баланс $ + расход токенов"| Screen["Плавающий HUD у края экрана"]
```

- `ruapi.modelseed.dev/api/status` отдаёт `system_name: "modelseed"`, `quota_per_unit: 500000`, `quota_display_type: "USD"` — **100% нативная совместимость** с парсером Agent HUD.
- Никаких ручных костылей: баланс, суточный расход и сравнение стоимости по моделям подтягиваются автоматически.
- Если нужен полностью оффлайн-контур — поддерживается пресет `--provider ollama`.

---

## Быстрый старт на Windows / macOS / Linux (0 внешних зависимостей)

```bash
git clone https://github.com/uniteonline/agent-hud-ru.git
cd agent-hud-ru

# 1) Диагностика локальных агентов и проверка /api/status + /api/pricing для Agent HUD
node bin/agent-hud-ru.mjs doctor

# 2) Показать готовые конфиги для Claude Code, Codex и PowerShell
node bin/agent-hud-ru.mjs config --provider modelseed

# 3) Или сразу прописать API-шлюз в ~/.claude/settings.json
node bin/agent-hud-ru.mjs config --apply-claude --api-key sk-ВАШ-КЛЮЧ
```

На Windows можно просто дважды кликнуть по **`install-agent-hud-ru.bat`** (выставит UTF-8 и прогонит диагностику).

Установить сам десктопный Agent HUD одной командой:

```bash
npx @agenthud/install
```

---

## Тестирование (чистый `node:test`, 0 зависимостей)

```bash
npm test
npm run relay-check
```

Лицензия: **MIT** (независимый открытый компаньон; оригинальный `jazzenchen/agent-hud-open` распространяется под лицензией Apache-2.0).
