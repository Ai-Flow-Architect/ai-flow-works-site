(function(root){
var A = root.AFW || require('./common.js');
var RULES = [
  ['場所が決め打ち', /"(?:[A-Za-z]:\\|\\\\)[^"]*"/, 'フォルダやパソコンが変わると、ファイルが見つからず止まります。'],
  ['別のファイルを開く', /Workbooks\.Open(Text)?\b/i, 'マクロだけ渡されても動きません。開いている先のファイルも一緒に残す必要があります。'],
  ['古い書き方の部品', /^\s*(?:(?:Public|Private)\s+)?Declare\s+(?!PtrSafe)/i, '64ビット版の Office では、この書き方のままだと止まります。'],
  ['Internet Explorer を使う', /InternetExplorer\.Application/i, 'サポートが終わったブラウザを使っています。別の方法への置き換えが要ります。'],
  ['エラーを黙って飛ばす', /On\s+Error\s+Resume\s+Next/i, '失敗しても最後まで進むため、間違った結果に気づきにくくなります。'],
  ['データを消す', /\bKill\b|\bRmDir\b|\.Delete(?:File|Folder)?\b|\.Clear(?:Contents)?\b|"\s*(?:DELETE\s+(?:\*\s+)?FROM|(?:DROP|TRUNCATE)\s+TABLE)\b/i, '動かすと元に戻せない所です。試す前に必ず写しを取ります。'],
  ['メールを送る', /\.Send(?:Mail)?\b/i, '試しに動かしただけで、お客様へメールが届くおそれがあります。'],
  ['別のプログラムを動かす', /\bShell\b/i, '呼び出す相手のプログラムが無いパソコンでは、動きません。'],
  ['パスワードが書いてある', /Password\s*:?=\s*"|\.(?:Unp|P)rotect\s+"/i, '人に見せる前に伏せてください。使い回しているなら変更も必要です。'],
  ['選んでいる場所に頼る', /\bActive(?:Sheet|Workbook|Cell)\b|\bSelection\b|\.Select\b/i, '違うシートを開いたまま動かすと、別の場所を書き換えることがあります。']
];
/* コメントを外す（文字列の中の ' は残す） */
function strip(l){
  if(/^\s*Rem\s/i.test(l)) return '';
  for(var i = 0, q = false; i < l.length; i++){ if(l[i] === '"') q = !q; else if(l[i] === "'" && !q) return l.slice(0, i); }
  return l;
}
function scan(text){
  var procs = [], notes = 0, code = 0, mail = /\bOutlook\.|CDO\.Message/i.test(String(text).split(/\r?\n/).map(strip).join('\n')), ifs = [], hits = RULES.map(function(r){ return {name:r[0], why:r[2], lines:[]}; });
  String(text).split(/\r?\n/).forEach(function(l, i){
    if(!l.trim()) return;
    var c = strip(l); if(c !== l) notes++;
    if(!c.trim()) return; code++;
    /* #If VBA7 … #Else の中は、古い Office のための書き方＝新しい Office では使われない */
    if(/^\s*#If\b/i.test(c)){ var v = /\b(?:VBA7|Win64)\b/i.test(c), not = /\bNot\b/i.test(c); ifs.push({els:v && !not, old:v && not}); }
    else if(/^\s*#Else(?:If)?\b/i.test(c)){ if(ifs.length) ifs[ifs.length-1].old = ifs[ifs.length-1].els; }
    else if(/^\s*#End\s+If\b/i.test(c)) ifs.pop();
    var m = c.match(/^\s*(?:(?:Public|Private|Static|Friend)\s+)*(?:Sub|Function)\s+([^\s(]+)/i); if(m) procs.push(m[1]);
    RULES.forEach(function(r, k){
      if(!r[1].test(c)) return;
      if(r[0] === '古い書き方の部品' && ifs.some(function(f){ return f.old; })) return;
      if(r[0] === 'メールを送る' && !/\.SendMail\b/i.test(c) && (!mail || /(?:http|xhr)\w*\.Send\b|\breq(?:uest)?\.Send\b/i.test(c))) return;   /* 通信の .Send と区別する */
      if(r[0] === 'データを消す' && !r[1].test(c.replace(/\b(?:Err|SortFields|col|dic|dict)\.Clear\b/ig, ''))) return;   /* 表の中身を消す命令ではない */
      hits[k].lines.push(i + 1);
    });
  });
  return {code:code, notes:notes, procs:procs, hits:hits.filter(function(h){ return h.lines.length; })};
}
/* 相談欄へ写す控え＝件数だけ。処理の名前や中の文章は写さない */
function memoOf(r){ return '── マクロの点検メモ ──\n処理：' + r.procs.length + '個\n中身：' + r.code + '行／説明書き：' + r.notes + '行\n' + r.hits.map(function(h){ return '・' + h.name + '：' + h.lines.length + 'か所'; }).join('\n'); }
var T = {scan:scan, memoOf:memoOf, COUNT:RULES.length};
if(typeof module !== 'undefined'){ module.exports = T; return; }
document.addEventListener('DOMContentLoaded', function(){
  var $ = A.$, memo = '';
  var SAMPLE = ['Sub 月次集計()', "  ' 毎月1日に実行", '  On Error Resume Next', '  Workbooks.Open "D:\\共有\\売上\\今月.xlsx"', '  Sheets("元データ").Select', '  Range("A2:H500").Copy', '  ThisWorkbook.Sheets("集計").Range("A2").PasteSpecial', '  ActiveSheet.Range("J2:J500").ClearContents', '  Call 本部へ送信', 'End Sub', '', 'Sub 本部へ送信()', '  Set ol = CreateObject("Outlook.Application")', '  Set m = ol.CreateItem(0)', '  m.Subject = "月次集計"', '  m.Send', 'End Sub'].join('\n');
  function run(){
    var r = scan($('code').value), out = $('out');
    if(!r.code){ out.innerHTML = '<div class="say warn">マクロの文章を貼り付けてから押してください。</div>'; $('copy').hidden = true; return; }
    out.innerHTML = '<div class="say">処理 ' + r.procs.length + '個（' + (r.procs.map(A.esc).join('、') || '名前が見つかりません') + '）・中身 ' + r.code + '行・説明書き ' + r.notes + '行</div>' +
      (r.hits.length ? '<div class="ways" style="margin-top:20px">' + r.hits.map(function(h){ return '<div class="way"><div class="when">' + h.name + '<br><span class="cap">' + h.lines.slice(0, 8).join('・') + '行目' + (h.lines.length > 8 ? ' ほか' : '') + '</span></div><div><p style="margin:0">' + h.why + '</p></div></div>'; }).join('') + '</div>' : '<div class="say">この' + RULES.length + '項目に当たる所はありませんでした。動く保証ではないので、写しを取ってから試してください。</div>');
    memo = memoOf(r);
    $('copy').hidden = false;
  }
  $('scan').addEventListener('click', run);
  $('sample').addEventListener('click', function(){ $('code').value = SAMPLE; run(); });
  $('copy').addEventListener('click', function(){ var t = $('f-msg'); var own = t.value.trim() || '困っていること：'; t.value = own + '\n\n' + memo; t.focus(); t.setSelectionRange(own.length, own.length); });
});
})(typeof window !== 'undefined' ? window : globalThis);
