// probe_6tu.js — probe goi sua 6 tu EN (Option A), ban PR v350 (tu chua, doc override tu index.html cung thu muc).
// SUA 02/01 v350: content.js khai const CONTENT nen phai bat vao window.__P6
// trong CUNG eval (mau test_v293/test_expand2); neu khong eval sau khong thay CONTENT.
// Nap NHE: chi config.js + content.js + content-new.js + pronunciada-vocab-en.js
// + khoi TTS_AUDIO_OVERRIDE trich tu index-main-v349.html (khong nap toan bo index/g71).
// Chay: NODE_PATH=/home/hatch/workspace/tools/jsdomtest/node_modules node probe_6tu.js
"use strict";
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const DIR = __dirname;
// PR version: override block read from this repo's own index.html (no scratch dependency).
const read = (f) => fs.readFileSync(path.join(DIR, f), "utf8");
let pass = 0, fail = 0;
function check(name, ok, extra) {
  if (ok) { pass++; console.log("PASS " + name); }
  else { fail++; console.log("FAIL " + name + (extra !== undefined ? " — " + String(extra).slice(0, 400) : "")); }
}
const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>", { url: "http://localhost/", runScripts: "outside-only" });
const w = dom.window;
let loadErr = null;
try {
  w.eval(read("config.js") + "\n" + read("content.js") + "\n" + read("content-new.js") + "\n" + read("pronunciada-vocab-en.js") + "\n;window.__P6={CONTENT:CONTENT,CONTENT_NEW:(typeof CONTENT_NEW!=='undefined'?CONTENT_NEW:undefined)};");
  const idxMain = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
  const m = idxMain.match(/var TTS_AUDIO_OVERRIDE = \{[\s\S]*?\n\};/);
  if (!m) throw new Error("khong trich duoc TTS_AUDIO_OVERRIDE tu index-main-v349.html");
  w.eval(m[0] + "\nfunction ttsAudioOverrideUrl(overrideKey){ if(!overrideKey) return \"\"; try { var u = TTS_AUDIO_OVERRIDE[String(overrideKey).toLowerCase()]; return u || \"\"; } catch(e){ return \"\"; } }");
  const mn = idxMain.match(/function pronVocabNorm\(s\) \{[^\n]*\}/);
  if (!mn) throw new Error("khong trich duoc pronVocabNorm tu index.html");
  w.eval(mn[0]);
} catch (e) { loadErr = e; }
check("Z0 nap 4 file nhap + khoi override khong loi", !loadErr, loadErr && loadErr.stack);
const ev = (s) => { try { return w.eval(s); } catch (e) { return "ERR:" + String(e && e.message).slice(0, 300); } };

if (!loadErr) {
  // ---- A. Dem the EN ----
  const tot = ev("({sets: __P6.CONTENT.vocab.length, cards: __P6.CONTENT.vocab.reduce((a,s)=>a+(s.cards||s.words||[]).length,0)})");
  check("A1 EN 575 bo / 13.824 the (13821 + 3 the My)", tot && tot.sets === 575 && tot.cards === 13824, JSON.stringify(tot));
  // ---- B. Dem key target EN ----
  const nKeys = ev("Object.keys(PRON_VOCAB_TARGETS_EN).length");
  check("B1 key target EN 13.837 (13834 + 3 key My)", nKeys === 13837, "nKeys=" + nKeys);
  // ---- C. 10/10 lookup ----
  const words = ["gynaecology", "orthopaedics", "paediatrics", "glacis", "gaiety", "glamorous", "glamourous", "gynecology", "orthopedics", "pediatrics"];
  const found = ev("(function(){var o={}; " + JSON.stringify(words) + ".forEach(function(k){ o[k] = !!PRON_VOCAB_TARGETS_EN[k]; }); return o; })()");
  check("C1 10/10 key target ton tai (7 cu + 3 moi)", words.every((k) => found[k] === true), JSON.stringify(found));
  // ---- D. Alt Anh ----
  const gynAlt = ev("(function(){var e=PRON_VOCAB_TARGETS_EN['gynaecology']; var s=JSON.stringify(e); return /\"ɒ\",-1/.test(s); })()");
  check("D1 gynaecology co alt [ɒ,-1.0] tren /ɑ/", gynAlt === true, "gynAlt=" + gynAlt);
  const ortAlt = ev("(function(){var e=PRON_VOCAB_TARGETS_EN['orthopaedics']; var s=JSON.stringify(e); return /\"ɔː\",-1/.test(s) && /\"ɑ\",-1/.test(s); })()");
  check("D2 orthopaedics co alt [ɔː,-1.0] tren /ɔ/ (giu alt /ɑ/ cu)", ortAlt === true, "ortAlt=" + ortAlt);
  // ---- E. glamorous/glamourous dong bo ----
  const glam = ev("(function(){var a=PRON_VOCAB_TARGETS_EN['glamorous'], b=PRON_VOCAB_TARGETS_EN['glamourous']; if(!a||!b) return 'missing'; var sa=JSON.stringify(a), sb=JSON.stringify(b); var na=sa.replace(/\"text\":\"glamorous\"/g,'\"text\":\"X\"'), nb=sb.replace(/\"text\":\"glamourous\"/g,'\"text\":\"X\"'); return na===nb ? 'sync' : 'DIFF'; })()");
  check("E1 glamorous/glamourous dong bo (chi khac text)", glam === "sync", "glam=" + glam);
  // ---- F. glacis alt /ɪ/ ----
  const glaAlt = ev("(function(){var e=PRON_VOCAB_TARGETS_EN['glacis']; var s=JSON.stringify(e); return /\"ɪ\",-1/.test(s); })()");
  check("F1 glacis co alt [ɪ,-1.0] tren /ə/ cuoi", glaAlt === true, "glaAlt=" + glaAlt);
  // ---- G. Override 7 dong ----
  const ov = ev("(function(){var keys=['en|gynaecology','en|orthopaedics','en|paediatrics','en|glacis','en|gaiety','en|glamorous','en|glamourous']; var o={}; keys.forEach(function(k){ o[k]=ttsAudioOverrideUrl(k); }); return o; })()");
  const base = "https://emu2812.github.io/hoctieng-audio/words/en/";
  const ovOk = ov && ov["en|gynaecology"] === base + "gynaecology-gb.mp3" && ov["en|orthopaedics"] === base + "orthopaedics-gb.mp3" && ov["en|paediatrics"] === base + "paediatrics-gb.mp3" && ov["en|glacis"] === base + "glacis-gb.mp3" && ov["en|gaiety"] === base + "gaiety-gb.mp3" && ov["en|glamorous"] === base + "glamorous-gb.mp3" && ov["en|glamourous"] === base + "glamorous-gb.mp3";
  check("G1 7 override en|* tro dung URL -gb.mp3 (glamourous dung chung glamorous-gb)", ovOk === true, JSON.stringify(ov));
  const ovCase = ev("ttsAudioOverrideUrl('EN|GLACIS')");
  check("G2 override khong phan biet hoa/thuong", ovCase === base + "glacis-gb.mp3", "ovCase=" + ovCase);
  // ---- H. The moi trong content.js ----
  const newCards = ev("(function(){var out={}; __P6.CONTENT.vocab.forEach(function(s){ (s.cards||[]).forEach(function(c){ if(['gynecology','orthopedics','pediatrics'].indexOf(c.w)>=0) out[c.w]=c.ipa||c.ph||''; }); }); return out; })()");
  check("H1 3 the My co trong CONTENT.vocab", newCards && newCards.gynecology && newCards.orthopedics && newCards.pediatrics, JSON.stringify(newCards));
  check("H2 IPA the My dung (gynecology /ɡaɪnəˈkɑlədʒi/)", newCards && /ɡaɪnəˈkɑlədʒi/.test(newCards.gynecology || ""), JSON.stringify(newCards));
  // ---- I. Text 4 the content-new.js ----
  const edited = ev("(function(){var out={}; var scan=function(list){ (list||[]).forEach(function(s){ (s.cards||s.words||[]).forEach(function(c){ if(['glacis','gaiety','glamourous','glamorous'].indexOf(c.w)>=0) out[c.w]={ipa:c.ipa||c.ph||'',use:c.use||'',err:c.err||''}; }); }); }; scan(__P6.CONTENT.vocab); if (__P6.CONTENT_NEW) scan(__P6.CONTENT_NEW.vocab||__P6.CONTENT_NEW); return out; })()");
  check("I1 glacis IPA ghi ca 2 bien the (Anh)/(Mỹ)", edited && edited.glacis && /\(Anh\)/.test(edited.glacis.ipa) && /\(Mỹ\)/.test(edited.glacis.ipa), JSON.stringify(edited && edited.glacis));
  check("I2 gaiety IPA ghi ca 2 bien the (Anh)/(Mỹ)", edited && edited.gaiety && /\(Anh\)/.test(edited.gaiety.ipa) && /\(Mỹ\)/.test(edited.gaiety.ipa), JSON.stringify(edited && edited.gaiety));
  check("I3 glamourous use noi ro bien the hiem, chuan la glamorous", edited && edited.glamourous && /hiếm|rare/i.test(edited.glamourous.use) && /glamorous/.test(edited.glamourous.use), JSON.stringify(edited && edited.glamourous));
  // ---- J. Phu target tuong doi (nhu test_v293) ----
  const cov = ev("(function(){function cards(sets){var o=[];(sets||[]).forEach(function(s){o=o.concat(s.cards||s.words||[]);});return o;} var list=cards(__P6.CONTENT.vocab); var hit=0; list.forEach(function(c){ if(PRON_VOCAB_TARGETS_EN[pronVocabNorm(c.w)]) hit++; }); return {cards:list.length, hit:hit}; })()");
  check("J1 phu target EN: hit === cards (khong the nao thieu target)", cov && typeof cov === "object" && cov.hit === cov.cards && cov.cards === 13824, JSON.stringify(cov));
}
console.log("=== probe_6tu: PASS " + pass + " / FAIL " + fail + " ===");
process.exit(fail ? 1 : 0);
