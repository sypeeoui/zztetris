// Service worker for the ZZTetris PWA.
//
// Bump CACHE_VERSION whenever the shell or wasm changes so installed clients
// pick up the new files. Every entry point is precached, so the client is
// installable and usable offline on desktop as well as on the mobile shell.
// The 23 MB legal-boards database is not precached at install; it is cached on
// first use instead, so it is already there the next time the analyzer runs
// offline.
const CACHE_VERSION = 'zztetris-mobile-bcb27265';

const ASSETS = [
	'./index.html',
	'./index.html?mobile=1',
	'./manifest.webmanifest',
	'./manifest-desktop.webmanifest',
	'./engine.config.json',
	'./pwa.js?v=68c99f29',
	'./styles/mobile.css?v=30642f7f',
	'./styles/zztetris.css?v=bfe3074a',
	'./styles/replay.css?v=b7d0e65f',
	'./styles/replay-mobile.css?v=8282d2f7',
	'./replay.html',
	'./replay.js?v=b8b8dd04',
	'./replay-api.js?v=b9cad92a',
	'./sound-pack.js?v=301d613c',
	'./replay-audio.js?v=f8546c48',
	'./replay-practice.js?v=f5bf202b',
	'./replay-common.js?v=d1a96517',
	'./replay-engine.js?v=db2dd99e',
	'./styles/paint_bucket.css',
	'./styles/import_export.css',
	'./styles/board_settings.css',
	'./mobile.js?v=e0394569',
	'./base.js?v=5b8c191e',
	'./zztetris.js?v=8231185f',
	'./stats-config.js?v=77512383',
	'./stats-core.js?v=c13feafa',
	'./stats.js?v=e29c2d2f',
	'./keybinds.js?v=d3dc5230',
	'./practice-settings.js?v=117fe58a',
	'./attack-sim.js?v=ae779f30',
	'./auto-lock.js?v=dcd657d6',
	'./rotationSystem.js',
	'./io.js',
	'./utils.js?v=0bc83c94',
	'./tetris-fumen.js',
	'./tetrio.js',
	'./engineWorker.js?v=60aa5796',
	'./fourwide-core.js?v=57784f1b',
	'./fourwideWorker.js?v=d75a36be',
	'./assets/vendor/jquery.min.js',
	'./assets/vendor/animate.min.css',
	'./assets/icons/dark.svg',
	'./assets/icons/icon-192.png',
	'./assets/icons/icon-512.png',
	'./assets/icons/icon-maskable-512.png',
	'./assets/fonts/Muroslant.otf',
	'./assets/fonts/Sunmoreslantfree-DOMDx.ttf',
	'./assets/fonts/MikadoMedium.ttf',
	'./assets/pieceSprite/grid.png',
	'./assets/pieceSprite/i.png',
	'./assets/pieceSprite/j.png',
	'./assets/pieceSprite/l.png',
	'./assets/pieceSprite/o.png',
	'./assets/pieceSprite/s.png',
	'./assets/pieceSprite/t.png',
	'./assets/pieceSprite/z.png',
	'./wasm/fusion_engine.js',
	'./wasm/fusion_engine_bg.wasm?v=ca5a1172',
	'./wasm/falcon_2.js',
	'./wasm/falcon_2_bg.wasm?v=c98578a1',
	'./wasm/cold_clear_2.js',
	'./wasm/cold_clear_2_bg.wasm?v=871c7ba8',
	'./pc_setups.json',
	'./pc-solver/worker.js?v=844e1b46',
	'./pc-solver/pkg/gomen.js',
	'./pc-solver/pkg/gomen_bg.wasm',
	'./assets/sfx/ClearSpin.wav?v=27fcad1f',
	'./assets/sfx/ClearTetra.wav?v=f48380fa',
	'./assets/sfx/CountdownFinish.wav?v=78e15176',
	'./assets/sfx/Countdown.wav?v=4b4c0c01',
	'./assets/sfx/FinesseFault.wav?v=a260b135',
	'./assets/sfx/Finish.wav?v=1b4aa530',
	'./assets/sfx/GarbageLarge.wav?v=6166f662',
	'./assets/sfx/GarbageLight.wav?v=c3273188',
	'./assets/sfx/GarbageMed.wav?v=184bbae6',
	'./assets/sfx/HardDrop.wav?v=1952b7d9',
	'./assets/sfx/Hold.wav?v=38c3a6d1',
	'./assets/sfx/IncomingLarge.wav?v=c2bc21e0',
	'./assets/sfx/IncomingLight.wav?v=33fbdab9',
	'./assets/sfx/IncomingMed.wav?v=7d82d4ee',
	'./assets/sfx/LockDelay.wav?v=361b2858',
	'./assets/sfx/Move.wav?v=7a06b53c',
	'./assets/sfx/PerfectClear.wav?v=62fb36cf',
	'./assets/sfx/Rotate.wav?v=abc17339',
	'./assets/sfx/SlowDown.wav?v=65a72722',
	'./assets/sfx/SoftDrop.wav?v=d65a283f',
	'./assets/sfx/TopOut.wav?v=b82c31c6',
	'./assets/sfx/TSpin1.wav?v=0173cf5f',
	'./assets/sfx/Woosh1.wav?v=25969f54',
	'./assets/sfx/Woosh3.wav?v=18b13b7d',
];

self.addEventListener('install', (event) => {
	event.waitUntil(
		caches
			.open(CACHE_VERSION)
			.then((cache) => Promise.allSettled(ASSETS.map((url) => cache.add(url))))
			.then(() => self.skipWaiting())
	);
});

self.addEventListener('activate', (event) => {
	event.waitUntil(
		caches
			.keys()
			.then((keys) =>
				Promise.all(keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key)))
			)
			.then(() => self.clients.claim())
	);
});

// The shell to serve for a navigation: the replay viewer for replay.html, the
// mobile shell for ?mobile=1, the desktop client for everything else.
function shellFor(url) {
	if (url.pathname.endsWith('/replay.html') || url.pathname.endsWith('replay.html')) {
		return './replay.html';
	}
	if (url.searchParams.get('mobile') === '1') return './index.html?mobile=1';
	return './index.html';
}

self.addEventListener('fetch', (event) => {
	const request = event.request;
	if (request.method !== 'GET') return;

	const url = new URL(request.url);
	if (url.origin !== self.location.origin) return;
	// The replay proxy has its own TTL cache; the service worker must not
	// freeze its responses forever.
	if (url.pathname.endsWith('tetrio-proxy.php')) return;

	// Every other same-origin GET is cacheable, including the 23 MB
	// legal-boards database: it is not precached, but caching it on first use
	// keeps the perfect-clear analyzer working offline afterwards.

	// Navigations are network-first so an online launch always sees a new
	// index.html and its versioned assets. Cached shell is the offline fallback.
	if (request.mode === 'navigate') {
		const shell = shellFor(url);
		event.respondWith(
			fetch(request)
				.then((response) => {
					if (response && response.ok) {
						const copy = response.clone();
						caches.open(CACHE_VERSION).then((cache) => {
							cache.put(shell, copy);
						});
					}
					return response;
				})
				.catch(() =>
					caches
						.match(shell)
						.then((cached) => cached || caches.match('./index.html'))
				)
		);
		return;
	}

	event.respondWith(
		caches.match(request).then((cached) => {
			if (cached) return cached;
			return fetch(request)
				.then((response) => {
					if (response && response.ok) {
						const copy = response.clone();
						caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
					}
					return response;
				})
				.catch(() => new Response('', { status: 504, statusText: 'Offline' }));
		})
	);
});
