@echo off
chcp 65001 >NUL
setlocal
cd /d "%~dp0"
title Birthday Kingdom

where node >NUL 2>NUL
if errorlevel 1 (
  echo [错误] 未找到 Node.js。请先安装 Node.js 20.19+：https://nodejs.org/
  pause
  exit /b 1
)
where npm >NUL 2>NUL
if errorlevel 1 (
  echo [错误] 未找到 npm。请重新安装 Node.js。
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo [1/2] 首次启动：正在安装依赖...
  call npm install
  if errorlevel 1 (
    echo [错误] 依赖安装失败，请检查网络或使用 npm 镜像。
    pause
    exit /b 1
  )
)

if not exist "dist\index.html" (
  echo [2/2] 正在构建生日王国...
  call npm run build
  if errorlevel 1 (
    echo [错误] 构建失败。
    pause
    exit /b 1
  )
)

rem 复用同一个地址，浏览器存档（照片 / 心愿 / 进度）才能保留
node -e "fetch('http://127.0.0.1:5188/',{signal:AbortSignal.timeout(1200)}).then(r=>r.text()).then(s=>{if(s!==require('node:fs').readFileSync('dist/index.html','utf8'))process.exitCode=1}).catch(()=>process.exitCode=1)"
if not errorlevel 1 (
  start "" "http://127.0.0.1:5188/"
  exit /b 0
)

echo.
echo 生日王国已启动：http://127.0.0.1:5188/
echo 请保持此窗口开启；按 Ctrl+C 停止服务。
echo.
node node_modules\vite\bin\vite.js preview --host 127.0.0.1 --port 5188 --strictPort --open
if errorlevel 1 (
  echo.
  echo [提示] 如果提示端口被占用，请关闭旧的“生日王国”窗口后重试。
  pause
)
