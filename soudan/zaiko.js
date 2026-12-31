(function(root){
var A = root.AFW || require('./common.js');
var CH = ['自社サイト', 'モール', '電話・FAX'];
/* 毎回同じ並びの12件＝同じ注文を2つのやり方に流して比べる */
var ORDERS = [0,1,1,2,0,1,0,2,1,0,1,2];
function start(stock, linked){ return {real:stock, seen:[stock,stock,stock], ok:0, over:0, stop:0, linked:!!linked}; }
function order(s, ch){
  var n = {real:s.real, seen:s.seen.slice(), ok:s.ok, over:s.over, stop:s.stop, linked:s.linked};
  if(n.seen[ch] <= 0){ n.stop++; return n; }
  if(n.real > 0){ n.real--; n.ok++; } else n.over++;
  if(n.linked) n.seen = [n.real, n.real, n.real]; else n.seen[ch]--;
  return n;
}
function match(s){ return {real:s.real, seen:[s.real,s.real,s.real], ok:s.ok, over:s.over, stop:s.stop, linked:s.linked}; }
var T = {start:start, order:order, match:match, ORDERS:ORDERS};
if(typeof module !== 'undefined'){ module.exports = T; return; }
document.addEventListener('DOMContentLoaded', function(){
  var $ = A.$, a, b, i;
  function card(s, t, note){
    return '<h3>' + t + '</h3><p class="cap" style="margin:2px 0 10px">' + note + '</p>' +
      A.table(['売り場', '画面の在庫'], CH.map(function(c, k){ return [c, {t:s.seen[k], c:'n' + (s.seen[k] > s.real ? ' c' : '')}]; }).concat([['倉庫の実物', {t:s.real, c:'n'}]])) +
      '<div class="say' + (s.over ? ' warn' : '') + '">在庫が無いのに受けた注文 <b class="big">' + s.over + '件</b></div><p class="cap">在庫があって受けた注文 ' + s.ok + '件・売り切れ表示で止まった ' + s.stop + '件</p>';
  }
  function draw(){
    $('left').innerHTML = card(a, '在庫を手で合わせる', '合わせるまで、売り場ごとの数字は古いまま');
    $('right').innerHTML = card(b, '在庫がつながっている', '1つ売れると、全部の売り場の数字が変わる');
    $('cnt').textContent = '流した注文 ' + i + '件';
  }
  function reset(){ var n = Math.max(1, Math.min(99, Math.floor(+$('stock').value) || 5)); $('stock').value = n; a = start(n); b = start(n, true); i = 0; draw(); }
  function one(ch){ a = order(a, ch); b = order(b, ch); i++; }
  document.querySelectorAll('[data-ch]').forEach(function(x){ x.addEventListener('click', function(){ one(+x.dataset.ch); draw(); }); });
  $('run').addEventListener('click', function(){ ORDERS.forEach(one); draw(); });
  $('fit').addEventListener('click', function(){ a = match(a); draw(); });
  $('reset').addEventListener('click', reset); $('stock').addEventListener('change', reset);
  reset();
});
})(typeof window !== 'undefined' ? window : globalThis);
