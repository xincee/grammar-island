// Shared client preflight and server check. Do not log the original string.
function hasTutorContact(value) {
  const clean = String(value).normalize('NFKC').replace(/[\p{Cf}\uFE00-\uFE0F]/gu,'')
  const digits = clean.replace(/(\d)[\s().-]+(?=\d)/g,'$1')
  return /(?:^|\D)(?:86)?1[3-9]\d{9}(?!\d)/.test(digits) ||
    /[\w.+-]\s*@\s*[\w-]+(?:\s*\.\s*[\w-]+)*\s*\.\s*[a-z]{2,}/i.test(clean) ||
    /(?:加我微信|微信号[:：是]|QQ号[:：是]|wechatid:)/i.test(clean.replace(/\s/g,''))
}
if (typeof module !== 'undefined') module.exports = hasTutorContact
