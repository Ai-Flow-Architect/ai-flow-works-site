(function(root){
var A = root.AFW || require('./common.js');
function key(n){ return A.nfkc(n).replace(/株式会社|有限会社|合同会社|\((株|有|同)\)/g, '').replace(/[\s・.,\-]/g, '').toLowerCase(); }
function tel(t){ var d = A.nfkc(t).replace(/^\+81/, '0').replace(/\D/g, ''); return d.length >= 10 && d.length <= 11 ? d : ''; }
function mail(m){ m = A.nfkc(m).toLowerCase(); return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(m) ? m : ''; }
/* 名前・電話・メールのどれかが同じ行をつなぐ。消さずに「候補」と「理由」だけ出す */
function group(rows){
  var p = rows.map(function(_, i){ return i; }), why = {}, seen = {}, g = {};
  function f(i){ while(p[i] !== i) i = p[i]; return i; }
  rows.forEach(function(r, i){
    [['名前', key(r[0])], ['電話', tel(r[1])], ['メール', mail(r[2])]].forEach(function(k){
      if(!k[1]) return;
      var id = k[0] + ':' + k[1];
      if(!(id in seen)){ seen[id] = i; return; }
      var a = f(seen[id]), b = f(i), w = Object.assign({}, why[a], why[b]); w[k[0]] = 1;
      p[Math.max(a, b)] = Math.min(a, b); why[Math.min(a, b)] = w;
    });
  });
  rows.forEach(function(_, i){ var r = f(i); (g[r] = g[r] || []).push(i); });
  return Object.keys(g).filter(function(k){ return g[k].length > 1; }).map(function(k){ return {rows:g[k], why:['名前','電話','メール'].filter(function(w){ return why[k][w]; })}; });
}
/* 1行目が見出しなら外す */
function body(rows){ var h = rows[0] || []; return rows.length && !tel(h[1]) && !mail(h[2]) && /電話|tel|メール|mail/i.test(h.slice(1).join()) ? rows.slice(1) : rows; }
var T = {key:key, tel:tel, mail:mail, group:group, body:body};
if(typeof module !== 'undefined'){ module.exports = T; return; }
document.addEventListener('DOMContentLoaded', function(){
  var $ = A.$;
  $('list').value = ['(株)甲野商事,03-0000-1234,kono@example.com','株式会社 甲野商事,０３（００００）１２３４,','乙野工業㈱,06-0000-2222,otsuno@example.com','乙野工業株式会社,,OTSUNO@example.com','丙野建設,052-000-3333,heino@example.com','丙野建設 名古屋支店,052-000-3333,heino-nagoya@example.com','丁野食品有限会社,011-000-4444,teino@example.com'].join('\n');
  function run(){
    var rows = body(A.rows($('list').value)), g = group(rows), dup = g.reduce(function(n, x){ return n + x.rows.length; }, 0);
    $('out').innerHTML = '<div class="say">' + rows.length + '行のうち、同じ相手かもしれない行が <b>' + dup + '行（' + g.length + '組）</b>。行は1つも消していません。</div>' +
      g.map(function(x, i){ return '<h3 style="margin:20px 0 8px">候補' + (i+1) + ' <span class="mark">' + x.why.join('と') + 'が同じ</span></h3>' + A.table(['名前', '電話', 'メール'], x.rows.map(function(n){ return [rows[n][0], rows[n][1] || '', rows[n][2] || '']; })); }).join('');
  }
  $('run').addEventListener('click', run); run();
});
})(typeof window !== 'undefined' ? window : globalThis);
