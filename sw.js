// 63기 단계별 수업 스탭 구성검토 - 서비스워커
// 앱 파일을 바꿔 올렸는데 예전 화면이 보이면 아래 버전 숫자를 올리세요.
const CACHE = 'stage63-v7';
const SHELL = [
  './',
  './index.html',
  './index_63th_stage_staff.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
];

self.addEventListener('install', (e)=>{
  e.waitUntil(
    caches.open(CACHE)
      .then(c=> Promise.all(SHELL.map(u=> c.add(u).catch(()=>{}))))
      .then(()=> self.skipWaiting())
  );
});

self.addEventListener('activate', (e)=>{
  e.waitUntil(
    caches.keys()
      .then(keys=> Promise.all(keys.filter(k=> k.startsWith('stage63-') && k !== CACHE).map(k=> caches.delete(k))))
      .then(()=> self.clients.claim())
  );
});

self.addEventListener('fetch', (e)=>{
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);

  // 구글시트(Apps Script) 통신은 절대 캐시하지 않는다.
  if(url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com')) return;

  // 같은 사이트 파일: 네트워크 우선(항상 최신), 오프라인이면 캐시
  if(url.origin === self.location.origin){
    e.respondWith(
      fetch(req)
        .then(res=>{
          if(res && res.ok){
            const copy = res.clone();
            caches.open(CACHE).then(c=> c.put(req, copy));
          }
          return res;
        })
        .catch(()=> caches.match(req).then(r=> r || caches.match('./index_63th_stage_staff.html')))
    );
    return;
  }

  // 외부 라이브러리/폰트(엑셀 저장용 ExcelJS, 글꼴): 캐시 우선 + 백그라운드 갱신
  if(/(^|\.)jsdelivr\.net$|(^|\.)googleapis\.com$|(^|\.)gstatic\.com$/.test(url.hostname)){
    e.respondWith(
      caches.match(req).then(cached=>{
        const fetching = fetch(req).then(res=>{
          if(res && (res.ok || res.type === 'opaque')){
            const copy = res.clone();
            caches.open(CACHE).then(c=> c.put(req, copy));
          }
          return res;
        }).catch(()=> cached);
        return cached || fetching;
      })
    );
  }
});
