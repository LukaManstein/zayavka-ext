@echo off
chcp 65001 >nul
rem Установщик расширения «Заявка → буфер обмена»
set "DST=%LOCALAPPDATA%\zayavka-ext"
if not exist "%DST%" mkdir "%DST%"
copy /Y "%~dp0manifest.json" "%DST%\" >nul
copy /Y "%~dp0content.js" "%DST%\" >nul
echo %DST%| clip
echo.
echo Файлы расширения скопированы в: %DST%
echo Этот путь уже в буфере обмена.
echo.
echo Сейчас откроется страница расширений Chrome:
echo   1. Справа вверху включите "Режим разработчика"
echo   2. Нажмите "Загрузить распакованное расширение"
echo   3. В адресной строке окна нажмите Ctrl+V, Enter, затем "Выбор папки"
echo.
echo При обновлении: запустите install.bat снова и нажмите кнопку обновления
echo (круглая стрелка) на карточке расширения.
echo.
start chrome "chrome://extensions"
pause
