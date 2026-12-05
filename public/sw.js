// Service worker de la version web de Brico Loc.
// Sert uniquement à afficher les notifications (Android, iPhone avec le site sur l'écran d'accueil)
// et à rouvrir l'app quand on touche une notification.

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evenement) => evenement.waitUntil(self.clients.claim()));

// Toucher la notification : on remet l'app au premier plan (ou on l'ouvre)
self.addEventListener('notificationclick', (evenement) => {
    evenement.notification.close();
    evenement.waitUntil(
        self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((fenetres) => {
            if (fenetres.length > 0) return fenetres[0].focus();
            return self.clients.openWindow('/');
        })
    );
});
