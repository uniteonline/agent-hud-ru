@echo off
chcp 65001 >nul
setlocal
echo ============================================================
echo   agent-hud-ru :: Быстрая настройка Agent HUD под Windows
echo ============================================================
where node >nul 2>&1
if %errorlevel% neq 0 (
  echo [ОШИБКА] Не найден Node.js 18+. Скачайте с https://nodejs.org/
  pause
  exit /b 1
)
node "%~dp0bin\agent-hud-ru.mjs" doctor
echo.
echo Чтобы установить десктопный Agent HUD одной командой, выполните:
echo   npx @agenthud/install
echo.
echo Чтобы сразу прописать API без VPN в Claude Code:
echo   node "%~dp0bin\agent-hud-ru.mjs" config --apply-claude --api-key sk-ВАШ-КЛЮЧ
echo.
pause
