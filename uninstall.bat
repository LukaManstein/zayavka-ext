@echo off
chcp 65001 >nul
title Удаление: Заявка - буфер обмена
echo Отключаю автообновление ...
schtasks /delete /tn "ZayavkaExtUpdate" /f >nul 2>&1
echo.
echo Готово. Теперь удалите само расширение в браузере:
echo   chrome://extensions  -  карточка "Заявка - буфер обмена"  -  "Удалить"
echo После этого можно удалить папку %LOCALAPPDATA%\zayavka-ext
echo.
pause
