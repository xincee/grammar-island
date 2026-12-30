// Small illustrated objects for the simulated documents. Reuse the island
// illustrations where the object still matches the new reading.
const FieldArt = (() => {
  const p=(d,fill='none')=>`<path d="${d}" fill="${fill}"/>`
  const c=(cx,cy,r,fill)=>`<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`
  const box=(x,y,w,h,r,fill)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`
  const white='#fffef8',aqua='#5ed9c9',gold='#ffc84f',red='#ff835f',blue='#7bcff2',navy='#19465c'
  const items={
    train:()=>p('M15 88H85M35 68L20 89M65 68L80 89M27 81H73')+box(20,12,60,61,14,white)+
      box(18,46,64,26,9,aqua)+box(26,28,48,22,5,blue)+p('M50 29V49M36 72H64V64H36Z',navy)+
      box(37,17,26,7,3,gold)+c(29,58,4.4,white)+c(71,58,4.4,white)+p('M37 35L32 41M70 34L63 41',white),
    radio:()=>p('M33 29L75 10')+box(12,26,76,55,10,red)+box(21,34,58,10,4,white)+
      c(35,62,12,aqua)+p('M64 34V44M58 57H76M58 65H70')+c(35,62,4,white),
    basket:()=>box(38,11,24,7,3,white)+p('M22 45L32 21H68L78 45',gold)+box(16,41,68,35,8,aqua)+
      p('M24 55H76M32 46L35 70M50 45V70M68 46L65 70')+box(11,36,78,10,4,white)+c(34,82,5,white)+c(66,82,5,white),
    plant:()=>p('M50 65V32M50 48Q51 12 83 15Q83 50 50 48Z',aqua)+p('M50 55Q17 56 15 25Q48 24 50 55Z','#ace273')+
      p('M50 48L68 30M31 40L50 55M28 63L34 86H66L72 63Z',red)+box(24,57,52,10,4,gold),
    film:()=>box(15,34,70,49,8,aqua)+p('M15 35L12 20L81 9L84 24Z',white)+
      p('M26 18L35 31M44 15L53 28M61 12L70 25M16 49H84M28 35L21 48M47 35L39 48M65 35L57 48')+
      p('M44 57V76L61 66Z',gold),
    chart:()=>box(18,16,64,68,8,white)+box(29,53,9,18,2,aqua)+box(46,44,9,27,2,red)+box(63,34,9,37,2,blue)+
      box(36,9,28,14,5,gold)+p('M27 72H74M28 42L40 31L47 39'),
    quote:()=>box(20,13,58,73,7,white)+box(29,24,40,9,3,aqua)+p('M30 44H45M30 54H43M30 64H40')+
      p('M53 48L68 43L86 55V74L68 81L51 69Z',gold)+p('M52 49L69 60L86 55M69 60L68 80M60 45L78 57V65'),
    message:()=>box(28,10,43,80,9,navy)+box(34,16,31,62,4,white)+p('M45 84H55')+
      p('M22 28H78Q87 28 87 37V50Q87 60 78 60H61L44 70V60H21Q13 60 13 52V37Q13 28 22 28Z',aqua)+
      p('M26 42H69M26 50H52'),
    guitar:()=>p('M60 45Q68 57 58 65Q52 67 49 76Q38 94 19 76Q2 59 23 48Q33 44 34 38Q42 27 55 37Z',gold)+
      p('M43 47L72 18L80 26L51 55Z',red)+p('M68 20L81 8L92 19L79 31Z',aqua)+
      c(41,55,8,navy)+p('M21 63L33 75M73 12L67 7M87 26L92 31'),
    parcel:()=>p('M12 31L47 12L87 31V70L50 89L12 70Z',gold)+p('M12 31L50 49L87 31M50 49V89')+
      p('M26 24L39 17L74 37V57L63 63V43Z',red)+p('M21 46L40 55V67L21 58Z',white),
    ball:()=>c(50,50,36,white)+p('M50 33L66 46L60 63H40L34 46Z',aqua)+
      p('M50 33V15M66 46L85 40M60 63L72 78M40 63L28 78M34 46L15 40M25 26L34 30L50 22L66 30L74 26M74 78L75 64L80 48L85 43M19 46L25 63L25 74M36 83L50 78L65 83')
  }
  const picks={
    k01:'k01',k02:'k02',k03:'k05',k04:'k04',k05:'message',k06:'k06',k07:'train',k08:'ball',
    j01:'j01',j02:'j02',j03:'radio',j04:'s02',j05:'j05',j06:'basket',j07:'j07',j08:'j08',
    j09:'radio',j10:'e02',j11:'plant',j12:'chart',j13:'e12',j14:'j14',j15:'s09',j16:'j15',
    s01:'radio',s02:'j14',s03:'j16',s04:'s04',s05:'s05',s06:'s06',s07:'ball',s08:'chart',s09:'s09',
    a01:'a01',a02:'j02',a03:'j07',a04:'a08',a05:'message',a06:'a06',a07:'a07',a08:'train',
    a09:'e06',a10:'a10',a11:'a02',a12:'quote',a13:'a13',
    e01:'e01',e02:'e02',e03:'j01',e04:'e04',e05:'k06',e06:'e06',e07:'train',e08:'a06',e09:'film',e10:'k03',
    e11:'e04',e12:'e12',e13:'e15',e14:'e14',e15:'s05',e16:'guitar',e17:'j16',e18:'parcel',e19:'s09',e20:'film'
  }
  function thumb(id) {
    const key=picks[id]||id
    const unit=unitById[key]||unitById[id]
    const content=items[key]?`<svg viewBox="0 0 100 100" stroke="${navy}" stroke-width="3.8" stroke-linejoin="round" stroke-linecap="round">
      <ellipse cx="50" cy="89" rx="37" ry="4" fill="#19465c" stroke="none" opacity=".12"/>${items[key]()}</svg>`:unitPic(unit)
    return `<span class="fr-art" aria-hidden="true" style="background:${unitTint(unit)}">${content}</span>`
  }
  return {thumb}
})()
