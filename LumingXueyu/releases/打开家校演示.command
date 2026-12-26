#!/bin/zsh
set -eu
cd "${0:A:h}"
umask 077
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
unset NODE_OPTIONS NODE_PATH MODEL_ENDPOINTS ALIPAY_SANDBOX_CONFIG ADMIN_PASSWORD HOST PORT DATA TEST_PAY DEBUG
if ! node -e 'process.exit(+process.versions.node.split(".")[0]>=24?0:1)'; then
  echo '请先安装 Node.js 24 或更新版本。'
  exit 1
fi
if [[ "${1-}" == "--self-test" ]]; then
  exec node 家校演示/test-demo.mjs --no-screenshots
fi
exec node 家校演示/start.mjs
