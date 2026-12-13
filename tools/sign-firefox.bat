@echo off
chcp 65001 >nul
title Подпись и установка для Firefox
rem Подписывает расширение у Mozilla вашим ключом и открывает его в Firefox для установки.
rem Ключ: https://addons.mozilla.org/developers/addon/api/key/  (Generate new credentials)
cd /d "%~dp0.."

echo Ключи с https://addons.mozilla.org/developers/addon/api/key/
echo (вставка в это окно - правый клик мышью)
echo.
set /p "WEB_EXT_API_KEY=JWT issuer: "
set /p "WEB_EXT_API_SECRET=JWT secret: "
cls

echo [1/3] Сборка ...
node tools\build-firefox.js || goto :fail
echo [2/3] Отправка на подпись в Mozilla (обычно 1-5 минут) ...
if exist signed rmdir /s /q signed
call npx --yes web-ext@8 sign --channel unlisted --source-dir dist\firefox --artifacts-dir signed --approval-timeout 900000 || goto :fail
set "WEB_EXT_API_KEY=" & set "WEB_EXT_API_SECRET="
for %%X in (signed\*.xpi) do copy /Y "%%X" "%USERPROFILE%\Desktop\zayavka-ext.xpi" >nul
echo [3/3] Открываю в Firefox - нажмите "Добавить" ...
start "" "%ProgramFiles%\Mozilla Firefox\firefox.exe" "%USERPROFILE%\Desktop\zayavka-ext.xpi"
echo.
echo Готово. Подписанный файл: Рабочий стол\zayavka-ext.xpi
pause
exit /b 0

:fail
set "WEB_EXT_API_KEY=" & set "WEB_EXT_API_SECRET="
echo.
echo Ошибка - пришлите скриншот этого окна.
pause
exit /b 1
