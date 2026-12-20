#!/usr/bin/env bash
# Disposable, independent Compose project. Use only an already cached base image.
set -euo pipefail
cd "$(dirname "$0")"
unset MODEL_ENDPOINTS ALIPAY_SANDBOX_CONFIG COMPOSE_FILE COMPOSE_PROFILES
export MODEL_ENDPOINTS='' TEST_PAY=1 BUILD_TARGET=local LOCAL_PORT=0
export ADMIN_PASSWORD="$(openssl rand -hex 20)"
export COMPOSE_PROJECT_NAME="grammar-qa-$(openssl rand -hex 6)"
docker image inspect node:24-bookworm-slim >/dev/null || { echo '需要本机预先缓存 node:24-bookworm-slim 镜像'; exit 1; }
qa_compose(){ docker compose --env-file /dev/null -f compose.yaml -p "$COMPOSE_PROJECT_NAME" "$@"; }
qa_compose config --quiet
trap 'qa_compose down -v --rmi local >/dev/null' EXIT
qa_compose up --build -d --pull never
qa_wait(){
 local attempt
 for attempt in {1..40}; do
  HOST_ADDRESS="$(qa_compose port island 4188 2>/dev/null || true)"
  if [[ "$HOST_ADDRESS" =~ ^127\.0\.0\.1:[0-9]+$ ]] && curl -fsS --max-time 2 "http://$HOST_ADDRESS/health" >/dev/null 2>&1; then
   export QA_ORIGIN="http://$HOST_ADDRESS"
   return 0
  fi
  sleep 1
 done
 echo '容器未就绪'; return 1
}
qa_wait
qa_compose exec -T island node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
assert.notEqual(process.getuid(),0)
for(const name of ['tools','local-admin.txt','.env','node_modules'])assert(!existsSync(name))
console.log('PASS unprivileged local image and minimal contents')
JS
for asset in index.html app.js weekly.js basics.js curriculum.js academy.js 100.mp4 a0_100.m4a finance.js workshop.js cloud.js portal.js crew.js ink.js write-stage.js arena-guard.js cove.js cove-play.js cove-art.js postcard.js cove.css operations.js; do
 curl -fsS "$QA_ORIGIN/$asset" | cmp - "assets/$asset"
done
echo 'PASS container serves matching media, course, account, crew and local writing files'
qa_identity(){
 node --input-type=module <<'JS'
import assert from 'node:assert/strict'
const origin=process.env.QA_ORIGIN
const call=async (op,p={},token='')=>{
 const r=await fetch(origin+'/api',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({op,...p})})
 assert.equal(r.status,200,op)
 return r.json()
}
const admin=await call('login',{login:'admin',password:process.env.ADMIN_PASSWORD})
if(process.env.QA_STEP==='create'){
 await call('notice',{text:'容器重启测试'},admin.token)
 const student=await call('register',{role:'student',minor:true,accept:true,login:'testing_only',password:process.env.ADMIN_PASSWORD})
 assert.deepEqual((await call('crewInbox',{},student.token)).items,[])
 assert.deepEqual((await call('portfolio',{},student.token)).groups,[])
 const drill=await call('runDrill',{},admin.token)
 assert.equal(drill.last.ok,true)
 assert.equal(drill.last.totals.accounts,2)
 console.log('PASS administrator, student, crew, profile and disposable restore rehearsal in read-only service container')
}else{
 assert.equal((await call('me',{},admin.token)).notice,'容器重启测试')
 assert.equal((await call('drillStatus',{},admin.token)).last.ok,true)
 const s=await call('login',{login:'testing_only',password:process.env.ADMIN_PASSWORD})
 assert.equal(s.user.role,'student')
 assert.equal((await call('me',{},s.token)).paymentMode,'local')
 console.log('PASS retained student and notice after container restart, local payments only')
}
JS
}
export QA_STEP=create
qa_identity
qa_compose restart island
qa_wait
export QA_STEP=check
qa_identity
