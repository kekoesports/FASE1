const banned = [
  "put[ao]s?", "putas?madres?", "hij[oa]s?(?:de)?put[ao]s?", "gilipollas?", "imb[eé]cil(?:es)?",
  "cabron(?:a|es|as)?", "maric(?:on(?:es)?|a[s]?)", "mierdas?", "joder", "foll(?:ar|as?|en|ad[oa]s?|ando)",
  "pendej[oa]s?", "zorras?", "subnormal(?:es)?", "idiotas?", "mam(?:on(?:es)?|averga[s]?)", "pollas?",
  "fuck(?:ing|er|ers)?", "bitch(?:es)?", "cunts?", "assholes?", "nigg(?:a|er)s?",
];
const blocked = new RegExp("\\b(?:"+banned.join("|")+")\\b","i");
export function signatureText(raw:unknown) {
  if(typeof raw!=="string" || /\bcoños?\b/iu.test(raw)) return null;
  const value=raw.normalize("NFKC").trim();
  if(value.length<3 || value.length>160 || !/^[\p{L}\p{N} ¡!¿?,.'’():;…–—-]+$/u.test(value)
    || !/\p{L}/u.test(value) || /(?:\p{L}|\d)\.(?:\p{L}){2,}(?:\b|$)/iu.test(value)) return null;
  const digits:Record<string,string>={"0":"o","1":"i","3":"e","4":"a","5":"s","7":"t"};
  const plain=value.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/[013457]/g,c=>digits[c]).replace(/([a-z])\1+/g,"$1");
  // Check complete words as well as deliberately split variants such as «p.u.t.a».
  const versions=[plain,plain.replace(/[.'’–—-]+/g,""),plain.replace(/\b(?:[a-z][ ,.-]+){2,}[a-z]\b/g,m=>m.replace(/[^a-z]/g,""))];
  // Keep the uncollapsed version for words whose normal spelling contains double letters.
  versions.push(value.toLowerCase().normalize("NFD").replace(/\p{M}/gu,""));
  return versions.some(s=>blocked.test(s))?null:value;
}
