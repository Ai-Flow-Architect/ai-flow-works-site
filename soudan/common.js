/* 相談ページ共通：小さな道具の部品・表示の動き・CSV保存 */
var AFW = {
  $: function(id){ return document.getElementById(id); },
  esc: function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); },
  nfkc: function(s){ return String(s == null ? '' : s).normalize('NFKC').trim(); },
  num: function(n){ return Number(n).toLocaleString('ja-JP'); },
  ev: function(n, p){ if(window.gtag) gtag('event', n, p || {}); },
  /* 貼り付けた表：タブがあればタブ、無ければカンマで分ける（"1,200" のような引用符つきも読む） */
  rows: function(text){
    return String(text).split(/\r?\n/).filter(function(l){ return l.trim(); }).map(function(l){
      if(l.indexOf('\t') >= 0) return l.split('\t').map(function(c){ return c.trim(); });
      var out = [], cur = '', q = false;
      for(var i = 0; i < l.length; i++){
        var c = l[i];
        if(c === '"'){ if(q && l[i+1] === '"'){ cur += '"'; i++; } else q = !q; }
        else if(c === ',' && !q){ out.push(cur.trim()); cur = ''; }
        else cur += c;
      }
      out.push(cur.trim()); return out;
    });
  },
  /* 金額：¥・円・カンマ・全角を読む。数でなければ null */
  money: function(s){
    var t = AFW.nfkc(s).replace(/[¥\\円,\s]/g, '').replace(/^[▲△]/, '-');
    return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
  },
  csv: function(rows){
    return '\ufeff' + rows.map(function(r){ return r.map(function(c){
      c = String(c == null ? '' : c); if(/^[=+@]/.test(c) || (/^-/.test(c) && isNaN(c))) c = "'" + c;
      return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c;
    }).join(','); }).join('\r\n');
  },
  save: function(name, text, type){
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], {type: type || 'text/csv;charset=utf-8'}));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
  },
  table: function(head, rows){
    return '<div class="sheet"><div class="x"><table><thead><tr>' + head.map(function(h){ return '<th>' + AFW.esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      rows.map(function(r){ return '<tr>' + r.map(function(c){
        if(c && typeof c === 'object') return '<td class="' + (c.c || '') + '">' + (c.h || AFW.esc(c.t)) + '</td>';
        return typeof c === 'number' ? '<td class="n">' + AFW.num(c) + '</td>' : '<td>' + AFW.esc(c) + '</td>';
      }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>';
  }
};
if(typeof module !== 'undefined') module.exports = AFW;
else document.addEventListener('DOMContentLoaded', function(){
  var els = document.querySelectorAll('.rv');
  if(matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)){ els.forEach(function(e){ e.classList.add('in'); }); }
  else {
    var io = new IntersectionObserver(function(es){ es.forEach(function(x){ if(x.isIntersecting){ x.target.classList.add('in'); io.unobserve(x.target); } }); }, {rootMargin:'0px 0px -6% 0px'});
    els.forEach(function(e){ io.observe(e); });
  }
  var used = false, tool = document.querySelector('.tool');
  if(tool) tool.addEventListener('click', function(e){ if(!used && e.isTrusted && e.target.closest('button')){ used = true; AFW.ev('tool_use', {page: document.body.dataset.page}); } });
});
