// 특별 주간 순회: 본편 플레이 화면을 그대로 쓰고, 규칙 판정·단계 목록·주간 순위만 여기서 더한다.
// 기록은 시험판(hell.html)과 같은 저장소(eunbangul-special-v1)를 써서 토공들 기록이 이어진다.
(function () {
var SPW = 35, SPEPOCH = Date.UTC(2026, 11, 6, 15);
var SPNAMES = ['사전 답사', '길 익히기', '첫 순회', '겹치는 일정', '빽빽한 장부', '백작가의 호출'];
var SPKEY = 'eunbangul-special-v1';
var SPCOL = ['#f9e79d', '#c0e5bb', '#a6ddfb', '#dfc9fa', '#ffc5bc', '#ffd1a7', '#a3e9e2', '#c0d3ff', '#fbc4db', '#e6d3a8', '#cfe8a0'];
var sp = { w: {} }, cur = null, WK = null, STG = [], WABS = 0, WIDX = 0, loading = null, clockT = null;
try { var o = JSON.parse(localStorage.getItem(SPKEY) || 'null'); if (o && o.w) sp = o; } catch (e) {}
function spStore() { try { localStorage.setItem(SPKEY, JSON.stringify(sp)); } catch (e) {} }
function weekNow() { WABS = window.FB && FB.weekAbs ? FB.weekAbs() : Math.floor((Date.now() - SPEPOCH) / 6048e5); WIDX = ((WABS % SPW) + SPW) % SPW; }
function clk(s) { var m = Math.floor(s / 60); return m + ':' + String(s % 60).padStart(2, '0'); }
function clkKo(s) { var m = Math.floor(s / 60); return (m ? m + '분 ' : '') + (s % 60) + '초'; }
function jong(w) { var c = w.charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 !== 0; }
function wa(w) { return w + (jong(w) ? '과' : '와'); }
function ga(w) { return w + (jong(w) ? '이' : '가'); }
function yeyo(w) { return w + (jong(w) ? '이에요' : '예요'); }

// ── 규칙 카드 그림 ──
var svgId = 0;
function cellsSvg(n, marks, cols) {
  var s = 30, w = n * s, hid = 'sphp' + (++svgId), out = '<svg viewBox="-14 -14 ' + (w + 28) + ' ' + (w + 28) + '" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="' + hid + '" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#cbbfae"/><line x1="0" y1="0" x2="0" y2="6" stroke="#8d7f6c" stroke-width="2.4"/></pattern></defs>';
  for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) out += '<rect x="' + (c * s + 1) + '" y="' + (r * s + 1) + '" width="' + (s - 2) + '" height="' + (s - 2) + '" rx="5" fill="' + (cols ? cols(r, c) : '#efe6d4') + '" stroke="#c9b9a3"/>';
  marks.forEach(function (m) {
    var x = m[1] * s + s / 2, y = m[0] * s + s / 2, X = m[1] * s + 1, Y = m[0] * s + 1, box = function (f, st, sw) { return '<rect x="' + X + '" y="' + Y + '" width="' + (s - 2) + '" height="' + (s - 2) + '" rx="5" fill="' + f + '" stroke="' + st + '" stroke-width="' + (sw || 1) + '"/>'; };
    var person = '<circle cx="' + x + '" cy="' + y + '" r="9" fill="#2b3566"/><circle cx="' + x + '" cy="' + (y - 3) + '" r="4" fill="#f4d9c4"/>';
    var cross = '<path d="M' + (x - 7) + ' ' + (y - 7) + 'l14 14M' + (x + 7) + ' ' + (y - 7) + 'l-14 14" stroke="#c2412a" stroke-width="3" stroke-linecap="round"/>';
    if (m[2] === 'p') out += person;
    else if (m[2] === 'x') out += cross;
    else if (m[2] === 'w') out += box('#ffd2c2', '#c2412a', 2) + cross;
    else if (m[2] === 'r') out += box('#ffd2c2', '#c2412a', 2.5) + person;
    else if (m[2] === 'h') out += box('url(#' + hid + ')', '#8d7f6c');
    else if (m[2] === 'a') out += box('#e8c98f', '#9a6a2a', 1.5) + '<g transform="translate(' + x + ' ' + y + ') rotate(' + ({ r: 0, d: 90, l: 180, u: 270 })[m[3]] + ')"><path d="M-8 0H6M1 -6L7 0L1 6" stroke="#5a3510" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>';
    else if (m[2] === 'n') out += box('#e8c98f', '#9a6a2a', 1.5) + '<text x="' + x + '" y="' + (y + 6) + '" text-anchor="middle" font-size="17" font-weight="700" fill="#5a3510">' + m[3] + '</text>';
    else if (m[2] === 'k') out += box('#fff3c8', '#c9a24a', 2.5) + person + '<text x="' + x + '" y="' + (y + 14) + '" text-anchor="middle" font-size="8" font-weight="700" fill="#7a4a15">' + m[3] + '</text>';
    else if (m[2] === 'f') out += '<circle cx="' + (X + 7) + '" cy="' + (Y + 7) + '" r="6" fill="' + m[3] + '"/><text x="' + (X + 7) + '" y="' + (Y + 10) + '" text-anchor="middle" font-size="8" fill="#fff">⚔</text>';
    else if (m[2] === 's') out += box('rgba(194,65,42,.15)', '#e0b4a8');
    else if (m[2] === 'g') out += box('none', '#3a8a3a', 2.5).replace('/>', ' stroke-dasharray="4 3"/>');
  });
  return out + '</svg>';
}
function sepSvg() {
  var s = 26, out = '<svg viewBox="-6 -6 ' + (s * 9 + 12) + ' ' + (s * 4 + 12) + '" xmlns="http://www.w3.org/2000/svg" style="max-width:300px;width:90%">';
  function board(ox, marks) {
    for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) out += '<rect x="' + (ox + c * s + 1) + '" y="' + (r * s + 1) + '" width="' + (s - 2) + '" height="' + (s - 2) + '" rx="4" fill="' + (r < 2 ? '#cfe3f5' : '#f1e3b8') + '" stroke="#c9b9a3"/>';
    marks.forEach(function (m) { var x = ox + m[1] * s + s / 2, y = m[0] * s + s / 2;
      if (m[2]) out += '<rect x="' + (ox + m[1] * s + 1) + '" y="' + (m[0] * s + 1) + '" width="' + (s - 2) + '" height="' + (s - 2) + '" rx="4" fill="none" stroke="#c2412a" stroke-width="2.5"/>';
      out += '<circle cx="' + x + '" cy="' + y + '" r="8" fill="#2b3566"/><circle cx="' + x + '" cy="' + (y - 3) + '" r="3.5" fill="#f4d9c4"/>'; });
  }
  board(0, [[0, 0, 1], [0, 2, 1]]); board(s * 5, [[0, 0], [1, 2]]);
  return out + '</svg>';
}
var RULES = {
  torus: { name: '둥근 영지', line: '이번 주엔 영지 끝과 끝이 이어져 있어요. 같은 색 테두리끼리 붙은 걸로 쳐요.',
    card: function () { return '<p>판의 <b>왼쪽 끝과 오른쪽 끝, 맨 위와 맨 아래가 서로 붙어 있는 걸로</b> 쳐요. 맨 왼쪽 칸에 관리원이 서면 <b>같은 높이의 맨 오른쪽 칸과 그 바로 위·아래 칸</b>에도 못 서요.</p>' +
      cellsSvg(5, [[2, 0, 'p'], [1, 0, 'x'], [3, 0, 'x'], [1, 1, 'x'], [2, 1, 'x'], [3, 1, 'x'], [1, 4, 'w'], [2, 4, 'w'], [3, 4, 'w']]) +
      '<p class="muted">빨간 세 칸이 "반대편 끝이라 붙은" 칸이에요. 판 테두리 색이 표시예요. 노란 테두리(위·아래)끼리, 파란 테두리(왼쪽·오른쪽)끼리 이어져 있어요.</p>'; } },
  two: { name: '두 명 순회', line: '줄마다, 댁마다 두 명씩 가요. 한 댁의 두 사람은 같은 줄에 못 서요.',
    card: function () { return '<p>가로줄마다, 세로줄마다, 댁마다 관리원이 <b>딱 두 명씩</b> 가요. 붙으면 안 되는 건 그대로예요.</p><p>그리고 <b>한 댁에 가는 두 사람은 같은 가로줄·세로줄에 설 수 없어요.</b></p>' +
      sepSvg() + '<p class="muted">같은 색 댁의 두 사람이 한 줄에 서면 안 돼요. 왼쪽은 안 되고, 오른쪽은 돼요.</p>'; } },
  hole: { name: '빈집', line: '빗금 친 빈집엔 아무도 못 서요.',
    card: function () { return '<p>빗금 친 칸은 <b>아무도 살지 않는 빈집</b>이에요. 여기엔 관리원이 설 수 없어요.</p>' +
      cellsSvg(5, [[1, 1, 'h'], [1, 3, 'h'], [3, 2, 'h'], [1, 4, 'p']]) + '<p class="muted">빈집(빗금)엔 못 서요. 그 줄의 관리원은 다른 칸에 서야 해요.</p>'; } },
  arrow: { name: '이정표', line: '화살표 방향으로 쭉 가면 관리원이 적어도 한 명 있어요. 이정표 칸엔 못 서요.',
    card: function () { return '<p>화살표 칸은 <b>이정표</b>예요. 화살표 방향으로 판 끝까지 쭉 가다 보면 <b>관리원이 적어도 한 명</b> 있어요. 이정표 칸에도 관리원은 못 서요. 빈집이나 다른 단서 칸은 길을 막지 않아요.</p>' +
      cellsSvg(5, [[2, 0, 'a', 'r'], [2, 2, 'h'], [2, 4, 'p'], [2, 1, 'g'], [2, 3, 'g']]) + '<p class="muted">→ 이정표 오른쪽 어딘가에 관리원이 있어요. 빈집 너머라도 괜찮아요.</p>'; } },
  count: { name: '소문난 집', line: '숫자 칸은 둘레 여덟 칸에 선 관리원 수예요. 숫자 칸엔 못 서요.',
    card: function () { return '<p>숫자가 적힌 칸은 <b>소문난 집</b>이에요. 숫자는 <b>둘레 여덟 칸(대각선 포함)에 선 관리원 수</b>예요. 숫자 칸에도 관리원은 못 서요.</p>' +
      cellsSvg(5, [[2, 2, 'n', 2], [1, 1, 'p'], [3, 3, 'p'], [1, 2, 'g'], [1, 3, 'g'], [2, 1, 'g'], [2, 3, 'g'], [3, 1, 'g'], [3, 2, 'g']]) + '<p class="muted">2: 둘레 여덟 칸 중 딱 두 칸에 관리원이 있어요. 둥근 영지 주간엔 반대편 끝 칸도 둘레예요.</p>'; } },
  feud: { name: '사이 나쁜 집안', line: '같은 문장(⚔)이 붙은 두 댁은 사이가 나빠요. 두 집안 관리원은 둘레 두 칸 안에 같이 못 서요.',
    card: function () { var col = function (r, c) { return c < 2 ? '#ffd2c2' : c > 2 ? '#c0d3ff' : '#efe6d4'; };
      return '<p>같은 색 <b>문장(⚔)</b>이 붙은 두 댁은 <b>사이 나쁜 집안</b>이에요. 두 집안의 관리원은 서로 <b>둘레 두 칸 안에 같이 설 수 없어요.</b></p>' +
      cellsSvg(5, [[0, 0, 'f', '#c2412a'], [0, 3, 'f', '#c2412a'], [2, 1, 'r'], [3, 3, 'r']], col) + '<p class="muted">빨간 댁과 파란 댁은 사이가 나빠서, 두 칸 안으로 가까이 서면 빨갛게 떠요. 다른 댁과는 상관없어요.</p>'; } },
  lonely: { name: '외딴 집', line: '이번 주엔 다들 외딴 집이에요. 관리원끼리 둘레 두 칸 안에 같이 못 서요.',
    card: function () { var m = [[2, 2, 'p']]; for (var r = 0; r < 5; r++) for (var c = 0; c < 5; c++) if (r !== 2 || c !== 2) m.unshift([r, c, 's']); m.push([0, 4, 'x'], [4, 0, 'x']);
      return '<p>관리원끼리 붙으면 안 되는 범위가 한 칸 더 넓어져요. <b>둘레 두 칸 안(5×5)에는 다른 관리원이 설 수 없어요.</b> 칸이 넉넉한 11×11 판에서만 나와요.</p>' + cellsSvg(5, m) + '<p class="muted">가운데 관리원 둘레 스물네 칸엔 아무도 못 와요.</p>'; } },
  kaethe: { name: '케테', line: '케테가 수도에서 놀러 왔어요! 케테 대각선 옆에 딱 한 명이 붙어 서요.',
    card: function () { return '<p><b>케테가 수도에서 놀러 왔어요.</b> 케테는 처음부터 판에 서 있어요(이름표). 반가워서 <b>대각선 옆에 딱 한 명이 붙어 서요.</b> 가로·세로로 붙는 건 여전히 안 돼요.</p>' +
      cellsSvg(4, [[1, 1, 'k', '케테'], [2, 2, 'p'], [0, 1, 'x'], [1, 0, 'x'], [1, 2, 'x'], [2, 1, 'x'], [0, 0, 'g'], [0, 2, 'g'], [2, 0, 'g']]) + '<p class="muted">케테 대각선 네 칸(초록·관리원 자리) 중 딱 한 칸에 관리원이 서요. 케테도 그 줄·그 댁의 한 명으로 쳐요.</p>'; } },
  martha: { name: '마르타', line: '마르타 언니는 혼자 넓게 맡아요. 마르타 둘레 두 칸 안엔 아무도 못 와요.',
    card: function () { var m = [[2, 2, 'k', '마르타']]; for (var r = 0; r < 5; r++) for (var c = 0; c < 5; c++) if (r !== 2 || c !== 2) m.unshift([r, c, 's']);
      return '<p><b>마르타</b>는 처음부터 판에 서 있어요(이름표). 혼자서 넓게 맡는 사람이라, <b>마르타 둘레 두 칸 안(5×5)엔 다른 관리원이 못 와요.</b></p>' + cellsSvg(5, m) + '<p class="muted">마르타 둘레 스물네 칸이 다 비어요. 마르타도 그 줄·그 댁의 한 명으로 쳐요.</p>'; } },
  diag: { name: '대각선 순회', line: '대각선 줄에도 한 명만 설 수 있어요. 비스듬한 줄도 다 봐야 해요.',
    card: function () { return '<p>가로·세로뿐 아니라 <b>대각선 줄(↘, ↙ 둘 다)에도 관리원이 한 명까지만</b> 설 수 있어요. 두 명 순회 주간엔 두 명까지예요.</p>' +
      cellsSvg(5, [[0, 0, 'r'], [3, 3, 'r'], [1, 1, 'g'], [2, 2, 'g'], [4, 4, 'g']]) + '<p class="muted">떨어져 있어도 같은 대각선 줄이면 안 돼요.</p>'; } }
};
function stageRules(i) { return i === 0 ? [WK.a] : i === 1 ? [WK.b] : [WK.a, WK.b]; }
function descOf(i) { var rs = stageRules(i); return rs.length === 1 ? RULES[rs[0]].name + '만' : RULES[rs[0]].name + ' + ' + RULES[rs[1]].name; }
function card(h, body) { return '<div class="spcard"><h3>' + h + '</h3>' + body + '</div>'; }
function veil(html) { $('spSheet').innerHTML = html; $('spVeil').classList.add('on'); $('spSheet').scrollTop = 0; }
function veilOff() { $('spVeil').classList.remove('on'); }
function showRules(then) {
  var A = RULES[WK.a], B = RULES[WK.b];
  veil('<h2>' + WK.title + '</h2><p class="muted">' + WK.rules + '</p><p>이번 주엔 <b>' + wa(A.name) + '</b> <b>' + ga(B.name) + '</b> 나와요. 1단계는 ' + A.name + '만, 2단계는 ' + B.name + '만, 3단계부터는 둘 다 나와요. 앞 단계를 깨야 다음 단계가 열려요.</p>' +
    card('기본은 그대로', '<p>가로줄·세로줄·댁마다 관리원 <b>한 명씩</b>(두 명 순회 판은 두 명씩), 관리원끼리는 대각선으로도 붙으면 안 돼요.</p>') +
    card(A.name, A.card()) + card(B.name, B.card()) +
    card('이번 주 순서', '<table class="ord">' + STG.map(function (S, i) { return '<tr><td>' + (i + 1) + ' ' + SPNAMES[i] + '</td><td>' + descOf(i) + ' · ' + S.n + '×' + S.n + '</td></tr>'; }).join('') + '</table>') +
    card('특별 순회에선', '<p>X, 메모, 메모대로 세우기, 되돌리기는 본 순회와 똑같이 쓸 수 있어요.</p><p>대신 <b>막시밀리안과 막혔다는 알림이 없어요.</b> 규칙에 바로 걸리는 자리만 빨갛게 표시돼요.</p>') +
    '<button type="button" id="spOk">알겠습니다</button>');
  $('spOk').onclick = function () { veilOff(); cur.seen = 1; spStore(); if (then) then(); };
}
function showIntro(then) {
  veil('<h2>특별 주간 순회</h2><p>지점장님, 매주 백작가에서 특별한 순회를 맡겨 와요. 본 순회보다 조금 까다로운 대신, 잘 해내면 영지 전체에 이름이 알려져요.</p>' +
    card('매주 규칙이 바뀌어요', '<p>매주 <b>월요일 0시</b>에 새 주가 시작돼요. 주마다 <b>추가 규칙 두 개</b>가 붙어요. 둥근 영지, 이정표, 사이 나쁜 집안 같은 것들이요.</p>') +
    card('한 주에 여섯 단계', '<p><b>1단계</b>는 첫째 규칙만, <b>2단계</b>는 둘째 규칙만 나와서 하나씩 익혀요. <b>3~6단계</b>는 두 규칙이 같이 나오고 갈수록 판이 커져요. 앞 단계를 깨야 다음 단계가 열려요.</p><p><b>1~2단계는 누구나</b> 할 수 있고, <b>3단계부터는 은방울 회원 전용</b>이에요.</p>') +
    card('주간 순위', '<p>단계마다 <b>처음 깬 시간</b>이 순위에 올라가요. 다시 풀어서 더 빨라져도 순위엔 첫 기록만 쳐요.</p><p><b>완주 순위</b>는 3~6단계 시간을 더한 거예요(은방울 회원). 1~2단계만 더한 순위도 따로 있어요. 이번 주 완주 1등은 <b>본 게임 첫 화면</b>에 이름이 떠요.</p>') +
    card('도움은 없어요', '<p>X와 메모는 그대로 쓸 수 있어요. 대신 <b>막시밀리안과 막혔다는 알림이 없어요.</b> 규칙에 바로 걸리는 자리만 빨갛게 알려 드려요.</p>') +
    '<button type="button" id="spOk">이번 주 규칙 보기</button>');
  $('spOk').onclick = function () { sp.intro = 1; spStore(); showRules(then); };
}
function daysLeft() { var end = SPEPOCH + (WABS + 1) * 6048e5; return Math.ceil((end - Date.now()) / 864e5); }

// ── 단계 목록 ──
function loadWeek(cb) {
  weekNow();
  if (WK && WK._abs === WABS) { cb(); return; }
  if (loading) return;
  $('spSub').textContent = '이번 주 일정을 불러오는 중이에요…';
  loading = fetch('weeks/w' + (WIDX + 1) + '.json').then(function (r) { if (!r.ok) throw new Error('http'); return r.json(); }).then(function (w) {
    loading = null;
    var wk = WABS + ':' + (w.v || ''); cur = sp.w[wk] = sp.w[wk] || { best: {}, cleared: {}, seen: 0 };
    WK = w; WK._abs = WABS; WK.rules = RULES[w.a].name + ' + ' + RULES[w.b].name; WK.title = w.name || (wa(RULES[w.a].name) + ' ' + RULES[w.b].name);
    STG = w.stages; cb();
  }, function () { loading = null; $('spSub').textContent = '이번 주 일정을 못 불러왔어요. 인터넷에 연결된 상태에서 다시 열어 주세요.'; });
}
function renderList() {
  var dl = daysLeft();
  $('spTitle').textContent = WK.title;
  $('spSub').textContent = WK.rules + (dl >= 1 && dl <= 7 ? ' · ' + (dl === 1 ? '오늘 자정까지' : dl + '일 남음') : '');
  $('spList').innerHTML = STG.map(function (S, i) {
    var open = i === 0 || cur.cleared[i - 1], best = cur.best[i];
    return '<button type="button" class="spst' + (i === 5 ? ' last' : '') + (cur.cleared[i] ? ' cleared' : '') + '" data-i="' + i + '"' + (open ? '' : ' disabled') + '><span class="no num">' + (i + 1) + '</span><span><span class="nm">' + SPNAMES[i] + '</span><span class="ds">' + descOf(i) + ' · ' + S.n + '×' + S.n + '</span></span><span class="bt">' + (best ? '최고 ' + clk(best) : open ? '' : '잠김') + '</span></button>';
  }).join('');
}
window.specialOpen = function () {
  go('special');
  loadWeek(function () { renderList(); showRank(); if (!sp.intro) showIntro(); else if (!cur.seen) showRules(); });
};
window.spRules = function () { if (WK) showRules(); };
window.specialRender = function () { if (WK) { loadWeek(function () { renderList(); showRank(); }); } };

// ── 판 ──
function lab(h) {
  var v = [1, 3, 5].map(function (i) { var c = parseInt(h.substr(i, 2), 16) / 255; return c > 0.04045 ? Math.pow((c + 0.055) / 1.055, 2.4) : c / 12.92; });
  var x = (v[0] * 0.4124 + v[1] * 0.3576 + v[2] * 0.1805) / 0.95047, y = v[0] * 0.2126 + v[1] * 0.7152 + v[2] * 0.0722, z = (v[0] * 0.0193 + v[1] * 0.1192 + v[2] * 0.9505) / 1.08883;
  function f(t) { return t > 0.008856 ? Math.pow(t, 1 / 3) : 7.787 * t + 16 / 116; }
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}
var SPD = (function () { var L = SPCOL.map(lab); return L.map(function (a) { return L.map(function (b) { return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2) + Math.pow(a[2] - b[2], 2)); }); }); })();
// 맞닿은 댁끼리 색이 가장 멀어지게. 같은 판은 늘 같은 결과
function looks(reg, n, m) {
  var E = [], seen = {}, r, c;
  for (r = 0; r < n; r++) for (c = 0; c < n; c++) [[0, 1], [1, 0]].forEach(function (d) {
    var r2 = r + d[0], c2 = c + d[1]; if (r2 >= n || c2 >= n) return; var a = reg[r][c], b = reg[r2][c2]; if (a === b) return;
    var k = Math.min(a, b) + ',' + Math.max(a, b); if (!seen[k]) { seen[k] = 1; E.push([a, b]); }
  });
  var L = []; for (var i = 0; i < m; i++) L.push(i % SPCOL.length);
  function score() { var mn = 999, sum = 0; E.forEach(function (e) { var d = SPD[L[e[0]]][L[e[1]]]; if (d < mn) mn = d; sum += Math.min(d, 45); }); return mn * 1000 + sum; }
  var best = score(), moved = true, guard = 0;
  while (moved && guard++ < 40) { moved = false;
    for (var a = 0; a < m; a++) for (var b = a + 1; b < m; b++) { var t = L[a]; L[a] = L[b]; L[b] = t; var s = score(); if (s > best + 0.01) { best = s; moved = true; } else { t = L[a]; L[a] = L[b]; L[b] = t; } } }
  return L;
}
var ARW = { r: 0, d: 90, l: 180, u: 270 };
window.spStart = function (i) {
  if (!STG[i]) return;
  routeExit(); duck(false);
  var S = STG[i], n = S.n, q = S.q || 1, reg = S.reg, m = 0;
  reg.forEach(function (row) { row.forEach(function (g) { if (g + 1 > m) m = g + 1; }); });
  daily = { sp: true, stage: i, wabs: WABS, wk: WABS + ':' + (WK.v || ''), Z: ['특별 순회'] };
  var cl = [], fx = [];
  for (var y = 0; y < n; y++) { cl.push(new Array(n).fill(null)); fx.push(new Array(n).fill(null)); }
  (S.clues || []).forEach(function (k) { cl[k.r][k.c] = k; });
  if (S.kaethe) fx[S.kaethe[0]][S.kaethe[1]] = '케테';
  if (S.martha) fx[S.martha[0]][S.martha[1]] = '마르타';
  P = { n: n, m: m, reg: reg, sol: [], carts: [], big: -1, staff: [1, 2, 3, 4, 5, 6, 7, 8, 9], need: n * q,
    sp: { q: q, torus: !!S.torus, sep: !!S.sep, diag: !!S.diag, lonely: !!S.lonely, kaethe: S.kaethe || null, martha: S.martha || null, feud: S.feud || null, clues: S.clues || [], cl: cl, fx: fx, si: i } };
  sayHold = 0;
  state = []; undoStack = []; redoStack = []; moves = 0; hints = 0; done = false; busy = false; mistakes = 0; extraUsed = false; lastTap = null; slips = 0; hintPen = 0; tAcc = 0; tStart = Date.now();
  for (var r = 0; r < n; r++) state.push(new Array(n).fill(0));
  spFix();
  notes = state.map(function (row) { return row.map(function () { return 0; }); }); memoOn = false;
  var L = looks(reg, n, m), fams = FAMILIES.slice();
  houseOf = []; for (var g = 0; g < m; g++) houseOf.push({ name: (g < CANON.length ? CANON[(g + i) % CANON.length] : fams[(g * 3 + i) % fams.length]) + ' 댁', color: SPCOL[L[g]], pat: PATTERNS[L[g] % PATTERNS.length] });
  var gap = 2;
  boardEl.style.setProperty('--gap', gap + 'px');
  boardEl.style.gridTemplateColumns = 'repeat(' + n + ', minmax(0, 1fr))';
  boardEl.style.gridTemplateRows = 'repeat(' + n + ', minmax(0, 1fr))';
  boardEl.classList.toggle('tor', P.sp.torus);
  boardEl.innerHTML = '';
  for (r = 0; r < n; r++) for (var c = 0; c < n; c++) {
    var d = document.createElement('div'), k = cl[r][c];
    d.className = 'cell'; d.dataset.r = r; d.dataset.c = c; d.tabIndex = 0; d.setAttribute('role', 'button');
    var H = houseOf[reg[r][c]];
    d.style.backgroundColor = H.color; d.style.backgroundImage = H.pat[0]; if (H.pat[1]) d.style.backgroundSize = H.pat[1];
    if (k) {
      d.classList.add('cart', 'spc', k.t === 'h' ? 'hole' : 'sign');
      if (k.t === 'a') d.innerHTML = '<span class="sg"><svg viewBox="-10 -10 20 20"><g transform="rotate(' + ARW[k.v] + ')"><path d="M-7 0H5M0 -5.5L6 0L0 5.5" stroke="#5a3510" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g></svg></span>';
      if (k.t === 'n') d.innerHTML = '<span class="sg nm">' + k.v + '</span>';
      d.setAttribute('aria-label', (r + 1) + '행 ' + (c + 1) + '열, ' + (k.t === 'h' ? '빈집' : k.t === 'a' ? '이정표' : '소문난 집 ' + k.v));
    } else if (fx[r][c]) {
      d.classList.add('cart', 'spc', 'fixed');
      d.innerHTML = '<span class="piece" style="background-image:url(img/staff-' + (fx[r][c] === '케테' ? 3 : 7) + '.webp)"></span><span class="tag">' + fx[r][c] + '</span>';
      d.setAttribute('aria-label', (r + 1) + '행 ' + (c + 1) + '열, ' + fx[r][c]);
    }
    boardEl.appendChild(d);
  }
  boardEl.insertAdjacentHTML('beforeend', wallsSvg(n, reg, -1));
  if (P.sp.feud) {
    var cr = '';
    P.sp.feud.forEach(function (f, fi) { f.forEach(function (g2) {
      for (var a = 0; a < n * n; a++) { var rr = Math.floor(a / n), cc = a % n; if (reg[rr][cc] === g2) {
        var x = cc + 0.2, yy = rr + 0.2;
        cr += '<circle cx="' + x + '" cy="' + yy + '" r="0.17" fill="' + (fi ? '#3c5aa6' : '#c2412a') + '" stroke="#fffaf0" stroke-width="0.03"/><text x="' + x + '" y="' + (yy + 0.065) + '" text-anchor="middle" font-size="0.19" fill="#fff" stroke="none">⚔</text>'; break; } }
    }); });
    boardEl.insertAdjacentHTML('beforeend', '<svg class="walls" viewBox="0 0 ' + n + ' ' + n + '" aria-hidden="true">' + cr + '</svg>');
  }
  $('houses').innerHTML = '';
  document.body.classList.add('sp');
  $('stage').innerHTML = '<b>특별 순회 · ' + (i + 1) + '단계</b>' + SPNAMES[i] + ' · ' + n + '×' + n + ' · <span class="num" id="spClock">0:00</span>';
  $('partner').classList.toggle('off', !save.react);
  renderMail();
  go('play');
  render();
  tutoClear(); tuto = null; $('tuto').hidden = true; fitBoard();
  armIdle();
  setTimeout(fitBoard, 80); setTimeout(fitBoard, 600);
  var resumed = wipBack(-1);
  if (resumed) { spFix(); render(); }
  memoSync();
  spLine(resumed ? '아까 하던 자리 그대로예요.' : i === 0 ? RULES[WK.a].line + ' 한 번 누르면 X, 빠르게 한 번 더 누르거나 길게 누르면 관리원이 서요.' : i === 1 ? RULES[WK.b].line : i === 2 ? '이제 ' + wa(RULES[WK.a].name) + ' ' + ga(RULES[WK.b].name) + ' 같이 나와요.' : '이번 판은 제가 도와드릴 게 없어요. 다녀오세요, 지점장님.');
  clearInterval(clockT); clockT = setInterval(function () { var e = $('spClock'); if (!e || !daily || !daily.sp) { clearInterval(clockT); return; } e.textContent = clk(elapsed()); }, 500);
};
function spLine(t) { $('face').src = 'img/rina-base.webp'; bubbleEl.textContent = t; bubbleEl.classList.toggle('long', t.length > 30); sayHold = Date.now() + 2500; }
// 미리 서 있는 케테·마르타는 늘 서 있다
window.spFix = function () { if (!P || !P.sp) return; for (var r = 0; r < P.n; r++) for (var c = 0; c < P.n; c++) { if (P.sp.fx[r][c]) state[r][c] = 2; else if (P.sp.cl[r][c]) state[r][c] = 0; } };
window.spBlock = function (r, c) { return P && P.sp && (P.sp.cl[r][c] || P.sp.fx[r][c]) ? { r: r, c: c, k: 0, sp: 1 } : null; };

// ── 판정 ──
function dd(a, b) { var x = Math.abs(a - b); return P.sp.torus ? Math.min(x, P.n - x) : x; }
function wraps(a, b) { return P.sp.torus && Math.abs(a - b) > 1 && Math.abs(a - b) === P.n - 1; }
function isAt(p, r, c) { return p && p[0] === r && p[1] === c; }
function clashKind(r1, c1, r2, c2) {
  var S = P.sp, dr = dd(r1, r2), dc = dd(c1, c2), ch = Math.max(dr, dc);
  if (S.kaethe && dr === 1 && dc === 1 && (isAt(S.kaethe, r1, c1) || isAt(S.kaethe, r2, c2))) return null;
  if (S.martha && ch <= 2 && (isAt(S.martha, r1, c1) || isAt(S.martha, r2, c2))) return 'martha';
  if (S.lonely && ch <= 2) return 'lonely';
  if (ch <= 1) return (wraps(r1, r2) || wraps(c1, c2)) ? 'wrap' : 'near';
  if (S.feud && ch <= 2) { var g = P.reg[r1][c1], h = P.reg[r2][c2]; for (var i = 0; i < S.feud.length; i++) { var f = S.feud[i]; if ((f[0] === g && f[1] === h) || (f[0] === h && f[1] === g)) return 'feud'; } }
  return null;
}
function nbrs(r, c) { var out = [], n = P.n; for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { if (!a && !b) continue; var rr = r + a, cc = c + b; if (P.sp.torus) { rr = (rr + n) % n; cc = (cc + n) % n; } if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue; out.push([rr, cc]); } return out; }
window.spConflicts = function () {
  var S = P.sp, n = P.n, q = S.q, pcs = [], bad = {}, kinds = {}, row = new Array(n).fill(0), col = new Array(n).fill(0), grp = new Array(P.m).fill(0), i, j;
  function hit(p, k) { var key = p[0] + ',' + p[1]; bad[key] = true; kinds[key] = kinds[key] || k; }
  for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (state[r][c] === 2) { pcs.push([r, c]); row[r]++; col[c]++; grp[P.reg[r][c]]++; }
  for (i = 0; i < pcs.length; i++) for (j = i + 1; j < pcs.length; j++) { var k = clashKind(pcs[i][0], pcs[i][1], pcs[j][0], pcs[j][1]); if (k) { hit(pcs[i], k); hit(pcs[j], k); } }
  if (S.sep) for (i = 0; i < pcs.length; i++) for (j = i + 1; j < pcs.length; j++) { var a = pcs[i], b = pcs[j]; if (P.reg[a[0]][a[1]] === P.reg[b[0]][b[1]] && (a[0] === b[0] || a[1] === b[1])) { hit(a, 'sep'); hit(b, 'sep'); } }
  if (S.diag) { var d1 = {}, d2 = {}; pcs.forEach(function (p) { (d1[p[0] + p[1]] = d1[p[0] + p[1]] || []).push(p); (d2[p[0] - p[1]] = d2[p[0] - p[1]] || []).push(p); });
    [d1, d2].forEach(function (D) { Object.keys(D).forEach(function (k2) { if (D[k2].length > q) D[k2].forEach(function (p) { hit(p, 'diag'); }); }); }); }
  pcs.forEach(function (p) { if (row[p[0]] > q || col[p[1]] > q) hit(p, 'row'); if (grp[P.reg[p[0]][p[1]]] > q) hit(p, 'house'); });
  if (S.kaethe) { var kb = pcs.filter(function (p) { return dd(p[0], S.kaethe[0]) === 1 && dd(p[1], S.kaethe[1]) === 1; });
    if (kb.length > 1) kb.forEach(function (p) { hit(p, 'kaethe'); }); else if (pcs.length === n * q && kb.length !== 1) hit(S.kaethe, 'kaethe'); }
  var full0 = pcs.length === n * q && !Object.keys(bad).length;
  S.clues.forEach(function (k2) {
    if (k2.t === 'n') { var mm = nbrs(k2.r, k2.c).filter(function (x) { return state[x[0]][x[1]] === 2; }).length; if (mm > k2.v || (full0 && mm !== k2.v)) hit([k2.r, k2.c], 'count'); }
    if (k2.t === 'a' && full0) { var D = { u: [-1, 0], d: [1, 0], l: [0, -1], r: [0, 1] }[k2.v], aa = k2.r + D[0], bb = k2.c + D[1], ok = false;
      while (aa >= 0 && bb >= 0 && aa < n && bb < n) { if (state[aa][bb] === 2) { ok = true; break; } aa += D[0]; bb += D[1]; }
      if (!ok) hit([k2.r, k2.c], 'arrow'); }
  });
  // 1·2단계에서만 왜 걸렸는지 말해 준다. 그 뒤로는 빨간 표시만
  if (S.si >= 2) Object.keys(kinds).forEach(function (key) { kinds[key] = 'spClash'; });
  else Object.keys(kinds).forEach(function (key) { kinds[key] = 'sp_' + kinds[key]; });
  return { bad: bad, kinds: kinds, count: pcs.length, cartBad: {}, full: {}, short: false };
};
// 이미 못 서게 된 칸 (메모 관리원 정리용, 1·2단계는 어둡게 표시)
window.spShut = function () {
  var S = P.sp, n = P.n, q = S.q, row = [], col = [], grp = [], out = [], d1 = {}, d2 = {}, r, c, i;
  for (i = 0; i < n; i++) { row.push(0); col.push(0); out.push(new Array(n).fill(false)); }
  for (i = 0; i < P.m; i++) grp.push(0);
  for (r = 0; r < n; r++) for (c = 0; c < n; c++) if (state[r][c] === 2) { row[r]++; col[c]++; grp[P.reg[r][c]]++; d1[r + c] = (d1[r + c] || 0) + 1; d2[r - c] = (d2[r - c] || 0) + 1; }
  for (r = 0; r < n; r++) for (c = 0; c < n; c++) {
    if (S.cl[r][c]) { out[r][c] = true; continue; }
    if (state[r][c] === 2) {
      nbrs(r, c).forEach(function (x) { if (!(S.kaethe && isAt(S.kaethe, r, c) && dd(x[0], r) === 1 && dd(x[1], c) === 1)) out[x[0]][x[1]] = true; });
      if (S.lonely || isAt(S.martha, r, c)) for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) { var rr = r + a, cc = c + b; if (S.torus) { rr = (rr + n) % n; cc = (cc + n) % n; } if (rr >= 0 && cc >= 0 && rr < n && cc < n) out[rr][cc] = true; }
      if (S.sep) for (var k = 0; k < n; k++) { if (P.reg[r][k] === P.reg[r][c]) out[r][k] = true; if (P.reg[k][c] === P.reg[r][c]) out[k][c] = true; }
    }
    if (row[r] >= q || col[c] >= q || grp[P.reg[r][c]] >= q) out[r][c] = true;
    if (S.diag && ((d1[r + c] || 0) >= q || (d2[r - c] || 0) >= q)) out[r][c] = true;
  }
  // 마르타 둘레, 사이 나쁜 집안 둘레도 막힌다
  if (S.martha) for (var a2 = -2; a2 <= 2; a2++) for (var b2 = -2; b2 <= 2; b2++) { var r2 = S.martha[0] + a2, c2 = S.martha[1] + b2; if (S.torus) { r2 = (r2 + n) % n; c2 = (c2 + n) % n; } if (r2 >= 0 && c2 >= 0 && r2 < n && c2 < n) out[r2][c2] = true; }
  return out;
};
window.spPaint = function () {
  if (!P || !P.sp) return;
  var on = P.sp.si < 2 && !done, sh = on ? spShut() : null;
  for (var r = 0; r < P.n; r++) for (var c = 0; c < P.n; c++) { var el = cellEl(r, c); if (el.classList.contains('cart')) continue; el.classList.toggle('blk', !!(sh && state[r][c] === 0 && !notes[r][c] && sh[r][c])); }
};
window.spStaff = function (r, c) { return (r * 7 + c * 3) % 9 + 1; };

// ── 끝 ──
var AFTER = ['', '', '판이 한 칸 커져요.', '', '마지막이에요. 백작가에서 부르셨어요.', ''];
window.spFinish = function () {
  petals(); done = true; clearTimeout(idleTimer); wipDrop(); clearInterval(clockT);
  if (tStart) { tAcc += Date.now() - tStart; tStart = null; }
  var si = daily.stage, t = elapsed(), first = !cur.best[si], better = first || t < cur.best[si];
  if ($('spClock')) $('spClock').textContent = clk(t);
  if (first) { cur.first = cur.first || {}; cur.first[si] = t; }
  if (better) cur.best[si] = t; cur.cleared[si] = 1; spStore();
  if (first) pushFirsts();
  for (var r = 0; r < P.n; r++) for (var c = 0; c < P.n; c++) if (state[r][c] === 2) { var w = cellEl(r, c); w.style.setProperty('--d', (r * 0.07) + 's'); w.classList.add('win'); }
  render(); spPaint();
  spLine(si === STG.length - 1 ? '이번 주 특별 순회를 전부 끝내셨어요!' : '다 돌았습니다, 지점장님.'); duck(true);
  setTimeout(function () { play('clear'); }, 150);
  var last = si === STG.length - 1;
  setTimeout(function () {
    veil('<h2>' + (si + 1) + '단계 통과 · ' + SPNAMES[si] + '</h2><div class="spbig num">' + clkKo(t) + '</div>' +
      '<p class="muted">' + (better && !first ? '최고 기록을 새로 썼어요!' : first ? '첫 통과 기록이에요. 이 기록이 순위에 올라가요.' : '최고 기록 ' + clkKo(cur.best[si])) + '</p>' +
      '<p>' + (last ? '리나: 지점장님… 이번 주 특별 순회를 전부 끝내셨어요! 백작가에서도 만족하실 거예요.' : (si === 1 ? '이제 ' + wa(RULES[WK.a].name) + ' ' + ga(RULES[WK.b].name) + ' 같이 나와요.' : si === 0 ? '다음은 ' + yeyo(RULES[WK.b].name) + '.' : AFTER[si] || '다음 판도 다녀오세요.')) + '</p>' +
      (last ? '' : '<button type="button" id="spNext">' + (si + 2) + '단계 · ' + SPNAMES[si + 1] + '</button>') + '<button type="button" class="ghost" id="spBack">단계 목록</button>');
    if ($('spNext')) $('spNext').onclick = function () { veilOff(); duck(false); spStart(si + 1); };
    $('spBack').onclick = function () { veilOff(); duck(false); go('special'); };
    play('stamp');
  }, P.n * 70 + 700);
};

// ── 이번 주 순위 ──
function nick() { return save.lbName || (function () { try { return localStorage.getItem('eunbangul-nick') || ''; } catch (e) { return ''; } })(); }
function cleanNick(v) { return String(v || '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/^[=+\-@\s]+/, '').trim().slice(0, 12); }
function pushFirsts() {
  if (!window.FB || !nick() || !cur) return Promise.resolve();
  cur.sent = cur.sent || {};
  var todo = Object.keys(cur.first || {}).filter(function (k) { return !cur.sent[k]; });
  return todo.reduce(function (p, k) { return p.then(function () { return FB.weekPush(WABS, nick(), Number(k), cur.first[k]).then(function (ok) { if (ok) { cur.sent[k] = 1; spStore(); } }); }); }, Promise.resolve()).catch(function () {});
}
function showRank() {
  if (!window.FB) return;
  pushFirsts().then(function () { return FB.weekBoard(WABS); }).then(function (b) {
    var f = b.full, el = $('spRank'); el.hidden = false;
    el.innerHTML = '<h3>이번 주 순위 · 완주(3~6단계 합)</h3><ol>' + (f.top.slice(0, 5).map(function (r) { return '<li class="' + (r.mine ? 'mine' : '') + '"><b class="num">' + r.rank + '</b><span></span><em class="num">' + clk(r.t) + '</em></li>'; }).join('') || '<li><span>아직 아무도 6단계까지 깨지 않았어요.</span></li>') + '</ol><p id="spMe"></p>';
    var spans = el.querySelectorAll('li span'); f.top.slice(0, 5).forEach(function (r, i) { spans[i].textContent = r.name; });
    if (!nick()) {
      $('spMe').innerHTML = '순위에 오르려면 이름을 정해 주세요. 실명은 쓰지 마세요.<span class="nk"><input id="spNk" maxlength="12" placeholder="순위표 이름"><button type="button" id="spNkOk">정하기</button></span>';
      $('spNkOk').onclick = function () { var v = cleanNick($('spNk').value); if (!v) return; save.lbName = v; store(); cur.sent = {}; spStore(); showRank(); };
      return;
    }
    $('spMe').textContent = (f.me ? '내 완주 ' + f.me.rank + '위 · ' + clk(f.me.t) : '') + (b.free.me ? (f.me ? ' · ' : '') + '1~2단계 ' + b.free.me.rank + '위 · ' + clk(b.free.me.t) : '') || '단계를 깨면 첫 통과 시간이 순위에 올라가요.';
  }, function () {});
}

$('spList').addEventListener('click', function (e) { var b = e.target.closest('.spst'); if (b && !b.disabled) spStart(Number(b.dataset.i)); });
$('spHead').addEventListener('click', function () { if (WK) showRules(); });
$('spRules').addEventListener('click', function () { if (WK) showRules(); });
$('spIntro').addEventListener('click', function () { if (WK) showIntro(); });
$('spVeil').addEventListener('click', function (e) { if (e.target === $('spVeil') && !done) veilOff(); });
})();
// 걸렸을 때 리나 대사 (1·2단계는 왜 걸렸는지, 3단계부터는 짧게)
(function () {
  var W = {
    near: '관리원끼리 붙었어요. 대각선도 안 돼요.', wrap: '둥근 영지라 끝과 끝도 이웃이에요. 반대편 끝 사람과 붙었어요.',
    sep: '한 댁의 두 사람은 같은 줄에 못 서요.', lonely: '외딴 집 주간이라 둘레 두 칸 안에 다른 관리원이 있으면 안 돼요.', martha: '마르타 둘레 두 칸 안엔 아무도 못 와요.',
    feud: '사이 나쁜 두 집안 관리원이 너무 가까워요.', kaethe: '케테 대각선 옆엔 딱 한 명만 붙어야 해요.', diag: '같은 대각선 줄에 너무 많이 섰어요.',
    count: '숫자 칸 둘레의 관리원 수가 숫자와 안 맞아요.', arrow: '이정표가 가리키는 쪽에 아무도 없어요.',
    row: '한 줄에 너무 많이 섰어요.', house: '한 댁에 너무 많이 보냈어요.'
  };
  Object.keys(W).forEach(function (k) { LINES['sp_' + k] = [W[k]]; FACE['sp_' + k] = 'flustered'; });
  LINES.spClash = ['거긴 안 돼요, 지점장님.', '어딘가 걸렸어요.', '빨갛게 떴어요.']; FACE.spClash = 'flustered';
})();
