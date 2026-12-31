(function(root){
var A = root.AFW || require('./common.js');
var OPEN = 600, CLOSE = 960, STEP = 30, STAFF = ['担当 甲野', '担当 乙野'];
function hm(m){ return Math.floor(m/60) + ':' + ('0' + m%60).slice(-2); }
function clash(list, b){ return list.find(function(x){ return x.staff === b.staff && b.start < x.start + x.len && x.start < b.start + b.len; }) || null; }
function can(list, b){ return b.start >= OPEN && b.start + b.len <= CLOSE && !clash(list, b); }
/* 断るだけでなく、近い空きを3つ返す */
function near(list, len, want){
  var out = [];
  for(var t = OPEN; t + len <= CLOSE; t += STEP) for(var s = 0; s < STAFF.length; s++) if(can(list, {staff:s, start:t, len:len})) out.push({staff:s, start:t, len:len});
  return out.sort(function(a, b){ return Math.abs(a.start-want) - Math.abs(b.start-want) || a.start-b.start || a.staff-b.staff; }).slice(0, 3);
}
var T = {can:can, near:near, hm:hm};
if(typeof module !== 'undefined'){ module.exports = T; return; }
document.addEventListener('DOMContentLoaded', function(){
  var $ = A.$, list = [], first = [{staff:0,start:630,len:60,by:'電話'},{staff:1,start:600,len:90,by:'LINE'},{staff:1,start:780,len:60,by:'Web'}];
  function nm(x){ return STAFF[x.staff] + ' ' + hm(x.start); }
  function say(h, warn){ $('say').textContent = h; $('say').className = 'say' + (warn ? ' warn' : ''); }
  function draw(){
    var h = '<thead><tr><th>時刻</th>' + STAFF.map(function(s){ return '<th>' + s + '</th>'; }).join('') + '</tr></thead><tbody>';
    for(var t = OPEN; t < CLOSE; t += STEP){
      h += '<tr><td>' + hm(t) + '</td>';
      for(var s = 0; s < 2; s++){
        var b = clash(list, {staff:s, start:t, len:STEP});
        if(!b) h += '<td><button type="button" class="slot" data-s="' + s + '" data-t="' + t + '" aria-label="' + STAFF[s] + ' ' + hm(t) + ' に入れる">空き</button></td>';
        else if(b.start === t) h += '<td rowspan="' + b.len/STEP + '" class="bk">' + A.esc(b.by) + 'の予約<br><small>' + hm(b.start) + '〜' + hm(b.start+b.len) + '</small></td>';
      }
      h += '</tr>';
    }
    $('board').innerHTML = h + '</tbody>';
  }
  function add(b){
    var name = nm(b) + '〜' + hm(b.start+b.len);
    if(can(list, b)){ list.push(b); draw(); say(b.by + 'の予約を入れました（' + name + '）。電話・Web・LINE のどこから見ても、この枠はもう選べません。'); return; }
    var n = near(list, b.len, b.start);
    say(b.by + 'からの「' + name + '」は、' + (b.start + b.len > CLOSE ? '営業時間をはみ出す' : '先の予約と重なる') + 'ため受けませんでした。' + (n.length ? '近い空き：' + n.map(nm).join('／') : 'この日は、この長さの空きがありません。'), true);
  }
  $('board').addEventListener('click', function(e){ var x = e.target.closest('.slot'); if(x) add({staff:+x.dataset.s, start:+x.dataset.t, len:+$('len').value, by:$('by').value}); });
  $('both').addEventListener('click', function(){
    var len = +$('len').value, n = near(list, len, OPEN)[0];
    if(!n){ say('この長さの空きがもうありません。「最初に戻す」を押してください。', true); return; }
    list.push({staff:n.staff, start:n.start, len:len, by:'Web'}); draw();
    var alt = near(list, len, n.start);
    say('「' + nm(n) + '」に、Web と電話の2人が同時に申し込みました。入ったのは1人だけ。もう1人には' + (alt.length ? '近い空き（' + alt.map(nm).join('／') + '）を案内します。' : '満席と伝えます。'));
  });
  $('reset').addEventListener('click', function(){ list = first.slice(); draw(); say('空いている枠を押すと、選んだ長さで予約が入ります。'); });
  $('reset').click();
});
})(typeof window !== 'undefined' ? window : globalThis);
