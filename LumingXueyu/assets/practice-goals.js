// A path is a sequence of real tasks with an explicit learner role. It links
// existing unit content and practice records, without assigning courses or XP.
const PracticeGoals = (() => {
  // Each four-character code is a unit ID followed by the role (0 or 1).
  const paths = {
    primary:[
      ['friends','认识新朋友','打招呼、聊喜好，再分享周末去了哪里。','k011 k030 k070','k01'],
      ['school','校园小帮手','找失物、问位置，帮朋友找回东西。','k010 k020 k040','k02'],
      ['weekend','安排周末','打视频电话、买水果，约好运动项目。','k050 k061 k081','k06']
    ],
    middle:[
      ['class','新学期交朋友','介绍自己、问爱好，一起选社团。','j011 j030 j111','j11'],
      ['school','办好校园小事','问路、找失物、借东西和咨询报名。','j040 j021 j090 j150','j09'],
      ['meet','约朋友出门','电话确认时间、聊行程，讨论去哪里。','j050 j070 j081 j120','j07'],
      ['shop','挑选和分享','采购食材、比较商品、聊礼物和展品。','j061 j100 j130 j140','j10'],
      ['present','准备一次发言','介绍展品、询问报名方式，再交换演讲想法。','j140 j150 j161','j14']
    ],
    senior:[
      ['interview','采访和调研','听校友讲经历、汇报调查结果并提出建议。','s010 s081 s091','s01'],
      ['team','合作办活动','报名志愿工作、商量出游规则、解决布展问题。','s020 s030 s051','s05'],
      ['explain','讲清事情经过','交代先后，依据线索推断，再复盘一场比赛。','s041 s061 s071','s07']
    ],
    adult:[
      ['travel','出国旅行','酒店入住、问路、点餐和客房报修。','a020 a040 a061 a111','a06'],
      ['work','职场沟通','会场签到、打电话、改时间和转达来电。','a011 a051 a070 a131','a07'],
      ['settle','异地生活','聊通勤、看房子，参加一次面试。','a031 a091 a101','a09'],
      ['business','商务往来','整理报销资料、解释涨价、传达会面请求。','a080 a121 a131','a12']
    ],
    spanish:[
      ['meet','开口认识人','介绍姓名、聊家乡、确认见面的地点。','e011 e031 e041','e04'],
      ['travel','自由行','问路、买票、点餐，遇到困难找人帮忙。','e050 e071 e081 e110','e07'],
      ['life','日常采购与邀约','买文具、说去向、约电影和挑衣服。','e021 e061 e090 e121','e09'],
      ['story','和朋友聊近况','聊正在做的事、过去的生活、喜欢的歌和新爱好。','e101 e140 e150 e161','e16'],
      ['help','拜托和建议','请人帮忙、给建议、转达消息，再交代注意事项。','e130 e171 e181 e191 e200','e18']
    ]
  }
  function list(route) {
    return (paths[route]||[]).map(([id,title,desc,keys,mission])=>({id,title,desc,mission,
      items:keys.split(' ').map(k=>({unit:k.slice(0,3),role:Number(k[3])}))}))
  }
  function read(raw,route) {
    try {
      const {v,id,unit,step} = JSON.parse(raw)
      const goal = v===1 && list(route).find(g=>g.id===id)
      if (goal) {
        if (goal.items.some(x=>x.unit===unit) && [0,1,2].includes(step)) return {v,id,unit,step}
        return {v,id}
      }
    } catch {}
    return {v:1,id:''}
  }
  function inspect(goal,scene,words,transfer,select) {
    const items = goal.items.map(({unit,role})=>{
      const roleID = unit+'-'+role, pair = [unit+'-0',unit+'-1']
      const warm = select(unit)
      const practiced = warm.filter(t=>words.cards[t.key]?.stage>0).length
      const played = !!scene.complete[roleID]
      const applied = pair.filter(key=>transfer.cards[key]?.stage>0).length
      const passed = [practiced===warm.length && warm.length>0,played,applied===2]
      const next = passed.indexOf(false)
      const started = !!scene.runs[roleID] || !!words.warmups?.[unit] || !!transfer.runs[unit] ||
        pair.some(k=>transfer.cards[k]) || warm.some(t=>words.cards[t.key]) || played
      return {unit,role,roleID,practiced,warm,played,applied,passed,next,started,done:next===-1}
    })
    const count = items.filter(x=>x.done).length
    const current = items.find(x=>!x.done)
    return {...goal,items,count,current,done:count===items.length}
  }
  return {list,read,inspect}
})()
if (typeof module !== 'undefined') module.exports = PracticeGoals
