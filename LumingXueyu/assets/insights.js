const TrendKit=(()=>{
  const groups=[
    ['参与和作业',['newStudents','firstAnswers','firstRight','corrections','realGames','practiceGames','cancelledGames']],
    ['审核和举报',['drafts','published','returned','received','closed']],
    ['订单和退款',['net','paid','refunded','payments','refunds']],
    ['模型服务',['modelCalls','modelOk','modelFailed','modelUnclear']],
  ]
  const labels={
    newStudents:'新增学生',firstAnswers:'作业首次作答',firstRight:'首次答对',corrections:'订正通过',
    realGames:'真人完赛',practiceGames:'虚拟练习完赛',cancelledGames:'取消对局',drafts:'提交课程稿件',
    published:'发布课程',returned:'退回课程',received:'收到举报',closed:'处理举报',
    payments:'付款笔数',refunds:'退款笔数',net:'净额',paid:'收款',refunded:'退款',
    modelCalls:'模型尝试',modelOk:'成功返回',modelFailed:'调用失败',modelUnclear:'尚未确认',
  }
  const currency=k=>['paid','refunded','net'].includes(k)
  const channel=m=>({local:'本地模拟',sandbox:'沙箱',off:'支付关闭'}[m]||'')
  const format=(k,n)=>currency(k)?(n<0?'−':'')+'¥'+(Math.abs(n)/100).toFixed(2):n.toLocaleString('zh-CN')
  const has=(row,k)=>Number.isSafeInteger(row[k])
  function delta(k,t,p){
    const v=t-p
    if(!v)return '与前期持平'
    return (v>0?'比前期多 ':'比前期少 ')+format(k,Math.abs(v))
  }
  function csv(data){
    const keys=Object.keys(labels).filter(k=>has(data.current,k))
    const names=keys.map(k=>currency(k)?channel(data.channel)+labels[k]+'分':labels[k])
    if(!keys.length||data.series.length!==data.span)throw Error('没有可导出的日期')
    const lines=data.series.map(r=>{
      if(!/^\d{4}-\d{2}-\d{2}$/.test(r.day)||keys.some(k=>!has(r,k)))throw Error('报表数据格式不完整')
      return [r.day,...keys.map(k=>r[k])].join(',')
    })
    return '\uFEFF日期,'+names.join(',')+'\r\n'+lines.join('\r\n')
  }
  return {groups,labels,format,currency,channel,delta,has,csv}
})()
if(typeof module!=='undefined')module.exports=TrendKit
function reportEvent(status){
  const area=$('#report-status')
  if(!area)return
  area.textContent=({saved:'文件已保存。',cancelled:'已取消保存。',sent:'已提交给浏览器下载。',busy:'请先完成上一次导出。',invalid:'数据格式不合适，未导出。'})[status]||'没有保存成功，请检查存储位置后再试。'
}
function exportAggregate(csv,name){
  if(window.IslandPortfolio){
    if(!IslandPortfolio.saveReport)return notice('请更新 Android 体验版后导出。')
    const area=$('#report-status')
    if(area)area.textContent='请在系统窗口选择保存位置。'
    return IslandPortfolio.saveReport(csv)
  }
  const a=document.createElement('a')
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  a.download=name
  a.href=url
  try{a.click();reportEvent('sent')}finally{setTimeout(()=>URL.revokeObjectURL(url),15000)}
}
function trendChart(rows,key){
  const values=rows.map(r=>r[key])
  const low=Math.min(0,...values),high=Math.max(0,...values)
  const empty=low===high
  const y=v=>empty?115:12+112*(high-v)/(high-low),zero=y(0)
  const step=600/rows.length
  const bars=values.map((v,i)=>{
    const below=v<0
    const top=v?Math.min(zero,y(v)):zero-1
    return '<rect x="'+(i*step+step*.15)+'" width="'+step*.7+'" y="'+top+'" height="'+Math.max(2,Math.abs(y(v)-zero))+
      '" rx="'+Math.min(step*.12,5)+'" fill="'+(v?(below?'#be5b33':'#168878'):'#b4c9ca')+'"><title>'+
      rows[i].day+' · '+TrendKit.format(key,v)+'</title></rect>'
  }).join('')
  const minDate=rows[0].day.slice(5),maxDate=rows.at(-1).day.slice(5)
  const summary=empty?'此期间每天均为零。':'单日最高 '+TrendKit.format(key,Math.max(...values))+' · 最低 '+TrendKit.format(key,Math.min(...values))
  return '<div class="trend-graph"><svg viewBox="0 0 600 138" preserveAspectRatio="none" role="img" aria-label="'+
     esc(TrendKit.labels[key]+'。'+summary)+'"><path d="M0 12H600 M0 68H600 M0 124H600" stroke="#e5eeed" stroke-dasharray="5 7"/>'+
     '<path d="M0 '+zero+'H600" stroke="#839fa3"/>'+bars+'</svg><div><span>'+minDate+'</span><span>'+maxDate+'</span></div></div>'+
     '<div class="trend-inspect"><label for="trend-day">按日查看</label><output id="trend-point" for="trend-day"></output></div>'+
     '<input type="range" id="trend-day" min="0" max="'+(rows.length-1)+'" value="'+(rows.length-1)+'" step="1">'+
     '<small>'+summary+'</small>'
}
let trendRequest=0
async function trendsView(span=7,wanted){
  const ticket=++trendRequest, origin=$('#island-dialog-title'), owner=storageKey(), session=sessionKey
  const allowed=()=>owner===storageKey()&&sessionKey===session&&sessionCurrent()
  const current=()=>ticket===trendRequest&&(!origin||origin.isConnected)&&allowed()
  let report
  try{report=await call('trends',{days:span})}
  catch(error){if(current())notice(error.message);return}
  if(!current())return
  const {current:now,prior,backlog:b,series}=report
  const {groups,labels,format,channel,has,delta}=TrendKit
  const available=groups.map(([name,fields])=>[name,fields.filter(k=>has(now,k))]).filter(([,fields])=>fields.length)
  if(!available.length)return notice('没有可看的指标')
  let group=available.find(([,keys])=>keys.includes(wanted))||available[0]
  let key=group[1].includes(wanted)?wanted:group[1][0],offset=0
  const options=available.map(([title,fields])=>'<optgroup label="'+title+'">'+fields.map(k=>
    '<option value="'+k+'" '+(k===key?'selected':'')+'>'+labels[k]+'</option>').join('')+'</optgroup>').join('')
  const range=[7,30,90].map(n=>'<button data-days="'+n+'" aria-pressed="'+(n===span)+'">'+n+' 天</button>').join('')
  const links=[]
  if('pendingLessons' in b)links.push(['课程待审',b.pendingLessons,'超过 48 小时 '+b.oldLessons,'contentPanel()'])
  if('openReports' in b)links.push(['举报待处理',b.openReports,'超过 24 小时 '+b.oldReports,'casesPanel()'])
  if('pendingRefunds' in b)links.push(['退款待审核',b.pendingRefunds,'处理中 '+b.processingRefunds+' · 需核对 '+b.attentionRefunds,'refundList()'])
  if('expiringSchools' in b)links.push(['学校授权将到期',b.expiringSchools,'含今天在内的 7 天','schoolList()'])
  const channels=report.channel?' · '+channel(report.channel):''
  box('经营趋势','<div class="trends"><div class="trend-top"><div><b>最近 '+span+' 个完整日</b>'+
    '<small>'+report.start+' 至 '+report.end+' · 北京时间'+channels+'</small></div><div class="trend-period">'+range+'</div></div>'+
    '<div class="trend-layout"><section class="trend-overview"><label for="trend-field">查看指标</label><select id="trend-field">'+options+'</select>'+
    '<div class="trend-values" aria-live="polite"></div><div class="trend-plot"></div><div class="trend-tiles"></div></section>'+
    '<aside class="trend-tasks"><h3>当前待办</h3>'+links.map(([name,n,note,action])=>
      '<button onclick="'+action+'"><span>'+name+'<small>'+note+'</small></span><b>'+n+'</b>'+icon('next')+'</button>').join('')+
    '<div class="trend-glance"></div></aside></div><section class="trend-days"><div class="trend-top"><b>逐日明细</b><button class="soft" id="trend-export">导出全部指标 CSV</button></div>'+
    '<small id="report-status" role="status">按所选期间导出，不含今天。金额单位为分。</small><div class="trend-table"></div>'+
    '<div class="trend-pager"><button class="soft">上一页</button><small></small><button class="soft">下一页</button></div></section>'+
    '<details class="trend-terms"><summary>这些数字如何计算？</summary>'+
    '<p>上方总计与紧邻的相同天数比较。今天单列到当前时间。空白日计零，未收集的历史无法补回。</p>'+
    (has(now,'newStudents')?'<p>新增学生按当前仍是学生的账号注册日期统计。作业以服务端收到的首次答案和正确订正计数。真人完赛包括好友场次，按开局日归类，排除未完成和已取消的局。记录删除后部分历史汇总会变化。</p>':'')+
    (has(now,'drafts')?'<p>课程按提交、发布和退回操作分别计次，旧版本没有记录的操作不计入。待审只统计每课最新稿。</p>':'')+
    (has(now,'net')?'<p>只看当前支付通道，按账本入账日统计。净额等于收款减退款，可能为负。测试流水不代表实际营收。</p>':'')+
    (has(now,'modelCalls')?'<p>模型按实际尝试计次，切换备用模型会增加次数。成功返回指服务响应，不代表学员已阅读。</p>':'')+
    '</details>'+btn('回到工作台','panel()','link')+'</div>')
  dlg.classList.add('admin-main')
  const root=$('.trends'), select=$('#trend-field')
  const live=()=>root.isConnected&&allowed()
  const columns=()=>group[1]
  function detail(){
    const rows=series.slice().reverse().slice(offset,offset+10)
    $('.trend-table').innerHTML='<table><thead><tr><th scope="col">日期</th><th scope="col">'+labels[key]+'</th></tr></thead><tbody>'+
      rows.map(r=>'<tr><th scope="row">'+r.day+'</th><td>'+format(key,r[key])+'</td></tr>').join('')+'</tbody></table>'
    const pager=$('.trend-pager'), [prev,next]=pager.querySelectorAll('button')
    prev.disabled=offset===0
    next.disabled=offset+10>=span
    prev.onclick=()=>{offset=Math.max(0,offset-10);detail()}
    next.onclick=()=>{if(!next.disabled)offset+=10;detail()}
    pager.querySelector('small').textContent=(1+offset/10)+' / '+Math.ceil(span/10)
    pager.hidden=span<=10
  }
  function draw(){
    group=available.find(([,fields])=>fields.includes(key))||available[0]
    $('.trend-values').innerHTML='<div><strong>'+format(key,now[key])+'</strong><span>'+delta(key,now[key],prior[key])+'</span></div>'+
      '<small>前期 '+format(key,prior[key])+' · 今天 '+format(key,report.now[key])+'（未完）</small>'
    $('.trend-plot').innerHTML=trendChart(series,key)
    const range=$('#trend-day'), chart=$('.trend-graph svg'), bars=chart.querySelectorAll('rect')
    function focusDay(){
      const n=range.valueAsNumber
      const text=series[n].day+' · '+format(key,series[n][key])
      range.setAttribute('aria-valuetext',text)
      $('#trend-point').textContent=text
      bars.forEach((v,i)=>v.classList.toggle('trend-chosen',n===i))
    }
    range.oninput=focusDay
    chart.onclick=event=>{
      const rect=chart.getBoundingClientRect()
      range.value=Math.min(series.length-1,Math.max(0,Math.floor((event.clientX-rect.left)/rect.width*series.length)))
      focusDay()
    }
    focusDay()
    $('.trend-tiles').innerHTML=columns().map(k=>'<button data-trend="'+k+'" aria-pressed="'+(k===key)+'"><small>'+labels[k]+
      '</small><b>'+format(k,now[k])+'</b></button>').join('')
    root.querySelectorAll('[data-trend]').forEach(btn=>btn.onclick=()=>{
      key=select.value=btn.dataset.trend
      offset=0;draw()
      root.querySelector('[data-trend="'+key+'"]').focus({preventScroll:true})
    })
    const rate=(n,total)=>total===0?'—':(100*n/total).toFixed(1)+'%'
    const rates=[]
    if(has(now,'firstRight'))rates.push(['作业首次答对率',rate(now.firstRight,now.firstAnswers)])
    if(has(now,'modelOk'))rates.push(['模型返回成功率',rate(now.modelOk,now.modelCalls)])
    if(has(now,'payments'))rates.push(['付款笔均金额',now.payments?format('paid',Math.round(now.paid/now.payments)):'—'])
    $('.trend-glance').innerHTML=rates.length?'<h3>同期表现</h3>'+rates.map(([t,value])=>'<p>'+t+' <b>'+value+'</b></p>').join('')+'<small>没有样本时显示 —</small>':''
    detail()
  }
  select.onchange=()=>{key=select.value;offset=0;draw()}
  root.querySelectorAll('[data-days]').forEach(b=>b.onclick=()=>{if(live())trendsView(Number(b.dataset.days),key)})
  $('#trend-export').onclick=()=>{
    if(!live())return
    try{exportAggregate(TrendKit.csv(report),'Luming-'+(report.channel||'staff')+'-'+report.start+'-'+report.end+'.csv')}
    catch(e){notice(e.message)}
  }
  draw()
}
