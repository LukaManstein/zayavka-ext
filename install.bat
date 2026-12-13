@echo off
chcp 65001 >nul
title Установка: Заявка - буфер обмена
rem Установщик расширения «Заявка → буфер обмена» с автообновлением с GitHub

set "DST=%LOCALAPPDATA%\zayavka-ext"
if not exist "%~dp0manifest.json" (
  echo Не найдены файлы расширения рядом с install.bat.
  echo Сначала распакуйте ZIP-архив целиком, потом запустите install.bat из распакованной папки.
  pause
  exit /b 1
)

echo [1/3] Копирую файлы в %DST% ...
if not exist "%DST%" mkdir "%DST%"
for %%F in (manifest.json content.js background.js update.ps1 update.vbs install.bat uninstall.bat README.md) do (
  if exist "%~dp0%%F" copy /Y "%~dp0%%F" "%DST%\" >nul
)

echo [2/3] Включаю автообновление (раз в час) и проверяю новую версию ...
schtasks /create /tn "ZayavkaExtUpdate" /sc hourly /tr "wscript.exe \"%DST%\update.vbs\"" /f >nul
powershell -NoProfile -ExecutionPolicy Bypass -File "%DST%\update.ps1"

echo [3/3] Открываю страницу расширений браузера ...
echo %DST%| clip
set "BR="
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BR=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined BR if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BR=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
if not defined BR if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" set "BR=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
if defined BR (
  start "" "%BR%" "chrome://extensions"
) else (
  start "" msedge "edge://extensions"
)

echo.
echo ================================================================
echo  Осталось 3 клика в браузере:
echo    1. Справа вверху включите "Режим разработчика"
echo    2. Нажмите "Загрузить распакованное расширение"
echo    3. В окне выбора папки нажмите Ctrl+V, Enter, затем "Выбор папки"
echo.
echo  Путь к папке уже скопирован:  %DST%
echo  Если расширение уже было установлено, ничего делать не нужно.
echo ================================================================
echo.
pause
