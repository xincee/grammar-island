// Optional section of a guest export. Only fixed notebook names, curriculum
// IDs, bookmarks, progress and one goal ID per route can cross this boundary.
// Never serialize a raw storage key, unfinished round, free text or recording.
const PracticeArchive = (() => {
  const slots = new Map()
  for (const [path,age] of [['primary',0],['middle',1],['senior',1],['adult',2],['spanish',1],['spanish',2]])
    for (const name of ['goals','scenes','words','transfer','listen','missions','pocket','field','pairs','voicebox'])
      slots.set(name+'-'+path+'-'+age,{name,path})
  const cache = new Map()
  function content(path) {
    if (cache.has(path)) return cache.get(path)
    const units = (typeof unitData==='undefined'?require('./unit-data.js'):unitData).filter(u=>u.path===path)
    const lib = typeof SceneBook==='undefined' ? require('./scene-book.js') : SceneBook
    const study = typeof SceneStudy==='undefined' ? require('./scene-study.js') : SceneStudy
    const books = units.map(lib.script)
    const source = {units,books,study}
    cache.set(path,source)
    return source
  }
  const nonempty = data=>data.stars?.length || Object.keys(data.cards||{}).length || Object.keys(data.complete||{}).length
  function project({name,path},raw) {
    if (!raw) return
    if (name==='goals') {
      const goals = typeof PracticeGoals==='undefined'?require('./practice-goals.js'):PracticeGoals
      const value = goals.read(raw,path)
      return value.id?{v:1,id:value.id}:undefined
    }
    if (name==='pocket') {
      const lib = typeof PocketBook==='undefined'?require('./pocket-book.js'):PocketBook
      const item = lib.read(raw)
      return item.stars.length ? item : undefined
    }
    if (name==='missions') {
      const lib = typeof MissionBook==='undefined'?require('./mission-book.js'):MissionBook
      const logic = typeof MissionStudy==='undefined'?require('./mission-study.js'):MissionStudy
      const {complete,cards} = logic.read(raw,lib.list(path))
      if (Object.keys(complete).length) return Object.keys(cards).length?{v:1,complete,cards}:{v:1,complete}
      return
    }
    const source = content(path)
    const {books,units,study} = source
    if (name==='voicebox') {
      const lib=typeof VoiceBook==='undefined'?require('./voice-book.js'):VoiceBook
      const logic=typeof VoiceStudy==='undefined'?require('./voice-study.js'):VoiceStudy
      const {cards}=logic.read(raw,lib.list(units))
      return nonempty({cards})?{v:1,cards}:undefined
    }
    if (name==='pairs') {
      const lib=typeof PairBook==='undefined'?require('./pair-book.js'):PairBook
      const logic=typeof PairStudy==='undefined'?require('./pair-study.js'):PairStudy
      const {cards}=logic.read(raw,new Map(lib.list(units).map(t=>[t.id,t])))
      return nonempty({cards})?{v:1,cards}:undefined
    }
    if (name==='field') {
      const lib = typeof FieldBook==='undefined'?require('./field-book.js'):FieldBook
      const logic = typeof FieldStudy==='undefined'?require('./field-study.js'):FieldStudy
      const {cards,stars}=logic.read(raw,lib.list(units))
      return nonempty({cards,stars})?{v:1,cards,stars}:undefined
    }
    let value
    if (name==='scenes') {
      const {cards,stars,complete} = study.parse(raw,books)
      value = {v:1,cards,stars,complete}
    }
    if (name==='words') {
      const lib = typeof WordCards==='undefined'?require('./word-cards.js'):WordCards
      const read = typeof ReadLines==='undefined'?require('./reader-data.js'):ReadLines
      source.words ||= units.flatMap((u,i)=>lib.collect(u,books[i],read))
      const {cards,stars} = lib.parse(raw,source.words,'',study)
      value = {v:1,cards,stars}
    }
    if (name==='transfer') {
      const lib = typeof TransferBook==='undefined'?require('./transfer-book.js'):TransferBook
      const logic = typeof TransferStudy==='undefined'?require('./transfer-study.js'):TransferStudy
      source.transfer ||= new Map(books.flatMap(b=>[lib.make(b,0),lib.make(b,1)]).map(t=>[t.key,t]))
      value = {v:1,cards:logic.parse(raw,source.transfer).cards}
    }
    if (name==='listen') {
      const lib = typeof ListenBook==='undefined'?require('./listen-book.js'):ListenBook
      source.listen ||= new Map(books.flatMap(lib.pair).map(q=>[q.key,q]))
      value = {v:1,cards:lib.parse(raw,source.listen,study).cards}
    }
    if (value && nonempty(value)) return value
  }
  function capture(store,owner) {
    const records = {}
    for (const [suffix,config] of slots) {
      const item = project(config,store.getItem(owner+'|'+suffix))
      if (item) records[suffix] = item
    }
    if (Object.keys(records).length) return {v:1,records}
  }
  // Compare decoded objects strictly, independent of the order of JSON keys.
  function equal(a,b) {
    if (a===b) return true
    if (!a || !b || typeof a!=='object' || typeof b!=='object' || Array.isArray(a)!==Array.isArray(b)) return false
    const keys=Object.keys(a)
    return keys.length===Object.keys(b).length && keys.every(k=>Object.hasOwn(b,k) && equal(a[k],b[k]))
  }
  function parse(input) {
    const fail=()=>{throw Error('实战记录不完整或不适用于当前版本，请在原设备重新导出。')}
    if (!input?.records || input.v!==1 || typeof input.records!=='object' || Array.isArray(input.records)) fail()
    const names = Object.keys(input.records)
    if (!names.length || names.length>slots.size || !names.every(k=>slots.has(k))) fail()
    const records = {}
    for (const [suffix,config] of slots) {
      if (!Object.hasOwn(input.records,suffix)) continue
      const raw = JSON.stringify(input.records[suffix])
      if (!raw || raw.length>140000) fail()
      const item = project(config,raw)
      if (!item) fail()
      records[suffix]=item
    }
    const out={v:1,records}
    if (!equal(out,input)) fail()
    return out
  }
  function summary(data) {
    let saved=0, answered=0, roles=0, goals=0, branches=0
    for (const [name,value] of Object.entries(data.records)) {
      saved+=value.stars?.length||0
      answered+=Object.keys(value.cards||{}).length
      if (name.startsWith('missions-')) branches+=Object.keys(value.complete).length
      else roles+=Object.keys(value.complete||{}).length
      if (value.id) goals++
    }
    return [[answered,'实战记录'],[roles,'演过角色'],[saved,'实战收藏'],[goals,'实用目标'],[branches,'任务走法']]
  }
  return {capture,parse,equal,summary}
})()
if(typeof module!=='undefined')module.exports=PracticeArchive
