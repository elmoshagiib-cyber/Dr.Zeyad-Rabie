/* إشعارات منصة مستر زياد ربيع — بيتحمّل جوه الـ Service Worker عن طريق importScripts في vite.config.ts */

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "منصة مستر زياد ربيع";
  const options = {
    body: data.body || "المنصة فتحت! ادخل دلوقتي.",
    icon: "/favicon-192.png",
    badge: "/favicon-192.png",
    dir: "rtl",
    lang: "ar",
    tag: data.tag || "zr-launch",
    renotify: true,
    data: { url: data.url || "/" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    })
  );
});
