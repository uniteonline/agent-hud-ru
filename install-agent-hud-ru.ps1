$OutputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Write-Host "=== agent-hud-ru :: Диагностика и настройка Agent HUD (Windows / RU) ===" -ForegroundColor Cyan
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error "Требуется Node.js 18+. Установите с https://nodejs.org/"
  exit 1
}

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
node "$root\bin\agent-hud-ru.mjs" doctor

Write-Host "`nДля установки десктопного Agent HUD:" -ForegroundColor Green
Write-Host "  npx @agenthud/install"
Write-Host "`nДля генерации конфигов Claude Code / Codex / PowerShell:" -ForegroundColor Green
Write-Host "  node `"$root\bin\agent-hud-ru.mjs`" config --provider modelseed"
