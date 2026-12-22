// 은방울 순위표: Firebase(익명 로그인 + Firestore)를 SDK 없이 REST로 부른다. 본 게임과 특별 순회 페이지가 같이 쓴다
(function () {
  'use strict';
  var CFG = { apiKey: 'AIzaSyDo9CEsSsyRakmMPkVCIQy_dfgt7cn9i3g', projectId: 'eunbangul-2498f' };
  var DB = 'https://firestore.googleapis.com/v1/projects/' + CFG.projectId + '/databases/(default)/documents/';
  var TK = 'eunbangul-fb';
  var EPOCH = Date.UTC(2026, 11, 6, 15); // 특별 주간 순회 1주차 시작 (2026-12-07 00:00 한국 시간)
  var FB = window.FB = {};
  if (/[?&]fbmock=1/.test(location.search)) FB.mock = {};
  function load() { try { return JSON.parse(localStorage.getItem(TK) || 'null'); } catch (e) { return null; } }
  function keep(t) { try { localStorage.setItem(TK, JSON.stringify(t)); } catch (e) {} }
  var tok = load(), pend = null;
  // 로그인: 처음이면 익명 계정을 만들고, 한 시간마다 토큰을 새로 받는다
  FB.auth = function () {
    if (FB.mock) { if (!tok || !tok.uid) { tok = { uid: 'u' + Math.random().toString(36).slice(2, 10) }; keep(tok); } return Promise.resolve(tok.uid); }
    if (tok && tok.idToken && tok.exp > Date.now() + 60000) return Promise.resolve(tok.uid);
    if (pend) return pend;
    var p = tok && tok.refreshToken
      ? fetch('https://securetoken.googleapis.com/v1/token?key=' + CFG.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(tok.refreshToken) })
        .then(function (r) { if (!r.ok) throw new Error('refresh'); return r.json(); })
        .then(function (d) { return { uid: d.user_id, idToken: d.id_token, refreshToken: d.refresh_token, exp: Date.now() + Number(d.expires_in) * 1000 }; })
      : fetch('https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=' + CFG.apiKey, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ returnSecureToken: true }) })
        .then(function (r) { if (!r.ok) throw new Error('signup'); return r.json(); })
        .then(function (d) { return { uid: d.localId, idToken: d.idToken, refreshToken: d.refreshToken, exp: Date.now() + Number(d.expiresIn) * 1000 }; });
    pend = p.then(function (t) { tok = t; keep(t); pend = null; return t.uid; }, function (e) { pend = null; if (tok && tok.refreshToken && /refresh/.test(e.message)) { tok = null; keep(null); } throw e; });
    return pend;
  };
  FB.uid = function () { return tok && tok.uid || null; };
  // Firestore 값 <-> 보통 값
  function enc(v) {
    if (typeof v === 'number') return { integerValue: String(Math.round(v)) };
    if (typeof v === 'string') return { stringValue: v };
    if (v && typeof v === 'object') { var f = {}; Object.keys(v).forEach(function (k) { f[k] = enc(v[k]); }); return { mapValue: { fields: f } }; }
    return { nullValue: null };
  }
  function dec(v) {
    if (!v) return null;
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('stringValue' in v) return v.stringValue;
    if ('mapValue' in v) { var o = {}, f = v.mapValue.fields || {}; Object.keys(f).forEach(function (k) { o[k] = dec(f[k]); }); return o; }
    return null;
  }
  function docOut(d) { var o = dec({ mapValue: { fields: d.fields || {} } }); o.id = d.name.split('/').pop(); return o; }
  function hdr() { var h = { 'Content-Type': 'application/json' }; if (tok && tok.idToken) h.Authorization = 'Bearer ' + tok.idToken; return h; }
  // 시험용: ?fbmock=1 이면 서버 대신 이 페이지 안 메모리에 쓴다
  function mockColl(path) { return FB.mock[path] = FB.mock[path] || {}; }
  // 쓰기: fields 중 mask에 적힌 것만 바꾼다. onlyNew면 처음일 때만
  FB.put = function (path, fields, mask, onlyNew) {
    return FB.auth().then(function () {
      if (FB.mock) { var i = path.lastIndexOf('/'), c = mockColl(path.slice(0, i)), id = path.slice(i + 1); if (onlyNew && c[id]) return false; var cur = c[id] || {}; (mask || Object.keys(fields)).forEach(function (k) { var ks = k.split('.'), o = cur, s = fields; for (var j = 0; j < ks.length - 1; j++) { o = o[ks[j]] = o[ks[j]] || {}; s = s[ks[j]]; } o[ks[ks.length - 1]] = s[ks[ks.length - 1]]; }); c[id] = cur; return true; }
      var q = (mask || Object.keys(fields)).map(function (k) { return 'updateMask.fieldPaths=' + encodeURIComponent(k); });
      if (onlyNew) q.push('currentDocument.exists=false');
      return fetch(DB + path + '?' + q.join('&'), { method: 'PATCH', headers: hdr(), body: JSON.stringify({ fields: enc(fields).mapValue.fields }) })
        .then(function (r) { if (r.ok) return true; if (r.status === 400 || r.status === 403 || r.status === 409) return false; throw new Error('put ' + r.status); });
    });
  };
  FB.get = function (path) {
    if (FB.mock) { var i = path.lastIndexOf('/'), d = mockColl(path.slice(0, i))[path.slice(i + 1)]; return Promise.resolve(d ? JSON.parse(JSON.stringify(d)) : null); }
    return FB.auth().then(function () { return fetch(DB + path, { headers: hdr() }); }).then(function (r) { if (r.status === 404) return null; if (!r.ok) throw new Error('get ' + r.status); return r.json().then(docOut); });
  };
  // 모음 전체(주간 순위처럼 합계를 이쪽에서 셀 때)
  FB.list = function (coll) {
    if (FB.mock) { var c = mockColl(coll); return Promise.resolve(Object.keys(c).map(function (k) { var o = JSON.parse(JSON.stringify(c[k])); o.id = k; return o; })); }
    var all = [];
    function page(tokn) {
      return fetch(DB + coll + '?pageSize=300' + (tokn ? '&pageToken=' + encodeURIComponent(tokn) : ''), { headers: hdr() })
        .then(function (r) { if (!r.ok) throw new Error('list ' + r.status); return r.json(); })
        .then(function (d) { (d.documents || []).forEach(function (x) { all.push(docOut(x)); }); return d.nextPageToken && all.length < 3000 ? page(d.nextPageToken) : all; });
    }
    // 읽기 전에 토큰부터 살린다(한 시간 지나면 만료돼서 읽기가 거절됨)
    return FB.auth().then(function () { return page(''); });
  };
  // 한 필드로 줄 세우기
  FB.top = function (parent, field, desc, limit) {
    if (FB.mock) return FB.list(parent + '/entries').then(function (a) { return a.sort(function (x, y) { return desc ? y[field] - x[field] : x[field] - y[field]; }).slice(0, limit); });
    var body = { structuredQuery: { from: [{ collectionId: 'entries' }], orderBy: [{ field: { fieldPath: field }, direction: desc ? 'DESCENDING' : 'ASCENDING' }], limit: limit } };
    return FB.auth().then(function () { return fetch(DB + parent + ':runQuery', { method: 'POST', headers: hdr(), body: JSON.stringify(body) }); })
      .then(function (r) { if (!r.ok) throw new Error('query ' + r.status); return r.json(); })
      .then(function (a) { return a.filter(function (x) { return x.document; }).map(function (x) { return docOut(x.document); }); });
  };
  // ── 날짜 ──
  FB.weekAbs = function () { var m = /[?&]week=(\d+)/.exec(location.search); if (m) return Number(m[1]) - 1; return Math.floor((Date.now() - EPOCH) / (7 * 864e5)); };
  FB.monthKey = function () { var d = new Date(Date.now() + 9 * 3600e3); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0'); };
  // ── 특별 주간 순회 ──
  // 기록은 단계별 첫 통과 시간만(t.s0~s5). 순위는 1~2단계 합(누구나)과 3~6단계 합(완주)
  FB.weekPush = function (wabs, nick, stage, sec) {
    if (!nick) return Promise.resolve(false);
    var t = {}; t['s' + stage] = sec;
    return FB.auth().then(function (uid) { return FB.put('weeks/' + wabs + '/entries/' + uid, { nick: nick, t: t }, ['nick', 't.s' + stage]); });
  };
  FB.weekBoard = function (wabs) {
    return FB.list('weeks/' + wabs + '/entries').then(function (a) {
      var me = FB.uid(), free = [], full = [];
      a.forEach(function (x) { var t = x.t || {}, mine = x.id === me;
        if (t.s0 && t.s1) free.push({ name: x.nick, t: t.s0 + t.s1, mine: mine });
        if (t.s2 && t.s3 && t.s4 && t.s5) full.push({ name: x.nick, t: t.s2 + t.s3 + t.s4 + t.s5, mine: mine }); });
      function rank(l) { l.sort(function (p, q) { return p.t - q.t; }); l.forEach(function (r, i) { r.rank = i + 1; }); return { top: l.slice(0, 50), me: l.filter(function (r) { return r.mine; })[0] || null, total: l.length }; }
      return { free: rank(free), full: rank(full) };
    });
  };
})();
