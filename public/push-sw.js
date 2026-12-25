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
    icon: data.tag ? "/teacher-192.png?v=2" : "/favicon-192.png",
    badge: "/badge-96.png", // رسمة بيضا، الأندرويد بيعرضها جنب الساعة
    dir: "rtl",
    lang: "ar",
    tag: data.tag || "zr-launch",
    renotify: true,
    vibrate: [120, 60, 120],
    data: { url: data.url || "/" },
  };

  // بنسجّل الإشعار اتأخر قد إيه، عشان المنصة تعرف لو الموبايل هو اللي بيأخره
  const log = data.at ? caches.open("push-log").then((c) => c.put("/push-log", new Response(JSON.stringify({ sent: data.at, got: Date.now() })))).catch(() => {}) : null;
  event.waitUntil(Promise.all([self.registration.showNotification(title, options), log]));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clients) => {
      // نفس الصفحة مفتوحة؟ نرجّعه ليها. وغير كده أي صفحة مفتوحة، إلا الامتحان عشان مايطلعش منه
      const same = clients.find((c) => c.url === url);
      const free = same || clients.find((c) => !/\/dashboard\/(exams\/|homework\/|mistakes-review)/.test(c.url));
      if (free) {
        try {
          if (!same) await free.navigate(url);
          return await free.focus();
        } catch (e) { /* نفتحها جديدة */ }
      }
      return self.clients.openWindow(url);
    })
  );
});
