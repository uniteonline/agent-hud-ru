# `agent-hud-ru` — Русскоязычный MIT-компаньон и автонастройка релеев для Agent HUD

[![License: MIT](https://img.shields.io/badge/License-MIT-b4e348.svg)](LICENSE)
[![Node.js 18+ Zero Deps](https://img.shields.io/badge/Node.js-18%2B%200%20deps-38bdf8.svg)](package.json)
[![Upstream: jazzenchen/agent-hud-open](https://img.shields.io/badge/Upstream-jazzenchen%2Fagent--hud--open%20(Apache--2.0)-a78bfa.svg)](https://github.com/jazzenchen/agent-hud-open)

> **Русскоязычный zero-dependency MIT-набор для [Agent HUD](https://github.com/jazzenchen/agent-hud-open)** — популярного десктопного HUD-монитора квот, расхода токенов, стоимости и живых сессий для **Claude Code, OpenAI Codex, Antigravity, Cursor, DeepSeek Harness, OpenCode и ещё 23+ ИИ-агентов**.
>
> **Русский интерфейс для upstream:** наша полная русская локализация (`ru.json` на 2 214 строк + правильные русские склонения CLDR + `README.ru.md` + фикс переполнения массива `EXTRA` в `agent-hud-l10n`) отправлена в официальный репозиторий `jazzenchen/agent-hud-open` ([PR #346](https://github.com/jazzenchen/agent-hud-open/pull/346) и [PR #347](https://github.com/jazzenchen/agent-hud-open/pull/347)) и доступна в форке [`uniteonline/agent-hud-open`](https://github.com/uniteonline/agent-hud-open).
> **Подробный гайд на русском (мониторинг квот, настройка без VPN и живой баланс в HUD):** [Agent HUD на русском →](https://modelseed.dev/blog/agent-hud-na-russkom-monitoring-claude-code-codex/?utm_source=github&utm_medium=readme&utm_campaign=agent-hud-ru)
> **API без VPN в РФ (Claude Sonnet 5.6 / Opus 5.6 / GPT-6.2 / DeepSeek V4.1 · СБП):** [Получить 200+ бесплатных тест-кредитов Modelseed →](https://console.modelseed.dev/sign-up?tool=agent-hud-ru&utm_source=github&utm_medium=readme&utm_campaign=agent-hud-ru)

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
