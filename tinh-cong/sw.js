// Lưu app vào máy để chạy khi không có mạng. Đổi VER mỗi lần cập nhật app.
const VER = "tinh-cong-v2";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./icon-180.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  // Trang chính: có mạng thì lấy bản mới, mất mạng thì dùng bản đã lưu
  if (req.mode === "navigate") {
    const net = fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VER).then(c => c.put("./index.html", cp)); } return r; });
    // Mạng yếu quá 3 giây thì mở bản đã lưu luôn, bản mới vẫn được lưu cho lần sau
    const slow = new Promise(res => setTimeout(() => caches.match("./index.html").then(h => h && res(h)), 3000));
    e.respondWith(Promise.race([net, slow]).catch(() => caches.match("./index.html")));
    return;
  }
  // Các file khác (icon, phông chữ): dùng bản đã lưu, chưa có thì tải và lưu lại
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(r => {
      if (r && (r.ok || r.type === "opaque")) { const cp = r.clone(); caches.open(VER).then(c => c.put(req, cp)); }
      return r;
    }))
  );
});
