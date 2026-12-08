const CACHE_NAME = 'jp-agenda-v2';

const APP_FILES = [
  './prueba-v15.html',
  './jp-gestion-v9.webmanifest'
];

const OPTIONAL_FILES = [
  './icon-192.png',
  './icon-512.png'
];

// INSTALACIÓN
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async cache => {
      await cache.addAll(APP_FILES);

      await Promise.all(
        OPTIONAL_FILES.map(file =>
          cache.add(file).catch(error => {
            console.warn('No se pudo guardar en caché:', file, error);
          })
        )
      );
    })
  );

  self.skipWaiting();
});

// ACTIVACIÓN
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// CACHÉ Y CONEXIÓN
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then(response => {
      return response || fetch(event.request);
    })
  );
});

// RECEPCIÓN DE NOTIFICACIONES PUSH
self.addEventListener('push', event => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    data = {
      body: event.data
        ? event.data.text()
        : 'Tienes un aviso pendiente'
    };
  }

  const title = data.title || 'JP Gestión · Recordatorio';

  const options = {
    body: data.body || data.titulo || 'Tienes un recordatorio pendiente',
    icon: './icon-192.png',
    badge: './icon-192.png',
    tag: data.tag || 'jp-recordatorio',
    data: {
      url: data.url || './prueba-v15.html'
    }
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// AL PULSAR UNA NOTIFICACIÓN
self.addEventListener('notificationclick', event => {
  event.notification.close();

  const targetUrl = new URL(
    event.notification.data?.url || './prueba-v15.html',
    self.location.origin
  ).href;

  event.waitUntil(
    self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then(clients => {
      for (const client of clients) {
        if (client.url.startsWith(self.location.origin)) {
          return client.focus();
        }
      }

      return self.clients.openWindow(targetUrl);
    })
  );
});
