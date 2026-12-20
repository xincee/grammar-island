const fs = require('node:fs')
const actors = JSON.parse(fs.readFileSync('assets/actors.js', 'utf8').split(/^[^=]*=/)[1])
const css = fs.readFileSync('assets/style.css', 'utf8').split('svg.actor {')[1]
const cards = [
  '梦颖 · 语法讲解',
  '丹妮 · 听力示范',
  '章意 · 错题订正',
  '成斌 · 闯关挑战',
  '俊毅 · 享用小鱼',
  '俊毅 · 答对啦',
]
  .map((name, i) => {
    const art =
      i === 5
        ? actors[4].replaceAll('#s)', '#reward)').replace('id="s"', 'id="reward"')
        : actors[i].replace('tutor1', 'tutor1 speaking').replace('junyi', 'junyi feeding')
    return (
      '<button class="' +
      (i === 5 ? 'rewardArt' : 'mentor') +
      '" onclick="replay(this)">' +
      art +
      '<strong>' +
      name +
      '</strong></button>'
    )
  })
  .join('')
fs.writeFileSync(
  '角色动作预览.html',
  `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>语法岛 · 角色动作预览</title><style>svg.actor {${css}
@media(prefers-reduced-motion:no-preference){.speaking .voice{animation:speakArt .32s infinite}}
body{margin:0;background:linear-gradient(#dcf6ff,#fcf6df);min-height:100vh;color:#153d56;font-family:system-ui,sans-serif}main{max-width:790px;margin:auto;padding:32px 5%}h1{margin-bottom:6px}p{line-height:1.65}section{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin:28px 0}button{cursor:pointer;border:0;color:inherit;border-radius:24px;background:#fff;padding:24px 8px;box-shadow:0 5px 0 #14546b18;font-size:16px}button:hover{background:#fafffb}button svg.actor{width:72%;max-width:152px;margin:0 auto 18px}button:focus-visible{outline:4px solid #10a891}@media(max-width:620px){section{grid-template-columns:repeat(2,1fr)}button{font-size:14px}}@media(prefers-reduced-motion:reduce){p:after{content:" 当前系统已启用减少动画。"}}</style><main><h1>语法岛的伙伴们</h1><p>点击角色重播动作。丹妮的口型为无声演示。</p><section>${cards}</section></main><script>function replay(button){const art=button.querySelector('svg');art.replaceWith(art.cloneNode(true))}</script></html>`,
)
