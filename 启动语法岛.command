#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
umask 077
if ! node -e 'process.exit(Number(process.versions.node.split(".")[0])>=24?0:1)' ; then
 echo '请先安装 Node.js 24 或更高版本'
 exit 1
fi
unset MODEL_ENDPOINTS ALIPAY_SANDBOX_CONFIG ADMIN_PASSWORD HOST PORT DATA
exec node local-preview.mjs
