// 앱 화면(index.html)은 항상 서버의 최신 버전을 먼저 받아요. 연결이 안 되거나 4초 넘게 걸릴 때만 폰에 남겨 둔 마지막 화면을 써요
var C = 'app-shell-1', KEY = './index.html';
function isApp(u) { var b = new URL('./', self.location).pathname, p = new URL(u).pathname; return p === b || p === b + 'index.html'; }
function keep(res) { return caches.open(C).then(function (c) { return c.put(KEY, res); }).catch(function () {}); }
self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(fetch(KEY, { cache: 'no-store' }).then(function (r) { if (r.ok) return keep(r); }).catch(function () {}));
});
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || r.mode !== 'navigate') return;
  if (!isApp(r.url)) { e.respondWith(fetch(r.url, { cache: 'no-store', credentials: 'same-origin' }).catch(function () { return fetch(r); })); return; }
  var net = fetch(r.url, { cache: 'no-store', credentials: 'same-origin' });
  e.waitUntil(net.then(function (res) { if (res.ok) return keep(res.clone()); }).catch(function () {}));
  e.respondWith(new Promise(function (ok, no) {
    var done = false, old = function (err) { return caches.open(C).then(function (c) { return c.match(KEY); }).then(function (m) { if (done) return; if (m) { done = true; ok(m); } else if (err) { done = true; no(err); } }); };
    var t = setTimeout(function () { old(null); }, 4000);
    net.then(function (res) { clearTimeout(t); if (!done) { done = true; ok(res); } }, function (err) { clearTimeout(t); old(err); });
  }));
});
