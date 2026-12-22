@echo off
chcp 65001 >nul
title World Football Manager - sala local
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Para jogar em varios aparelhos, este computador precisa do programa gratuito Node.js.
  echo  Instalando agora, isso so acontece uma vez...
  echo.
  winget install -e --id OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
  set "PATH=%PATH%;%ProgramFiles%\nodejs"
)
where node >nul 2>nul
if errorlevel 1 (
  if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%PATH%;%ProgramFiles%\nodejs"
)
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Nao deu para instalar o Node.js sozinho. Baixe em https://nodejs.org e abra este arquivo de novo.
  echo  Sem ele, o jogo normal continua funcionando: abra o arquivo index.html
  echo.
  pause
  exit /b 1
)
start "" cmd /c "timeout /t 2 /nobreak >nul & start http://localhost:8123/?amigos=1"
node servidor\servidor.js 8123
pause
