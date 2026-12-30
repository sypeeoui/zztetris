// PWA wiring shared by every ZZTetris entry point.
//
// Registers the service worker that precaches the shell, so the client is
// installable and boots offline on desktop as well as on the mobile shell.
// index.html picks the manifest that matches the device; this file only keeps
// the registration, the update checks and the update reload in one place.
(function () {
	'use strict';

	// The shell version comes from this script's own ?v= query, so a new
	// release always registers a new worker URL and never reuses a CDN-cached
	// copy of sw.js. Keep it in sync with pwa.js?v= in index.html and
	// replay.html.
	const SHELL_VERSION = (() => {
		try {
			const src = (document.currentScript && document.currentScript.src) || '';
			return new URL(src, location.href).searchParams.get('v') || '0';
		} catch (error) {
			return '0';
		}
	})();

	// Also put the SW cache version in the registration URL. The CDN caches
	// sw.js by full URL for hours, so the pair must never be reused with new
	// content. Keep this in sync with CACHE_VERSION in sw.js.
	const SW_CACHE_VERSION = 'zztetris-mobile-bcb27265';

	const params = new URLSearchParams(location.search);

	if (!('serviceWorker' in navigator)) return;

	// Reload once when a newer worker takes control, so an update does not
	// need the user to close and reopen the installed app.
	const hadController = !!navigator.serviceWorker.controller;
	let reloading = false;
	navigator.serviceWorker.addEventListener('controllerchange', () => {
		if (!hadController || reloading) return;
		reloading = true;
		location.reload();
	});

	if (params.has('nosw') || !/^https?:$/.test(location.protocol)) return;

	window.addEventListener('load', () => {
		navigator.serviceWorker
			.register(
				'sw.js?v=' +
					encodeURIComponent(SHELL_VERSION) +
					'&c=' +
					encodeURIComponent(SW_CACHE_VERSION),
				{ updateViaCache: 'none' }
			)
			.then((registration) => {
				const check = () => registration.update().catch(() => {});
				document.addEventListener('visibilitychange', () => {
					if (!document.hidden) check();
				});
				window.addEventListener('online', check);
				setInterval(check, 15 * 60 * 1000);
			})
			.catch(() => {});
	});
})();
