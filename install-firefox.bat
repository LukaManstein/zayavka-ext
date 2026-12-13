@echo off
chcp 65001 >nul
title Установка для Firefox: Заявка - буфер обмена
rem Скачивает подписанную Mozilla версию расширения и открывает её в Firefox.
rem Дальше Firefox обновляет расширение сам.

set "URL=https://github.com/LukaManstein/zayavka-ext/releases/download/firefox/zayavka-ext.xpi"
set "XPI=%TEMP%\zayavka-ext.xpi"

set "FF="
if exist "%ProgramFiles%\Mozilla Firefox\firefox.exe" set "FF=%ProgramFiles%\Mozilla Firefox\firefox.exe"
if not defined FF if exist "%ProgramFiles(x86)%\Mozilla Firefox\firefox.exe" set "FF=%ProgramFiles(x86)%\Mozilla Firefox\firefox.exe"
if not defined FF if exist "%LOCALAPPDATA%\Mozilla Firefox\firefox.exe" set "FF=%LOCALAPPDATA%\Mozilla Firefox\firefox.exe"
if not defined FF (
  echo Firefox не найден на этом компьютере.
  pause
  exit /b 1
)

echo Скачиваю расширение ...
powershell -NoProfile -Command "[Net.ServicePointManager]::SecurityProtocol='Tls12'; try { Invoke-WebRequest '%URL%' -OutFile '%XPI%' -UseBasicParsing; exit 0 } catch { exit 1 }"
if errorlevel 1 (
  echo.
  echo Не удалось скачать расширение.
  echo Скорее всего версия для Firefox ещё не подписана у Mozilla - см. README, раздел "Firefox".
  pause
  exit /b 1
)

echo Открываю в Firefox ...
start "" "%FF%" "%XPI%"
echo.
echo В Firefox появится окно "Добавить Заявка - буфер обмена?" - нажмите "Добавить".
echo Если Firefox спросит про доступ к сайтам - разрешите.
echo.
pause
