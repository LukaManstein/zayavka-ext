@echo off
chcp 65001 >nul
rem Установщик расширения «Заявка → буфер обмена» с автообновлением с GitHub
set "DST=%LOCALAPPDATA%\zayavka-ext"
if not exist "%DST%" mkdir "%DST%"
for %%F in (manifest.json content.js background.js update.ps1 update.vbs install.bat README.md) do copy /Y "%~dp0%%F" "%DST%\" >nul
schtasks /create /tn "ZayavkaExtUpdate" /sc hourly /tr "wscript.exe \"%DST%\update.vbs\"" /f >nul
echo %DST%| clip
echo.
echo Файлы расширения скопированы в: %DST%
echo Автообновление включено: раз в час проверяется GitHub.
echo Путь к папке уже в буфере обмена.
echo.
echo Сейчас откроется страница расширений Chrome:
echo   1. Справа вверху включите "Режим разработчика"
echo   2. Нажмите "Загрузить распакованное расширение"
echo   3. В адресной строке окна нажмите Ctrl+V, Enter, затем "Выбор папки"
echo.
start chrome "chrome://extensions"
pause
