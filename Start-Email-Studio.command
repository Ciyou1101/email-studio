#!/bin/bash
set -euo pipefail
cd -P "$(dirname "${BASH_SOURCE[0]}")"
finish() {
  studio_exit_status=$?
  if [ "$studio_exit_status" -ne 0 ]; then
    printf '\n启动未完成 / Startup did not complete.\n请查看上方提示；无需删除草稿或清除浏览器数据。\nReview the message above; do not clear browser data.\n'
    read -r -p '按回车关闭 / Press Return to close. ' studio_answer || true
  fi
}
trap finish EXIT
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  printf '请先安装 Node.js，然后重新运行。 / Install Node.js, then run this again.\nhttps://nodejs.org/en/download\n'
  exit 1
fi
node -e 'const [major,minor]=process.versions.node.split(".").map(Number);if(major<22||major===22&&minor<12){console.error("需要 Node.js 22.12 或更新版本 / Node.js 22.12+ required");process.exit(1)}'
studio_lock_hash=$(node -e 'const fs=require("node:fs"),c=require("node:crypto");console.log(c.createHash("sha256").update(fs.readFileSync("package-lock.json")).digest("hex"))')
if [ ! -f node_modules/.studio-lock-hash ] || [ "$(cat node_modules/.studio-lock-hash 2>/dev/null || true)" != "$studio_lock_hash" ]; then
  printf '正在安装项目依赖，首次启动需要网络。 / Installing dependencies; first launch needs network access.\n'
  npm ci --no-audit --no-fund
  printf '%s' "$studio_lock_hash" > node_modules/.studio-lock-hash
fi
printf '\n正在打开完整应用。请保持此终端窗口开启。\nOpening the complete application. Keep this terminal window open.\n'
npm run dev -- --open
