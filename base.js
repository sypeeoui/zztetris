const print = console.log;
const LS = localStorage; // client side data storage
// Bumped whenever the analyzer changes so the running build is visible.
const ZZ_PC_BUILD = '2026-11-08T01:35';
console.log('ZZTetris PC analyzer build', ZZ_PC_BUILD);

function ctrlsPopup() { // opens a popup window with keybinds

	// Bump ?v when controls.html changes so an already-open popup reloads
	// instead of showing the cached page.
	const p = window.open('controls.html?v=887225f4', 'popup', 'width=1200,height=800');
	if (!p) return;
	var reloading = false;

	setInterval(() => {
		// event onbeforeunload wont work and idk why so i gotta use this
		if (p.closed && !reloading) {
			// Apply the saved settings in place instead of reloading the game,
			// which would throw away the current board and session.
			applyStoredConfig();
			window.ZZStats?.refreshConfig();
			reloading = true;
		}
	}, 100);

}

function aboutPopup() {
	window.alert(`START BY ADJUSTING KEYBINDS AND SETTINGS
Made by sypeeoui and forked from zztetris to add analizer features with different open source engines.
---
zztetris
a tetris client with a name that starts with zz so you can type zz and have it autocomplete
forked from aznguy's schoolteto, a number of features added
inspired by fio's four-tris
---
Import/Export works through your clipboard. Doesn't work on Firefox.
Undo/redo is a thing. It keeps track of your board state history.
*Full* fumen import/export sets your board state history as the fumen pages and vice versa.
Drawing on the board is a thing.`);
}

// Array.prototype.getRand = function () {
// 	return this[Math.floor(Math.random() * this.length)];
// };
// Array.prototype.shuffle = function () {
//     let i = this.length, j, temp;
//     if (i == 0) return this;
//     while ( --i ) {
//         j = Math.floor( Math.random() * ( i + 1 ) );
//         temp = this[i];
//         this[i] = this[j];
//         this[j] = temp;
//     }
//     return this;
// };


//! Use Object.defineProperty instead of directly modifying Array.prototype
//! https://stackoverflow.com/a/35518127

Object.defineProperty(Array.prototype, 'getRand', { // returns random element from array

	//? this function is unused, delete? - g3ner1c

    value: function() {
		return this[Math.floor(Math.random() * (this.length + 1))];
	}

});

Object.defineProperty(Array.prototype, 'shuffle', {

	value: function() { // shuffles array

		let i = this.length, j, temp;

		if (i == 0) return this; // array length 0

		while (--i) {
			j = Math.floor(Math.random() * (i + 1));
			temp = this[i];
			this[i] = this[j];
			this[j] = temp;
		}
		return this;
	}
});

var ctrl = { // default controls

	//? should probably add handling settings in here - g3ner1c

	ArrowLeft: 'L',
	ArrowRight: 'R',
	ArrowDown: 'SD',
	Space: 'HD',
	KeyC: 'HL',
	KeyX: 'CW',
	KeyZ: 'CCW',
	ArrowUp: 'R180',
	Backquote: 'RE',
	'Ctrl+KeyZ': 'UNDO',
	'Ctrl+KeyY': 'REDO',
	Tab: 'RESET_SESSION',
	ShiftLeft: 'RESET_QUEUE',
	IntlBackslash: 'RESET_QUEUE_HOLD',

};

const DEFAULT_CTRL = Object.assign({}, ctrl);

const flags = {
	HD: 1,
	R: 2,
	L: 4,
	SD: 8,
	HL: 16,
	CW: 32,
	CCW: 64,
	R180: 128,
	UNDO: 256,
	REDO: 512,
	RE: 1024,
	RESET_SESSION: 2048,
	RESET_QUEUE: 4096,
	RESET_QUEUE_HOLD: 8192,
};

const color = { // piece colors
	Z: '#F00',
	L: '#F80',
	O: '#FF0',
	S: '#0F0',
	I: '#0BF',
	J: '#05F',
	T: '#C3F',
	A: '#2A2A2A',
	X: '#999999',
};

const reversed = { // mirrored pieces
	Z: 'S',
	L: 'J',
	O: 'O',
	S: 'Z',
	I: 'I',
	J: 'L',
	T: 'T',
	A: 'A',
	X: 'X',
	'|': '|',
};

var imgs = { // piece images
	grid: './assets/pieceSprite/grid.png',
	Z: './assets/pieceSprite/z.png',
	L: './assets/pieceSprite/l.png',
	O: './assets/pieceSprite/o.png',
	S: './assets/pieceSprite/s.png',
	I: './assets/pieceSprite/i.png',
	J: './assets/pieceSprite/j.png',
	T: './assets/pieceSprite/t.png',
};

// default settings
var cellSize = 36; // pixels
var boardSize = [10, 40];
var hiddenRows = 20; // starts from the top

var DAS = 83;
var ARR = 2;
var SDR = 0;
var audiolevel = 25;

//* client side config storage

//? Sketchy settings processing probably could be simplified
//? Should probably add handling settings in here in the future - g3ner1c

// Keybinds are stored as canonical shortcut strings (see keybinds.js). This
// helper keeps older single-key configs working and lets the legacy pages
// fall back to the raw KeyboardEvent.code when keybinds.js is not loaded.
function parseBinding(value) {
	if (window.ZZKeybinds) return ZZKeybinds.parse(value);
	return typeof value === 'string' ? value : '';
}

if (LS.config && LS.version == '2023-05-02a') {

	// Load saved config from LocalStorage

	const CTRLS = JSON.parse(LS.config);

	let codes = Object.values(ctrl).slice(0, 11); // Action codes

	ctrl = {};
	for (let i = 0; i < 11; i++) {
		const key = parseBinding(CTRLS[i]) || Object.keys(DEFAULT_CTRL)[i];
		if (key) ctrl[key] = codes[i];
	}
	// Reset keybinds were appended to the config array; older configs fall
	// back to the defaults.
	ctrl[parseBinding(CTRLS[16]) || 'Tab'] = 'RESET_SESSION';
	ctrl[parseBinding(CTRLS[17]) || 'ShiftLeft'] = 'RESET_QUEUE';
	ctrl[parseBinding(CTRLS[18]) || 'IntlBackslash'] = 'RESET_QUEUE_HOLD';
	DAS = parseInt(CTRLS[11]);
	ARR = parseInt(CTRLS[12]);
	SDR = parseInt(CTRLS[13]);
	cellSize = parseInt(CTRLS[14]);
    audiolevel = parseInt(CTRLS[15]);
    console.log("Loaded Vars");

} else {

	// No config found or outdated version, make new
    console.log("No Config Found");
	let codes = Object.keys(ctrl).slice(0, 11); // Deafult keys
	codes.push('83', '2', '0', '36', '25'); // Handling settings
	codes.push('Tab', 'ShiftLeft', 'IntlBackslash'); // Reset keybinds
	LS.config = JSON.stringify(codes);
	// The mobile shell has its own settings sheet; don't block the first load
	// with the desktop alert.
	if (!document.documentElement.classList.contains('mobile')) aboutPopup();

}

const notf = $('#notif');

const names = 'ZLOSIJT'.split(''); // piece names

const spawn = [3, hiddenRows - 3];
const a = { t: 0, c: '' }; // t:0 = nothing   t:1 = heap mino   t:2 = current mino   t:3 = ghost mino
//? ^^ ??? - g3ner1c

var aRow = function () {
    // var instead of const because aRow varies across modes
	return '.'
		.repeat(boardSize[0])
		.split('')
		.map(() => {
			return a;
		});
};
const rotDir = {
	CW: 1,
	CCW: 3,
	R180: 2,
};

var sfxCache = {};
var board = [];
var queue = [];
var piece = '';
var holdP = '';
var held = false;
var replayHoldLocked = false;
// Replay practice free-hold mode: allow swapping the hold piece repeatedly
// instead of the usual one hold per piece.
var replayFreeHold = false;
// Gravity interval in ms. callback() seeds it from its argument; replay
// practice can change it live through ZZReplayPractice.
var zzGravityMs = 700;
// Pending gravity timeout and the time of the last gravity step. Keeping
// these global lets ZZGravity.setMs() reschedule the loop when the Practice
// Gravity controls change, instead of waiting for the old interval to expire.
var zzGravityTimer = null;
var zzGravityLastTick = 0;
var Ldn = (Rdn = false);
var rot = 0;
var lastKick = 0;
var lastRotationType = 0; // 90 or 180
var oldcombo = 0;
var oldb2b = 0;
var combo = -1;
var b2b = 0;
var dasID = 0;
var sdINT = (dasINT = null);
// Mobile pause state. The mobile shell sets this while its menu is open.
var zzPaused = false;
var topOutSoundPlayed = false;
var xPOS = spawn[0];
var yPOS = spawn[1];
var xGHO = spawn[0];
var yGHO = spawn[1];
var lastAction = '';
var garbageLinesCleared = 0;
var hist = [];
var histPos = 0;
var ctx = document.getElementById('b').getContext('2d');
var ctxH = document.getElementById('h').getContext('2d');
var ctxN = document.getElementById('n').getContext('2d');
var gridCvs = document.createElement('canvas');
gridCvs.height = cellSize;
gridCvs.width = cellSize;
var gridCtx = gridCvs.getContext('2d');
gridCtx.fillStyle = '#000000';
gridCtx.fillRect(0, 0, cellSize, cellSize);
gridCtx.strokeStyle = '#3A3A3A';
gridCtx.strokeRect(0, 0, cellSize, cellSize);
var pattern = ctx.createPattern(gridCvs, 'repeat');

// Apply the controls/handling settings from localStorage without reloading
// the page. The settings popup writes LS.config on every change, so the game
// can pick them up live and keep the current board and session intact.
function setCellSize(size) {
	const next = Math.max(3, parseInt(size, 10) || 36);
	if (next === cellSize) return;
	cellSize = next;
	const canvas = document.getElementById('b');
	if (canvas) {
		canvas.height = (boardSize[1] - hiddenRows + 3) * cellSize;
		canvas.width = boardSize[0] * cellSize;
	}
	if (typeof gridCvs !== 'undefined' && gridCvs) {
		gridCvs.height = cellSize;
		gridCvs.width = cellSize;
		gridCtx.fillStyle = '#000000';
		gridCtx.fillRect(0, 0, cellSize, cellSize);
		gridCtx.strokeStyle = '#3A3A3A';
		gridCtx.strokeRect(0, 0, cellSize, cellSize);
		pattern = ctx.createPattern(gridCvs, 'repeat');
	}
}

function applyStoredConfig() {
	let CTRLS = null;
	if (LS.config && LS.version == '2023-05-02a') {
		try {
			CTRLS = JSON.parse(LS.config);
		} catch (error) {
			CTRLS = null;
		}
	}

	if (!Array.isArray(CTRLS)) {
		ctrl = Object.assign({}, DEFAULT_CTRL);
		DAS = 83;
		ARR = 2;
		SDR = 0;
		audiolevel = 25;
		setCellSize(36);
		return;
	}

	const codes = ['L', 'R', 'SD', 'HD', 'HL', 'CW', 'CCW', 'R180', 'RE', 'UNDO', 'REDO'];
	const nextCtrl = {};
	for (let i = 0; i < 11; i++) {
		const key = parseBinding(CTRLS[i]) || Object.keys(DEFAULT_CTRL)[i];
		if (key) nextCtrl[key] = codes[i];
	}
	nextCtrl[parseBinding(CTRLS[16]) || 'Tab'] = 'RESET_SESSION';
	nextCtrl[parseBinding(CTRLS[17]) || 'ShiftLeft'] = 'RESET_QUEUE';
	nextCtrl[parseBinding(CTRLS[18]) || 'IntlBackslash'] = 'RESET_QUEUE_HOLD';
	ctrl = nextCtrl;

	const das = parseInt(CTRLS[11], 10);
	if (Number.isFinite(das)) DAS = das;
	const arr = parseInt(CTRLS[12], 10);
	if (Number.isFinite(arr)) ARR = arr;
	const sdr = parseInt(CTRLS[13], 10);
	if (Number.isFinite(sdr)) SDR = sdr;
	const cell = parseInt(CTRLS[14], 10);
	if (Number.isFinite(cell)) setCellSize(cell);
	const audio = parseInt(CTRLS[15], 10);
	if (Number.isFinite(audio)) audiolevel = audio;
	// Drop any keys pressed under the old bindings; they are re-read on the
	// next keydown. Avoids a held key staying stuck after a live settings
	// change.
	window.ZZClearActiveBindings?.();
}

window.addEventListener('storage', (event) => {
	if (event.key === 'config' || event.key === 'version' || event.key === null) {
		applyStoredConfig();
	}
});

const enginePieceToChar = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
const charToEnginePiece = {
	I: 0,
	O: 1,
	T: 2,
	S: 3,
	Z: 4,
	J: 5,
	L: 6,
};
const engineToFrontendOffset = {
	I: { x: -1, y: -1 },
	O: { x: -1, y: -1 },
	T: { x: -1, y: -2 },
	S: { x: -1, y: -2 },
	Z: { x: -1, y: -2 },
	J: { x: -1, y: -2 },
	L: { x: -1, y: -2 },
};
const pieceBaseCoords = {
	I: [
		[-1, 0],
		[0, 0],
		[1, 0],
		[2, 0],
	],
	O: [
		[0, 0],
		[1, 0],
		[0, 1],
		[1, 1],
	],
	T: [
		[-1, 0],
		[0, 0],
		[1, 0],
		[0, 1],
	],
	L: [
		[-1, 0],
		[0, 0],
		[1, 0],
		[1, 1],
	],
	J: [
		[-1, 0],
		[0, 0],
		[1, 0],
		[-1, 1],
	],
	S: [
		[-1, 0],
		[0, 0],
		[0, 1],
		[1, 1],
	],
	Z: [
		[-1, 1],
		[0, 1],
		[0, 0],
		[1, 0],
	],
};
var evalUiReady = false;
var evalConfigLoadPromise = null;
var evalServerConfig = {
	fusionApiBase: 'http://127.0.0.1:8787',
	falconApiBase: 'http://127.0.0.1:8888',
};
var evalServerDefaultApiBase = '';
var evalState = {
	enabled: false,
	optionsHidden: true,
	inFlight: false,
	refreshQueued: false,
	analysisGeneration: 0,
	playbackInFlight: false,
	lastRequestAt: 0,
	lastAppliedHash: '',
	selectedRouteKey: 'best_pv',
	routeFollowMode: 'pv',
	hoverRouteKey: '',
	reachabilityMode: 'off',
	playbackInputsPerSecond: 2,
	latestData: null,
	overlayCells: [],
	pcSetupPlan: null,
	pcSetupSolutions: [],
	pcSetupBoard: '',
	pcSetupQueue: '',
};
var evalControlApi = null;

var fourWState = {
	settings: {
		enabled: false,
		showNext: true,
		showRoute: false,
		showAll: false,
		showSurvival: true,
		lookahead: 28,
		tieBreak: 'board',
	},
	latestData: null,
	overlayCells: [],
	selectedKey: '',
	hoverKey: '',
};

const FOURW_SETTINGS_KEY = 'zztetris_4w_engine_v1';

const fourWEngine = {
	worker: null,
	pending: null,
	requestId: 0,

	ensureWorker() {
		if (this.worker) return;
		this.worker = new Worker('./fourwideWorker.js?v=d75a36be');
		this.worker.onmessage = (event) => {
			const data = event.data || {};
			if (data.type !== 'result' && data.type !== 'error') return;
			if (!this.pending || this.pending.id !== data.requestId) return;
			const pending = this.pending;
			this.pending = null;
			if (data.type === 'error') pending.reject(new Error(data.error || '4W engine error'));
			else pending.resolve(data.result);
		};
		this.worker.onerror = (event) => {
			if (!this.pending) return;
			const pending = this.pending;
			this.pending = null;
			pending.reject(new Error(event.message || '4W engine worker failed'));
		};
	},

	analyze(payload) {
		this.ensureWorker();
		const requestId = ++this.requestId;
		if (this.pending) {
			this.pending.reject(new Error('Aborted by new request'));
			this.pending = null;
		}
		return new Promise((resolve, reject) => {
			this.pending = { resolve, reject, id: requestId };
			this.worker.postMessage({ type: 'analyze', payload, requestId });
		});
	},
};

const wasmHelper = {
	worker: null,
	initPromise: null,
	pendingRequest: null,
	currentRequestId: 0,

	getBaseUrl() {
		return window.location.origin + window.location.pathname.substring(0, window.location.pathname.lastIndexOf('/')) + '/';
	},

	async ensureWorker() {
		if (this.worker) return;
		this.worker = new Worker('./engineWorker.js?v=3df45535');
		this.worker.onmessage = (e) => {
			const { type, result, error, requestId } = e.data;
			if (type === 'result' || type === 'error') {
				if (this.pendingRequest && this.pendingRequest.id === requestId) {
					if (type === 'error') this.pendingRequest.reject(new Error(error));
					else this.pendingRequest.resolve(result);
					this.pendingRequest = null;
				}
			}
		};
	},

	async initEngine(engineType) {
		await this.ensureWorker();
		return new Promise((resolve, reject) => {
			const handler = (e) => {
				if (e.data.type === 'init_ok' && e.data.engineType === engineType) {
					this.worker.removeEventListener('message', handler);
					resolve();
				} else if (e.data.type === 'error' && !e.data.requestId) {
					// Only handle global/init errors here
					this.worker.removeEventListener('message', handler);
					reject(new Error(e.data.error));
				}
			};
			this.worker.addEventListener('message', handler);
			this.worker.postMessage({
				type: 'init',
				engineType,
				payload: { baseUrl: this.getBaseUrl() }
			});
		});
	},

	async findBestMove(engineType, payload) {
		await this.initEngine(engineType === 'cold-clear' ? 'coldClear' : engineType);
		
		const requestId = ++this.currentRequestId;
		if (this.pendingRequest) {
			this.pendingRequest.reject(new Error('Aborted by new request'));
		}
		
		return new Promise((resolve, reject) => {
			this.pendingRequest = { resolve, reject, id: requestId };
			this.worker.postMessage({
				type: 'find_best_move',
				engineType: engineType === 'cold-clear' ? 'coldClear' : engineType,
				payload,
				requestId
			});
		});
	}
};

// gomen PC solver client (wirelyre/tetra-tools, GPL-3.0). The solver runs in
// its own worker with the precomputed legal-board database, so 4-line PC
// checks are exhaustive and deterministic instead of time-budgeted.
const gomenSolver = {
	worker: null,
	ready: null,
	nextId: 1,
	pending: new Map(),

	ensure() {
		if (this.ready) return this.ready;
		this.ready = new Promise((resolve, reject) => {
			const timer = setTimeout(() => reject(new Error('PC solver failed to start')), 20000);
			const fail = (err) => {
				clearTimeout(timer);
				reject(err);
			};
			try {
				this.worker = new Worker('./pc-solver/worker.js?v=844e1b46');
			} catch (err) {
				fail(err);
				return;
			}
			this.worker.addEventListener('message', (event) => {
				const data = event.data || {};
				if (data.kind === 'ready') {
					clearTimeout(timer);
					resolve();
					return;
				}
				if (data.kind === 'error' && data.id === undefined) {
					fail(new Error(data.error || 'PC solver failed to load'));
					return;
				}
				const pending = this.pending.get(data.id);
				if (!pending) return;
				this.pending.delete(data.id);
				if (data.kind === 'error') pending.reject(new Error(data.error || 'PC solver failed'));
				else pending.resolve(data);
			});
			this.worker.addEventListener('error', (event) => {
				fail(new Error(event.message || 'PC solver failed to load'));
			});
		});
		return this.ready;
	},

	async solve({ garbage, queue, hold, physics, timeoutMs = 15000 }) {
		await this.ensure();
		const id = this.nextId++;
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => {
				this.pending.delete(id);
				reject(new Error('PC solver timed out'));
			}, timeoutMs);
			this.pending.set(id, {
				resolve: (data) => {
					clearTimeout(timer);
					resolve(data);
				},
				reject: (err) => {
					clearTimeout(timer);
					reject(err);
				},
			});
			this.worker.postMessage({
				kind: 'solve',
				id,
				garbage: garbage.toString(),
				queue,
				hold: !!hold,
				physics: physics || 'TETRIO',
			});
		});
	},
};

// Lazily fetch the precomputed perfect-clear database (legal-boards.leb128)
// and hand it to the engine. The engine uses it only to prune the PC search, so
// loading it late never changes earlier results, just makes later ones faster.
var legalBoardsLoadPromise = null;
function ensureLegalBoardsLoaded() {
	if (legalBoardsLoadPromise) return legalBoardsLoadPromise;
	const baseUrl = wasmHelper.getBaseUrl();
	legalBoardsLoadPromise = wasmHelper
		.ensureWorker()
		.then(
			() =>
				new Promise((resolve, reject) => {
					const handler = (e) => {
						if (e.data.type === 'legal_boards_loaded') {
							wasmHelper.worker.removeEventListener('message', handler);
							resolve(e.data.count);
						} else if (e.data.type === 'error' && !e.data.requestId) {
							wasmHelper.worker.removeEventListener('message', handler);
							reject(new Error(e.data.error));
						}
					};
					wasmHelper.worker.addEventListener('message', handler);
					wasmHelper.worker.postMessage({
						type: 'load_legal_boards',
						payload: { baseUrl, url: `${baseUrl}legal-boards.leb128` },
					});
				})
		)
		.then((count) => {
			setEvalStatus(`Loaded ${Number(count).toLocaleString()} legal PC boards for faster PC search.`);
			return count;
		})
		.catch((error) => {
			console.warn('legal-boards load failed:', error);
			legalBoardsLoadPromise = null;
			return null;
		});
	return legalBoardsLoadPromise;
}

for (let i = 0; i < boardSize[1]; i++) {
	board.push(aRow());
}
document.getElementById('b').height = (boardSize[1] - hiddenRows + 3) * cellSize;
document.getElementById('b').width = boardSize[0] * cellSize;

var keys = Object.keys(imgs);
var imgsLoaded = 0;
keys.map((k) => {
	var i = new Image();
	i.onload = () => {
		imgs[k] = i;
		imgsLoaded++;
		// Wait for every sprite, not just the last-indexed one: images can
		// finish in any order, and replay practice draws the queue as soon
		// as game() runs.
		if (imgsLoaded == keys.length)
			setTimeout(() => {
				game();
			}, 250); // Load images first, then load game after
	};
	i.src = imgs[k];
});

// Keys
var keysDown;
var lastKeys;

// mouse stuff for drawing

mouseY = 0; // which cell on the board the mouse is over
mouseX = 0;
mouseDown = false;
drawMode = true;
movingCoordinates = false;

document.getElementById('b').onmousemove = function mousemove(e) {
	rect = document.getElementById('b').getBoundingClientRect();
	y = Math.floor((e.clientY - rect.top - 18) / cellSize);
	x = Math.floor((e.clientX - rect.left - 18) / cellSize);

	if (inRange(x, 0, 9) && inRange(y, 0, 22)) {
		movingCoordinates = y != mouseY || x != mouseX;

		mouseY = y;
		mouseX = x;

		if (mouseDown && movingCoordinates) {
			if (!drawMode) {
				board[boardSize[1] + mouseY - hiddenRows - 3][mouseX] = { t: 0, c: '' };
			} else {
				board[boardSize[1] + mouseY - hiddenRows - 3][mouseX] = { t: 1, c: paintbucketColor() };
			}
			updateGhost();
		}
	}
};

document.getElementById('b').onmousedown = function mousedown(e) {
	rect = document.getElementById('b').getBoundingClientRect();
	mouseY = Math.floor((e.clientY - rect.top - 18) / cellSize);
	mouseX = Math.floor((e.clientX - rect.left - 18) / cellSize);

	if (inRange(mouseX, 0, 9) && inRange(mouseY, 0, 22)) {
		if (!mouseDown) {
			movingCoordinates = false;
			drawMode = e.button != 0 || board[boardSize[1] + mouseY - hiddenRows - 3][mouseX]['t'] == 1;
			if (drawMode) {
				board[boardSize[1] + mouseY - hiddenRows - 3][mouseX] = { t: 0, c: '' };
			} else {
				board[boardSize[1] + mouseY - hiddenRows - 3][mouseX] = { t: 1, c: paintbucketColor() };
			}
			updateGhost();
		}
		mouseDown = true;
		drawMode = board[boardSize[1] + mouseY - hiddenRows - 3][mouseX]['t'] == 1;
	}
};

document.onmouseup = function mouseup() {
	mouseDown = false;

	if (drawMode) {
		// compare board with hist[histPos]['board'] and attempt to autocolor
		drawn = [];
		erased = [];
		oldBoard = JSON.parse(hist[histPos]['board']);
		board.map((r, i) => {
			r.map((c, ii) => {
				if (c.t == 1 && c.c != oldBoard[i][ii].c) drawn.push({ y: i, x: ii });
				if (c.t == 0 && 1 == oldBoard[i][ii].t) erased.push({ y: i, x: ii });
			});
		});
		if (drawn.length == 4 && document.getElementById('autocolor').checked) {
			// try to determine which tetramino was drawn
			// first entry should be the topleft one

			names.forEach((name) => {
				// jesus christ this is a large number of nested loops
				checkPiece = pieces[name];
				checkPiece.forEach((rot) => {
					for (y = 0; y <= 2; y++) {
						for (x = 0; x <= 2; x++) {
							matches = 0;
							for (row = 0; row < 4; row++) {
								for (col = 0; col < 4; col++) {
									if (rot[row][col] == 1) {
										checkY = row + drawn[0].y - y;
										checkX = col + drawn[0].x - x;
										drawn.forEach((coordinate) => {
											if (coordinate.x == checkX && coordinate.y == checkY) {
												matches++;
											}
										});
									}
								}
							}
							if (matches == 4) {
								// that's a match; color it
								drawn.forEach((coordinate) => {
									board[coordinate.y][coordinate.x].c = name;
								});
							}
						}
					}
				});
			});
		}
		if (drawn.length != 0 || erased.length != 0) updateHistory();
	}
};

function paintbucketColor() {
	for (i = 0; i < document.paintbucket.length; i++) {
		if (document.paintbucket[i].checked) {
			return document.paintbucket[i].id;
		}
	}
}

// queue
document.getElementById('n').addEventListener('click', () => openPieceEditor('queue'));

// hold
document.getElementById('h').addEventListener('click', () => openPieceEditor('hold'));

var pieceEditorEl = null;

function ensurePieceEditor() {
	if (pieceEditorEl) return pieceEditorEl;

	const overlay = document.createElement('div');
	overlay.className = 'piece-editor-overlay';
	overlay.style.display = 'none';
	overlay.innerHTML = `
		<div class="piece-editor">
			<h3 class="piece-editor-title"></h3>
			<input type="text" class="piece-editor-input" autocomplete="off" spellcheck="false" />
			<div class="piece-editor-hint"></div>
			<div class="piece-editor-pieces"></div>
			<div class="piece-editor-actions">
				<button type="button" class="button piece-editor-apply">Apply</button>
				<button type="button" class="button piece-editor-clear">Clear</button>
				<button type="button" class="button piece-editor-cancel">Cancel</button>
			</div>
		</div>`;
	document.body.appendChild(overlay);

	const piecesEl = overlay.querySelector('.piece-editor-pieces');
	['I', 'J', 'L', 'O', 'S', 'T', 'Z'].forEach((p) => {
		const btn = document.createElement('button');
		btn.type = 'button';
		btn.className = 'piece-editor-piece';
		btn.textContent = p;
		btn.dataset.piece = p;
		btn.style.color = color[p] || '#fff';
		piecesEl.appendChild(btn);
	});

	overlay.addEventListener('mousedown', (e) => {
		if (e.target === overlay) closePieceEditor();
	});

	pieceEditorEl = overlay;
	return overlay;
}

function closePieceEditor() {
	if (pieceEditorEl) pieceEditorEl.style.display = 'none';
}

function openPieceEditor(kind) {
	const overlay = ensurePieceEditor();
	const input = overlay.querySelector('.piece-editor-input');
	const title = overlay.querySelector('.piece-editor-title');
	const hint = overlay.querySelector('.piece-editor-hint');
	const isHold = kind === 'hold';

	overlay.dataset.kind = kind;
	title.textContent = isHold ? 'Edit Hold' : 'Edit Queue';
	hint.textContent = isHold
		? 'Enter a single piece (or leave empty).'
		: 'Pieces I J L O S T Z; use | to mark bag boundaries.';
	input.value = isHold ? holdP || '' : (piece || '') + queue.join('');
	overlay.style.display = 'flex';

	input.onkeydown = (e) => {
		if (e.key == 'Enter') {
			e.preventDefault();
			applyPieceEditor();
		} else if (e.key == 'Escape') {
			e.preventDefault();
			closePieceEditor();
		}
	};

	overlay.querySelector('.piece-editor-apply').onclick = applyPieceEditor;
	overlay.querySelector('.piece-editor-clear').onclick = () => {
		input.value = '';
		input.focus();
	};
	overlay.querySelector('.piece-editor-cancel').onclick = closePieceEditor;
	overlay.querySelectorAll('.piece-editor-piece').forEach((btn) => {
		btn.onclick = () => {
			if (isHold) input.value = btn.dataset.piece;
			else input.value += btn.dataset.piece;
			input.focus();
		};
	});

	setTimeout(() => input.focus(), 0);
}

function applyPieceEditor() {
	if (!pieceEditorEl) return;
	const kind = pieceEditorEl.dataset.kind;
	const raw = (pieceEditorEl.querySelector('.piece-editor-input').value || '').toUpperCase();

	if (kind == 'hold') {
		const ch = raw.split('').find((c) => 'SZLJIOT'.includes(c));
		holdP = ch || '';
		updateQueue();
	} else {
		const cleaned = raw.split('').filter((ch) => 'SZLJIOT|'.includes(ch));
		const hasPiece = cleaned.some((ch) => ch != '|');
		if (hasPiece) {
			queue = cleaned;
			newPiece();
		}
		updateHistory();
	}
	closePieceEditor();
}

// Mobile buttons
const ua = navigator.userAgent;
if (/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i.test(ua)) {
	console.log('why do you even have a tablet');
	document.getElementById('tcc').style.display = 'inline-block';
} else if (
	/Mobile|Android|iP(hone|od)|IEMobile|BlackBerry|Kindle|Silk-Accelerated|(hpw|web)OS|Opera M(obi|ini)/.test(ua)
) {
	console.log('mobile is bad and you should feel bad');
	document.getElementById('tcc').style.display = 'inline-block';
} // else document.getElementById("tcc").style.display = 'none';

function updateHistory() {
	histPos++;
	hist[histPos] = {
		board: JSON.stringify(board),
		queue: JSON.stringify(queue),
		hold: holdP,
		piece: piece,
		stats: window.ZZStats?.snapshot(),
		combo: combo,
		b2b: b2b,
		oldcombo: oldcombo,
		oldb2b: oldb2b,
		attackDisplay: window.ZZStats?.getAttackDisplay?.(),
	};
	if (histPos > 500) {
		// just in case hist is taking up too much memory
		hist.splice(0, 100);
		histPos -= 100;
	}
	while (histPos < hist.length - 1) {
		// remove future history if it exists
		hist.pop();
	}
}

function updateGhost() {
	// updateGhost() must ALWAYS be before setShape()
	xGHO = xPOS;
	yGHO = yPOS;
	while (canMove(pieces[piece][rot], xGHO, yGHO + 1)) {
		yGHO++;
	}
}

function canMove(p, x, y) {
	var free = 0;
	for (let row = 0; row < 4; row++) {
		for (let cell = 0; cell < 4; cell++) {
			if (p[row][cell] == 1) {
				if (board[y + row] && board[y + row][x + cell] && board[y + row][x + cell].t != 1) {
					free++;
				}
			}
		}
	}
	return free >= 4;
}

function isImmobile(p, x, y) {
	var currentP = pieces[piece][rot];
	function isBlocked(nx, ny) {
		for (let r = 0; r < 4; r++) {
			for (let c = 0; c < 4; c++) {
				if (p[r][c] == 1) {
					var tx = nx + c;
					var ty = ny + r;
					if (tx < 0 || tx >= 10 || ty < 0 || ty >= 40) return true;
					if (board[ty] && board[ty][tx] && board[ty][tx].t == 1) {
						var isSelf =
							tx >= x &&
							tx < x + 4 &&
							ty >= y &&
							ty < y + 4 &&
							currentP[ty - y][tx - x] == 1;
						if (!isSelf) return true;
					}
				}
			}
		}
		return false;
	}
	return isBlocked(x, y - 1) && isBlocked(x - 1, y) && isBlocked(x + 1, y);
}

function checkTopOut() {
	p = pieces[piece][rot];
	for (r = 0; r < p.length; r++) {
		for (c = 0; c < p[0].length; c++) {
			if (p[r][c] != 0) {
				if (board[r + yPOS][c + xPOS].t == 1) {
					notify('TOP OUT');
					if (!topOutSoundPlayed) {
						topOutSoundPlayed = true;
						playSnd('TopOut');
					}
				}
			}
		}
	}
}

function playSnd(sfx, overlap) {
	const volume = Number.isFinite(audiolevel) ? audiolevel / 100 : 1;
	if (window.ZZSoundPack) {
		const category = /^Clear|^PerfectClear/.test(sfx)
			? 'clear'
			: /^Combo/.test(sfx)
				? 'combo'
				: /^B2B/.test(sfx)
					? 'b2b'
					: undefined;
		window.ZZSoundPack.play(sfx, {
			volume,
			category,
		});
		return;
	}
	const s = sfxCache[sfx] ??= new Audio(`assets/sfx/${sfx}.wav`);
	if (overlap) {
		s.currentTime = 0;
	}
	s.volume = volume;
	s.play();
}

function setShape(hd) {
	var p = pieces[piece][rot];
	p.map((r, i) => {
		r.map((c, ii) => {
			var rowG = board[i + yGHO];
			if (c == 1 && rowG && rowG[ii + xGHO]) rowG[ii + xGHO] = { t: 3, c: piece };
			var rowP = board[i + yPOS];
			if (c == 1 && rowP && rowP[ii + xPOS]) rowP[ii + xPOS] = { t: hd ? 1 : 2, c: piece };
		});
	});
	//render()
}

function clearActive() {
	board.map((r, i) => {
		r.map((c, ii) => {
			if (c.t == 2 || (c.t == 3 && board[i][ii])) {
				board[i][ii].t = 0;
				board[i][ii].c = '';
			}
		});
	});
}

function fourWQueueTarget() {
	// Keep 28 real pieces behind the active piece in 4W modes.
	return isFourWMode() ? 29 : 10;
}

function ensureQueueLength(targetPieces) {
	if (!isFourWMode()) {
		// Preserve the original queue length behavior outside 4W modes.
		while (queue.length < 10) {
			const shuf = names.shuffle();
			for (const p of shuf) queue.push(p);
			queue.push('|');
		}
		return;
	}
	let count = 0;
	for (let i = 0; i < queue.length; i++) {
		if (queue[i] !== '|') count++;
	}
	while (count < targetPieces) {
		const shuf = names.shuffle();
		for (const p of shuf) {
			queue.push(p);
			count++;
		}
		queue.push('|');
	}
}

function newPiece() {
	replayHoldLocked = false;
	ensureQueueLength(fourWQueueTarget());
	xPOS = spawn[0];
	yPOS = spawn[1];
	rot = 0;
	if (queue[0] == '|') queue.shift();
	piece = queue.shift();
	checkTopOut();
	updateQueue();
	updateGhost();
	setShape();

	if (keysDown & flags.L) {
		lastKeys = keysDown;
	} else if (keysDown & flags.R) {
		lastKeys = keysDown;
	}
	window.ZZStats?.onNewPiece(piece);
	window.ZZAutoLock?.onNewPiece();
}

function notify(text) {
	const inANIM = 'animate__animated animate__bounceIn';
	const outANIM = 'animate__animated animate__fadeOutDown';
	notf.removeClass(inANIM);
	notf.removeClass(outANIM);
	notf.html(text);
	notf.addClass(inANIM);
	setTimeout(() => {
		notf.removeClass(inANIM);
		notf.addClass(outANIM);
	}, 1000);
}

function undo() {
	if (histPos > 0) {
		playSnd('Undo');
		histPos--;
		board = JSON.parse(hist[histPos]['board']);
		queue = JSON.parse(hist[histPos]['queue']);
		holdP = hist[histPos]['hold'];
		piece = hist[histPos]['piece'];
		combo = hist[histPos].combo ?? combo;
		b2b = hist[histPos].b2b ?? b2b;
		oldcombo = hist[histPos].oldcombo ?? oldcombo;
		oldb2b = hist[histPos].oldb2b ?? oldb2b;
		xPOS = spawn[0];
		yPOS = spawn[1];
		rot = 0;
		clearActive();
		updateGhost();
		setShape();
		updateQueue();
		syncEvalChainInputsFromGame();
		window.ZZStats?.onNewPiece(piece);
		window.ZZAutoLock?.onNewPiece();
		window.ZZStats?.restore(hist[histPos]['stats']);
		const attackDisplay = hist[histPos].attackDisplay;
		if (attackDisplay) {
			window.ZZStats?.restoreAttackDisplay?.(
				attackDisplay.damage,
				attackDisplay.spike
			);
		}
	}
}

function redo() {
	if (histPos < hist.length - 1) {
		playSnd('Redo');
		board = JSON.parse(hist[histPos + 1]['board']);
		queue = JSON.parse(hist[histPos + 1]['queue']);
		holdP = hist[histPos + 1]['hold'];
		piece = hist[histPos + 1]['piece'];
		histPos++;
		combo = hist[histPos].combo ?? combo;
		b2b = hist[histPos].b2b ?? b2b;
		oldcombo = hist[histPos].oldcombo ?? oldcombo;
		oldb2b = hist[histPos].oldb2b ?? oldb2b;

		xPOS = spawn[0];
		yPOS = spawn[1];
		rot = 0;
		clearActive();
		updateGhost();
		setShape();
		updateQueue();
		syncEvalChainInputsFromGame();
		window.ZZStats?.onNewPiece(piece);
		window.ZZAutoLock?.onNewPiece();
		window.ZZStats?.restore(hist[histPos]['stats']);
		const attackDisplay = hist[histPos].attackDisplay;
		if (attackDisplay) {
			window.ZZStats?.restoreAttackDisplay?.(
				attackDisplay.damage,
				attackDisplay.spike
			);
		}
	}
}

function rotateCoordForEngine(rotation, x, y) {
	switch (rotation % 4) {
		case 1:
			return { x: y, y: -x };
		case 2:
			return { x: -x, y: -y };
		case 3:
			return { x: -y, y: x };
		default:
			return { x, y };
	}
}

function getMoveCells(moveObj) {
	const pieceChar = enginePieceToChar[moveObj.piece];
	const base = pieceBaseCoords[pieceChar];
	if (!base) return [];

	return base.map((coord) => {
		const rotated = rotateCoordForEngine(moveObj.rotation, coord[0], coord[1]);
		return {
			x: moveObj.x + rotated.x,
			y: moveObj.y + rotated.y,
			piece: pieceChar,
		};
	});
}

function boardRowsForEngine() {
	const rows = new Array(40).fill(0);
	for (let i = 0; i < boardSize[1]; i++) {
		for (let x = 0; x < boardSize[0]; x++) {
			if (board[i][x].t == 1) {
				const engineY = boardSize[1] - 1 - i;
				rows[engineY] |= 1 << x;
			}
		}
	}
	return rows;
}

function queueForEngine(maxLen = 14) {
	const clean = queue.filter((p) => p != '|').slice(0, maxLen);
	return clean.map((p) => charToEnginePiece[p]).filter((v) => v !== undefined);
}

function queueForEngineSearch() {
	// The PC search only needs the current bag remainder and the next bag.
	// Passing the full preview makes the DFS try much deeper queues and can
	// blow the time budget before it reaches the actual PC line.
	return queueForEngine(isPcModeEnabled() ? 10 : 14);
}

function getEvaluationStateHash() {
	const rows = boardRowsForEngine();
	const queueIds = queueForEngine();
	const overrides = getSearchOverridesFromUi();
	const sentB2b = currentB2BForEngine();
	const sentCombo = currentComboForEngine();
	const sentPending = Math.floor(readNumberInput('evalPendingGarbage', 0, 0));

	return JSON.stringify({
		rows,
		piece,
		holdP,
		queue: queueIds,
		b2b: sentB2b,
		combo: sentCombo,
		pending: sentPending,
		overrides,
	});
}

function getEvalElement(id) {
	return document.getElementById(id);
}

function normalizeEvalApiBase(rawValue) {
	return (rawValue || '').trim().replace(/\/+$/, '');
}

function applyConfiguredEvalApiBaseToInput() {
	const apiBaseInput = getEvalElement('evalApiBase');
	if (!apiBaseInput || LS.evalApiBase) return;

	const originDefault = normalizeEvalApiBase(window.location?.origin || '');
	const currentValue = normalizeEvalApiBase(apiBaseInput.value);
	if (!currentValue || currentValue == originDefault) {
		apiBaseInput.value = getDefaultEvalApiBase();
	}
}

function loadEvalServerConfig() {
	if (evalConfigLoadPromise) return evalConfigLoadPromise;

	evalConfigLoadPromise = fetch('./engine.config.json', {
		cache: 'no-store',
	})
		.then((res) => {
			if (!res.ok) return null;
			return res.json();
		})
		.then((config) => {
			if (!config || typeof config != 'object') return;

			if (config.fusionApiBase) evalServerConfig.fusionApiBase = normalizeEvalApiBase(config.fusionApiBase);
			if (config.falconApiBase) evalServerConfig.falconApiBase = normalizeEvalApiBase(config.falconApiBase);

			const configuredApiBase = normalizeEvalApiBase(
				config.engineApiBase || config.defaultEngineUrl || config.evalApiBase
			);
			if (configuredApiBase) {
				evalServerDefaultApiBase = configuredApiBase;
				applyConfiguredEvalApiBaseToInput();
			}
		})
		.catch(() => {
			// Config file is optional; fallback will be used.
		});

	return evalConfigLoadPromise;
}

function getDefaultEvalApiBase() {
	const engineType = getEvalElement('evalEngineType')?.value || 'fusion';
	if (engineType === 'falcon' && evalServerConfig.falconApiBase) {
		return evalServerConfig.falconApiBase;
	}
	if (engineType === 'fusion' && evalServerConfig.fusionApiBase) {
		return evalServerConfig.fusionApiBase;
	}

	if (evalServerDefaultApiBase) {
		return evalServerDefaultApiBase;
	}

	const origin = (window.location?.origin || '').trim();
	if (origin && origin != 'null') {
		return origin.replace(/\/$/, '');
	}
	return '';
}

function setEvalStatus(text, isError = false) {
	const statusEl = getEvalElement('evalStatus');
	if (!statusEl) return;
	statusEl.textContent = text;
	statusEl.style.color = isError ? '#ff8f8f' : '#bdbdbd';
}

function formatEvalNumber(v) {
	return typeof v == 'number' ? v.toFixed(3) : '-';
}

function getReachabilityButtonText() {
	return `Reachability: ${evalState.reachabilityMode}`;
}

function getPlaybackInputRate() {
	const inputEl = getEvalElement('evalInputRate');
	const raw = inputEl ? parseFloat(inputEl.value) : evalState.playbackInputsPerSecond;
	if (Number.isFinite(raw) && raw > 0) {
		evalState.playbackInputsPerSecond = raw;
		return raw;
	}
	return evalState.playbackInputsPerSecond || 2;
}

function currentComboForEngine() {
	if (typeof combo != 'number') return 0;
	return Math.max(0, Math.floor(combo));
}

function currentB2BForEngine() {
	if (typeof b2b != 'number') return 0;
	return Math.max(0, Math.floor(b2b));
}

function isFourWMode() {
	return (
		typeof mode !== 'undefined' &&
		(mode === '4w' || mode === '4w4res' || mode === '4w5res' || mode === '4w6res')
	);
}

function fourWWell() {
	return { start: 3, width: 4 };
}

function fourWQueueInfo() {
	const actualPieces = [];
	for (let i = 0; i < queue.length; i++) {
		if (queue[i] !== '|') actualPieces.push(queue[i]);
	}
	return { actualPieces };
}

function getFourWStateHash() {
	const well = fourWWell();
	const rows = boardRowsForEngine().map(
		(row) => (row >> well.start) & ((1 << well.width) - 1)
	);
	const info = fourWQueueInfo();
	return JSON.stringify({
		rows,
		piece,
		holdP,
		queue: info.actualPieces,
		combo: typeof combo === 'number' ? combo : -1,
		lookahead: fourWState.settings.lookahead,
		tieBreak: fourWState.settings.tieBreak,
	});
}

function loadFourWSettings() {
	const defaults = {
		enabled: false,
		showNext: true,
		showRoute: false,
		showAll: false,
		showSurvival: true,
		lookahead: 28,
		tieBreak: 'board',
	};
	let stored = {};
	try {
		stored = JSON.parse(localStorage.getItem(FOURW_SETTINGS_KEY) || '{}');
	} catch (error) {
		stored = {};
	}
	fourWState.settings = Object.assign({}, defaults, stored || {});
	const lookahead = Math.floor(Number(fourWState.settings.lookahead));
	fourWState.settings.lookahead = Number.isFinite(lookahead)
		? Math.max(0, Math.min(28, lookahead))
		: 28;
	if (!['board', 'flex', 'low'].includes(fourWState.settings.tieBreak)) {
		fourWState.settings.tieBreak = 'board';
	}
	fourWState.settings.enabled = !!fourWState.settings.enabled;
	fourWState.settings.showNext = fourWState.settings.showNext !== false;
	fourWState.settings.showRoute = !!fourWState.settings.showRoute;
	fourWState.settings.showAll = !!fourWState.settings.showAll;
	fourWState.settings.showSurvival = fourWState.settings.showSurvival !== false;
}

function persistFourWSettings() {
	try {
		localStorage.setItem(FOURW_SETTINGS_KEY, JSON.stringify(fourWState.settings));
	} catch (error) {
		// Storage can be unavailable in private mode.
	}
}

function saveFourWSettingsFromUi() {
	const settings = fourWState.settings;
	settings.showNext = !!getEvalElement('fourWShowNext')?.checked;
	settings.showRoute = !!getEvalElement('fourWShowRoute')?.checked;
	settings.showAll = !!getEvalElement('fourWShowAll')?.checked;
	settings.showSurvival = !!getEvalElement('fourWShowSurvival')?.checked;
	settings.lookahead = Math.max(
		0,
		Math.min(28, Math.floor(readNumberInput('fourWLookahead', 28, 0)))
	);
	settings.tieBreak = getEvalElement('fourWTieBreak')?.value || 'board';
	persistFourWSettings();
}

function applyFourWSettingsToUi() {
	const settings = fourWState.settings;
	const setChecked = (id, value) => {
		const el = getEvalElement(id);
		if (el) el.checked = !!value;
	};
	setChecked('fourWShowNext', settings.showNext);
	setChecked('fourWShowRoute', settings.showRoute);
	setChecked('fourWShowAll', settings.showAll);
	setChecked('fourWShowSurvival', settings.showSurvival);
	const lookahead = getEvalElement('fourWLookahead');
	if (lookahead) lookahead.value = String(settings.lookahead);
	const tieBreak = getEvalElement('fourWTieBreak');
	if (tieBreak) tieBreak.value = settings.tieBreak;
}

function setFourWStatus(text, isError = false) {
	const el = getEvalElement('fourWStatus');
	if (!el) return;
	el.textContent = text;
	el.className = 'fourw-status' + (isError ? ' fourw-status--danger' : '');
}

function describeFourWMove(candidate) {
	if (!candidate) return 'none';
	const pieceChar = enginePieceToChar[candidate.piece] || '?';
	const hold = candidate.holdUsed ? 'HOLD ' : '';
	return `${hold}${pieceChar} → x${candidate.x} r${candidate.rotation}`;
}

function updateFourWStatus(data) {
	const statusEl = getEvalElement('fourWStatus');
	const detailEl = getEvalElement('fourWDetail');
	const barKnown = getEvalElement('fourWBarKnown');
	const barBreak = getEvalElement('fourWBarBreak');
	if (!statusEl) return;
	if (!data) {
		setFourWStatus('4W Combo Engine is off.');
		if (detailEl) detailEl.textContent = '';
		if (barKnown) barKnown.style.width = '0%';
		if (barBreak) barBreak.style.width = '0%';
		return;
	}
	const comboActive = typeof combo === 'number' && combo >= 0;
	const best = data.best;
	const survival = best ? best.survival : 0;
	const known = data.knownLength || 0;
	const knownDepth = Math.min(survival, known);
	const breakPiece =
		data.breakPiece !== null && data.breakPiece !== undefined
			? enginePieceToChar[data.breakPiece]
			: '';
	let statusClass = 'fourw-status--neutral';
	let statusText = '';
	if (!comboActive) {
		statusClass = 'fourw-status--neutral';
		statusText =
			survival > 0
				? `No active combo — best move starts a new chain (${knownDepth}/${known} known).`
				: `No active combo — no clearing move. Best recovery: ${describeFourWMove(best)}.`;
	} else if (knownDepth >= known) {
		statusClass = 'fourw-status--safe';
		statusText = `Combo safe — survives ${known}/${known} known pieces.`;
	} else if (knownDepth === 0) {
		statusClass = 'fourw-status--danger';
		statusText = `Combo breaks now — no clearing move. Best recovery: ${describeFourWMove(best)}.`;
	} else {
		statusClass = 'fourw-status--warning';
		const breakLabel = breakPiece ? ` (${breakPiece})` : '';
		statusText = `Combo at risk — breaks at +${knownDepth}${breakLabel} after ${knownDepth}/${known} known pieces.`;
	}
	statusEl.className = 'fourw-status ' + statusClass;
	statusEl.textContent = statusText;
	if (detailEl) {
		const parts = [`Known ${known} (incl. current)`];
		if (data.approximate) parts.push('stack above 4 rows (approximate)');
		if (data.partial) parts.push('search capped');
		parts.push(`${Math.round(data.elapsedMs || 0)} ms`);
		detailEl.textContent = parts.join(' · ');
	}
	const knownPct = known ? (knownDepth / known) * 100 : 0;
	const breakPct = Math.max(0, 100 - knownPct);
	if (barKnown) barKnown.style.width = knownPct + '%';
	if (barBreak) barBreak.style.width = breakPct + '%';
	updateFourWBoardStatus(data);
}

function getFourWStatusInfo() {
	const data = fourWState.latestData;
	if (!data) return { text: '4W: analyzing…', status: 'neutral' };
	const best = data.best;
	const survival = best ? best.survival : 0;
	const known = data.knownLength || 0;
	const knownDepth = Math.min(survival, known);
	const comboActive = typeof combo === 'number' && combo >= 0;
	if (!comboActive) {
		return {
			text: survival > 0 ? `4W: chain ${knownDepth}/${known}` : '4W: no clear',
			status: 'neutral',
		};
	}
	if (knownDepth >= known) {
		return { text: `4W: safe ${known}/${known}`, status: 'safe' };
	}
	if (knownDepth === 0) {
		return { text: '4W: break', status: 'danger' };
	}
	const breakPiece =
		data.breakPiece !== null && data.breakPiece !== undefined
			? enginePieceToChar[data.breakPiece]
			: '';
	return {
		text: `4W: +${knownDepth}${breakPiece ? ` (${breakPiece})` : ''}`,
		status: 'warning',
	};
}

function updateFourWBoardStatus(data) {
	const canvas = document.getElementById('b');
	if (!canvas) return;
	canvas.classList.remove('fourw-safe', 'fourw-warning', 'fourw-danger', 'fourw-neutral');
	if (!evalState.enabled || !isFourWMode() || !fourWState.settings.showSurvival || !data) return;
	const comboActive = typeof combo === 'number' && combo >= 0;
	const best = data.best;
	const survival = best ? best.survival : 0;
	const known = data.knownLength || 0;
	const knownDepth = Math.min(survival, known);
	let cls = 'fourw-neutral';
	if (comboActive) {
		if (knownDepth >= known) cls = 'fourw-safe';
		else if (knownDepth > 0) cls = 'fourw-warning';
		else cls = 'fourw-danger';
	}
	canvas.classList.add(cls);
}

function clearFourWOverlay() {
	fourWState.latestData = null;
	fourWState.overlayCells = [];
	fourWState.selectedKey = '';
	fourWState.hoverKey = '';
	const canvas = document.getElementById('b');
	if (canvas) {
		canvas.classList.remove('fourw-safe', 'fourw-warning', 'fourw-danger', 'fourw-neutral');
	}
	const list = getEvalElement('fourWRoutesList');
	if (list) list.innerHTML = '';
	const status = getEvalElement('fourWStatus');
	if (status) {
		status.className = 'fourw-status';
		status.textContent = '4W Combo Engine is off.';
	}
	const detail = getEvalElement('fourWDetail');
	if (detail) detail.textContent = '';
	const barKnown = getEvalElement('fourWBarKnown');
	const barBreak = getEvalElement('fourWBarBreak');
	if (barKnown) barKnown.style.width = '0%';
	if (barBreak) barBreak.style.width = '0%';
}

function renderFourWCandidates(data) {
	const list = getEvalElement('fourWRoutesList');
	if (!list) return;
	list.innerHTML = '';
	if (!data || !data.candidates || !data.candidates.length) {
		list.textContent = 'No placements';
		fourWState.selectedKey = '';
		fourWState.hoverKey = '';
		return;
	}
	const candidates = data.candidates;
	if (!candidates.some((c) => c.key === fourWState.selectedKey)) {
		fourWState.selectedKey = candidates[0].key;
	}
	const visible = fourWState.settings.showAll ? candidates : candidates.slice(0, 1);
	visible.forEach((candidate, index) => {
		const item = document.createElement('div');
		item.className =
			'eval-route-item fourw-candidate fourw-candidate--' + (candidate.status || 'danger');
		item.dataset.routeKey = candidate.key;
		if (candidate.key === fourWState.selectedKey) {
			item.classList.add('eval-route-item--active');
		}
		const pieceChar = enginePieceToChar[candidate.piece] || '?';
		const hold = candidate.holdUsed ? 'HOLD ' : '';
		const known = data.knownLength || 0;
		const survival = candidate.survival || 0;
		const survivalText =
			survival >= known
				? `${known}/${known} known`
				: survival > 0
					? `breaks at +${survival}`
					: 'no clear';
		item.textContent = `${index + 1}. ${hold}${pieceChar} → x${candidate.x} r${candidate.rotation} — ${survivalText}`;
		item.title = 'Click to inspect this placement';
		item.addEventListener('mouseenter', () => {
			fourWState.hoverKey = candidate.key;
			rebuildFourWOverlay();
		});
		item.addEventListener('mouseleave', () => {
			fourWState.hoverKey = '';
			rebuildFourWOverlay();
		});
		item.addEventListener('click', () => {
			fourWState.selectedKey = candidate.key;
			renderFourWCandidates(data);
			rebuildFourWOverlay();
		});
		list.appendChild(item);
	});
}

function rebuildFourWOverlay() {
	const data = fourWState.latestData;
	if (!data || !data.candidates || !data.candidates.length) {
		fourWState.overlayCells = [];
		return;
	}
	const key = fourWState.hoverKey || fourWState.selectedKey || data.candidates[0].key;
	const candidate = data.candidates.find((c) => c.key === key) || data.candidates[0];
	const cells = [];
	if (fourWState.settings.showNext) {
		for (const cell of candidate.cells || []) {
			cells.push({
				x: cell.x,
				y: cell.y,
				piece: cell.piece,
				step: 0,
				status: candidate.status,
			});
		}
	}
	if (
		fourWState.settings.showRoute &&
		candidate.key === data.candidates[0].key &&
		Array.isArray(data.route) &&
		data.route.length > 1
	) {
		let lift = 0;
		for (let step = 1; step < data.route.length; step++) {
			lift += data.route[step - 1].cleared || 0;
			const move = data.route[step];
			for (const cell of move.cells || []) {
				cells.push({
					x: cell.x,
					y: cell.y + lift,
					piece: cell.piece,
					step,
					status: 'route',
				});
			}
		}
	}
	fourWState.overlayCells = cells;
	updateFourWBoardStatus(data);
}

function drawFourWOverlay(phase = 'all') {
	if (!evalState.enabled || !isFourWMode() || !fourWState.overlayCells.length) return;
	const drawShadows = phase === 'all' || phase === 'shadows';
	const drawNext = phase === 'all' || phase === 'next';
	const drawCell = (cell, isNext) => {
		const boardRowIndex = boardSize[1] - 1 - cell.y;
		const drawY = boardRowIndex - hiddenRows + 3;
		if (!inRange(drawY, 0, boardSize[1])) return;
		const pieceHex = color[cell.piece] || '#ffffff';
		if (isNext) {
			const statusColor =
				cell.status === 'safe'
					? '#4caf50'
					: cell.status === 'warning'
						? '#ffc107'
						: cell.status === 'danger'
							? '#f44336'
							: '#4a90e2';
			ctx.fillStyle = hexToRgba(pieceHex, 0.55);
			ctx.fillRect(cell.x * cellSize + 1, drawY * cellSize + 1, cellSize - 2, cellSize - 2);
			ctx.strokeStyle = statusColor;
			ctx.lineWidth = 2;
			ctx.strokeRect(cell.x * cellSize + 1.5, drawY * cellSize + 1.5, cellSize - 3, cellSize - 3);
		} else {
			const fade = Math.pow(0.62, Math.max(0, cell.step - 1));
			ctx.fillStyle = hexToRgba(pieceHex, Math.max(0.04, 0.18 * fade));
			ctx.fillRect(cell.x * cellSize + 1, drawY * cellSize + 1, cellSize - 2, cellSize - 2);
			ctx.strokeStyle = hexToRgba(pieceHex, Math.max(0.1, 0.45 * fade));
			ctx.lineWidth = 1;
			ctx.strokeRect(cell.x * cellSize + 2, drawY * cellSize + 2, cellSize - 4, cellSize - 4);
		}
	};
	if (drawShadows) {
		for (const cell of fourWState.overlayCells) {
			if (cell.step !== 0) drawCell(cell, false);
		}
	}
	if (drawNext) {
		for (const cell of fourWState.overlayCells) {
			if (cell.step === 0) drawCell(cell, true);
		}
	}
}

async function analyzeFourW(forceRefresh = false) {
	if (!isFourWMode()) return;
	if (evalState.inFlight) {
		evalState.refreshQueued = true;
		return;
	}
	const generation = evalState.analysisGeneration;
	const stateHash = getFourWStateHash();
	if (!forceRefresh && stateHash === evalState.lastAppliedHash) return;
	const pieceId = charToEnginePiece[piece];
	if (pieceId === undefined) {
		setFourWStatus('No active piece to analyze.', true);
		return;
	}
	const well = fourWWell();
	const rows = boardRowsForEngine().map(
		(row) => (row >> well.start) & ((1 << well.width) - 1)
	);
	const info = fourWQueueInfo();
	const queueIds = info.actualPieces
		.map((p) => charToEnginePiece[p])
		.filter((v) => v !== undefined);
	const payload = {
		rows,
		piece: pieceId,
		hold: holdP ? charToEnginePiece[holdP] : null,
		queue: queueIds,
		lookahead: fourWState.settings.lookahead,
		tieBreak: fourWState.settings.tieBreak,
		combo: typeof combo === 'number' ? combo : -1,
	};
	evalState.inFlight = true;
	evalState.lastRequestAt = Date.now();
	setFourWStatus('Analyzing 4W combo...');
	try {
		const result = await fourWEngine.analyze(payload);
		if (generation !== evalState.analysisGeneration) return;
		fourWState.latestData = result;
		evalState.lastAppliedHash = stateHash;
		renderFourWCandidates(result);
		rebuildFourWOverlay();
		updateFourWStatus(result);
	} catch (error) {
		if (generation !== evalState.analysisGeneration) return;
		fourWState.latestData = null;
		fourWState.overlayCells = [];
		renderFourWCandidates(null);
		updateFourWBoardStatus(null);
		setFourWStatus(`4W engine error: ${error.message}`, true);
	} finally {
		finishAnalysis();
	}
}

function syncEvalChainInputsFromGame() {
	const comboEl = getEvalElement('evalCurrentCombo');
	const b2bEl = getEvalElement('evalCurrentB2b');

	if (comboEl) {
		comboEl.value = String(currentComboForEngine());
	}
	if (b2bEl) {
		b2bEl.value = String(currentB2BForEngine());
	}
}

function applyEvalChainInputsToGame() {
	const comboEl = getEvalElement('evalCurrentCombo');
	const b2bEl = getEvalElement('evalCurrentB2b');

	if (comboEl) {
		const parsedCombo = Math.floor(parseFloat(comboEl.value));
		if (Number.isFinite(parsedCombo) && parsedCombo >= 0) {
			combo = parsedCombo;
			oldcombo = combo;
		}
	}

	if (b2bEl) {
		const parsedB2b = Math.floor(parseFloat(b2bEl.value));
		if (Number.isFinite(parsedB2b) && parsedB2b >= 0) {
			b2b = parsedB2b;
			oldb2b = b2b;
		}
	}

	syncEvalChainInputsFromGame();
}

function sleepMs(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

function readNumberInput(id, fallback, minValue = null) {
	const el = getEvalElement(id);
	if (!el) return fallback;
	const value = parseFloat(el.value);
	if (!Number.isFinite(value)) return fallback;
	if (minValue !== null && value < minValue) return fallback;
	return value;
}

function getSearchOverridesFromUi() {
	const engineType = getEvalElement('evalEngineType')?.value || 'fusion';
	if (engineType === 'cold-clear') {
		return {
			nodes: Math.floor(readNumberInput('coldClearNodes', 500, 1)),
		};
	}
	if (engineType === 'falcon') {
		return {
			depth: Math.floor(readNumberInput('evalDepth', 10, 1)),
			beam_width: Math.floor(readNumberInput('evalBeamWidth', 2000, 1)),
			weights: {
				height: Math.floor(readNumberInput('falconWeight_height', -50)),
				upper_half_height: Math.floor(readNumberInput('falconWeight_upper_half_height', -150)),
				upper_quarter_height: Math.floor(readNumberInput('falconWeight_upper_quarter_height', -300)),
				center_height: Math.floor(readNumberInput('falconWeight_center_height', -100)),
				extra_wells: Math.floor(readNumberInput('falconWeight_extra_wells', -100)),
				clear_none: Math.floor(readNumberInput('falconWeight_clear_none', -70)),
				clear_mini: Math.floor(readNumberInput('falconWeight_clear_mini', 70)),
				clear_normal: Math.floor(readNumberInput('falconWeight_clear_normal', 140)),
				sent: Math.floor(readNumberInput('falconWeight_sent', 0)),
				b2b: Math.floor(readNumberInput('falconWeight_b2b', 80)),
				combo: Math.floor(readNumberInput('falconWeight_combo', 30)),
				holes: Math.floor(readNumberInput('falconWeight_holes', -15)),
				covered_holes: Math.floor(readNumberInput('falconWeight_covered_holes', -60)),
				overstacked_holes: Math.floor(readNumberInput('falconWeight_overstacked_holes', -40)),
				unevenness: Math.floor(readNumberInput('falconWeight_unevenness', -30)),
			},
		};
	}
	return {
		beam_width: Math.floor(readNumberInput('evalBeamWidth', 800, 1)),
		depth: Math.floor(readNumberInput('evalDepth', 14, 1)),
		futility_delta: readNumberInput('evalFutilityDelta', 15.0, 0),
		time_budget_ms: Math.floor(readNumberInput('evalTimeBudgetMs', 50, 1)),
		use_tt: !!getEvalElement('evalUseTt')?.checked,
		extend_queue_7bag: !!getEvalElement('evalExtendQueue')?.checked,
		attack_weight: readNumberInput('evalAttackWeight', 0.5, 0),
		chain_weight: readNumberInput('evalChainWeight', 1.0, 0),
		context_weight: readNumberInput('evalContextWeight', 0.25, 0),
		b2b_weight: readNumberInput('evalB2bWeight', 1.0, 0),
		downstack_weight: readNumberInput('evalDownstackWeight', 0.20, 0),
		downstack_avg_height_weight: readNumberInput('evalDownstackAvgHeightWeight', 0.0),
		downstack_min_height_weight: readNumberInput('evalDownstackMinHeightWeight', -5.0),
		path_decay: readNumberInput('evalPathDecay', 1.0, 0),
		pc_mode: !!getEvalElement('evalPcMode')?.checked,
		spin_full_weight: readNumberInput('evalSpinFullWeight', 8.0, 0),
		spin_mini_weight: readNumberInput('evalSpinMiniWeight', 2.0, 0),
		board_weight: readNumberInput('evalBoardWeight', 1.0, 0),
		quiescence_max_extensions: Math.floor(readNumberInput('evalQMaxExtensions', 3, 0)),
		quiescence_beam_fraction: readNumberInput('evalQBeamFraction', 0.15, 0),
		pc_garbage: Math.floor(readNumberInput('evalPcGarbage', 5, 0)),
		pc_b2b: Math.floor(readNumberInput('evalPcB2b', 2, 0)),
		b2b_chaining: !!getEvalElement('evalB2bChaining')?.checked,
		b2b_bonus: Math.floor(readNumberInput('evalB2bBonus', 1, 0)),
		base_attack: getEvalElement('evalBaseAttack')?.value || "0,0,1,2,4",
		mini_spin_attack: getEvalElement('evalMiniSpinAttack')?.value || "0,0,1,2,10",
		spin_attack: getEvalElement('evalSpinAttack')?.value || "0,2,4,6,10",
		combo_table: parseInt(getEvalElement('evalComboTable')?.value || "0"),
	};
}

function hexToRgba(hex, alpha) {
	let cleaned = (hex || '').replace('#', '');
	if (cleaned.length == 3) {
		cleaned = cleaned
			.split('')
			.map((c) => c + c)
			.join('');
	}
	if (cleaned.length != 6) {
		return `rgba(255,255,255,${alpha})`;
	}
	const r = parseInt(cleaned.slice(0, 2), 16);
	const g = parseInt(cleaned.slice(2, 4), 16);
	const b = parseInt(cleaned.slice(4, 6), 16);
	return `rgba(${r},${g},${b},${alpha})`;
}

function applyCompactOptionsVisibility() {
	const panel = document.querySelector('.board-settings');
	const toggleBtn = getEvalElement('evalToggleOptionsBtn');
	if (!panel || !toggleBtn) return;

	if (evalState.enabled) {
		toggleBtn.disabled = false;
		if (evalState.optionsHidden) {
			panel.classList.add('board-settings--compact');
			toggleBtn.textContent = 'Show Options';
		} else {
			panel.classList.remove('board-settings--compact');
			toggleBtn.textContent = 'Hide Options';
		}
	} else {
		panel.classList.remove('board-settings--compact');
		toggleBtn.disabled = true;
		toggleBtn.textContent = 'Show Options';
	}
}

function buildEvaluationRoutes(data) {
	const routes = [];
	const bestPv = data.pv && data.pv.length > 0 ? data.pv : data.best_move ? [data.best_move] : [];
	if (bestPv.length > 0) {
		routes.push({
			key: 'best_pv',
			label: 'Best PV',
			moves: bestPv,
			score: data.score,
			probability: null,
			hold_used: data.hold_used,
			input_sequence: data.input_sequence,
		});
	}

	if (Array.isArray(data.candidates)) {
		data.candidates.forEach((candidate, idx) => {
			const pct = typeof candidate.probability == 'number' ? ` ${(candidate.probability * 100).toFixed(1)}%` : '';
			routes.push({
				key: `candidate_${idx}`,
				label: `Candidate ${idx + 1}${pct}`,
				moves: [candidate],
				score: candidate.score,
				probability: candidate.probability,
				hold_used: candidate.hold_used,
				input_sequence: candidate.input_sequence,
			});
		});
	}

	return routes;
}

function preferredRouteKeyForMode(routes) {
	if (!routes || !routes.length) return '';

	if (evalState.routeFollowMode == 'candidate1') {
		const candidate1 = routes.find((r) => r.key == 'candidate_0');
		if (candidate1) return candidate1.key;
	}

	const bestPv = routes.find((r) => r.key == 'best_pv');
	if (bestPv) return bestPv.key;

	return routes[0].key;
}

function isPcModeEnabled() {
	return !!getEvalElement('evalPcMode')?.checked;
}

function currentBoardHeight() {
	for (let i = 0; i < boardSize[1]; i++) {
		if (board[i].some((cell) => cell.t == 1)) {
			return boardSize[1] - i;
		}
	}
	return 0;
}

var pcSetupData = null;
var pcSetupDataPromise = null;

function loadPcSetupData() {
	if (pcSetupData) return Promise.resolve(pcSetupData);
	if (pcSetupDataPromise) return pcSetupDataPromise;

	pcSetupDataPromise = fetch('./pc_setups.json', { cache: 'no-store' })
		.then((res) => (res.ok ? res.json() : null))
		.then((data) => {
			pcSetupData = data || {};
			return pcSetupData;
		})
		.catch(() => {
			pcSetupData = {};
			return pcSetupData;
		});

	return pcSetupDataPromise;
}

function currentBagPieces() {
	// Remaining pieces in the current bag, active piece first. Bag separators
	// ('|') delimit the current bag in the queue.
	const bag = [];
	if (piece) bag.push(piece);
	for (let i = 0; i < queue.length; i++) {
		if (queue[i] == '|') break;
		bag.push(queue[i]);
	}
	return bag;
}

function pcSetupCountForBag(bagPieces) {
	// The best-chance-field tables are indexed by the PC number in a PC loop,
	// not by raw pieces left in the bag. zztetris's PC(n) helper (zztetris.js)
	// builds the current bag for the nth PC with (10 - 3n) % 7 pieces, so the
	// inverse is n = (2 * available) % 7 + 1. `available` counts the current
	// bag plus the held piece, since a carried-over hold is part of the same
	// window the tables were generated for (e.g. 3 in bag + 1 hold == PC 2).
	const available = Math.max(1, Math.min(7, bagPieces.length + (holdP ? 1 : 0)));
	return (2 * available) % 7 + 1;
}

function setupBoardToCells(boardStr) {
	// boardStr is 4 rows x 10 cols, row 0 is the top row. Engine y=0 is the
	// bottom, so the top row maps to y=3.
	const cells = [];
	if (!boardStr) return cells;
	for (let r = 0; r < 4; r++) {
		for (let c = 0; c < 10; c++) {
			const ch = boardStr[r * 10 + c];
			if (!ch || ch == '_') continue;
			cells.push({ x: c, y: 3 - r, piece: ch });
		}
	}
	return cells;
}

function partitionPieceCellsAll(pieceChar, cells, acc, found, cap) {
	// Enumerate exact covers of `cells` with copies of the given tetromino.
	// A terrain can usually be dissected several ways (two I pieces can swap
	// cells, interlocking pieces can be assigned differently), and only some
	// dissections are droppable in the queue order, so collect them all.
	if (found.length >= cap) return;
	if (cells.length == 0) {
		found.push(acc.map((part) => ({ move: { ...part.move }, cells: part.cells.slice() })));
		return;
	}
	const base = pieceBaseCoords[pieceChar];
	if (!base || cells.length % base.length != 0) return;

	const first = cells[0];
	for (let rotation = 0; rotation < 4; rotation++) {
		const rotated = base.map(([x, y]) => rotateCoordForEngine(rotation, x, y));
		for (const rc of rotated) {
			const dx = first.x - rc.x;
			const dy = first.y - rc.y;
			const matched = [];
			let ok = true;
			for (const rcell of rotated) {
				const cell = cells.find(
					(c) => c.x == rcell.x + dx && c.y == rcell.y + dy && !matched.includes(c)
				);
				if (!cell) {
					ok = false;
					break;
				}
				matched.push(cell);
			}
			if (!ok) continue;

			const remaining = cells.filter((c) => !matched.includes(c));
			acc.push({ move: { piece: charToEnginePiece[pieceChar], rotation, x: dx, y: dy }, cells: matched });
			partitionPieceCellsAll(pieceChar, remaining, acc, found, cap);
			acc.pop();
		}
	}
}

function enumeratePcSetupDissections(boardStr, cap = 64) {
	// All ways to cut the setup terrain into its four pieces, as flat move
	// lists. The caller tries each dissection until one is droppable in the
	// queue order.
	const pools = {};
	for (const cell of setupBoardToCells(boardStr)) {
		(pools[cell.piece] = pools[cell.piece] || []).push(cell);
	}

	const perPiece = {};
	for (const ch of Object.keys(pools)) {
		const found = [];
		partitionPieceCellsAll(ch, pools[ch], [], found, cap);
		if (!found.length) return [];
		perPiece[ch] = found;
	}

	const chars = Object.keys(perPiece);
	const out = [];
	const combine = (idx, acc) => {
		if (out.length >= cap) return;
		if (idx === chars.length) {
			out.push(acc.flat().map((part) => part.move));
			return;
		}
		for (const cover of perPiece[chars[idx]]) {
			acc.push(cover);
			combine(idx + 1, acc);
			acc.pop();
		}
	};
	combine(0, []);
	return out;
}

function pcSetupPlacementOrderFromMoves(moves, queuePieces, allowHold, holdPiece, requireDropPath = true) {
	// A field is only useful if its pieces can actually be placed in an order
	// the queue allows. Model one hold slot and gravity: a piece can be
	// dropped into its final cells only when they are free and supported from
	// below. With `requireDropPath` (setup routes) every cell above them must
	// also be clear, so the overlay can be followed with straight drops; PC
	// lines from the solver are already real placements, so they pass false.
	//
	// `queuePieces` is the playable queue with bag separators ('|') kept, so
	// the returned post-setup queue stays bag-accurate. `holdPiece` seeds the
	// hold slot with the piece already sitting there.
	//
	// Returns { order, queue, hold } where `order` is the playable order
	// (indices into `moves`), `queue` is the remaining queue with separators,
	// and `hold` is the piece left in the hold slot; null if not buildable.
	if (!Array.isArray(moves) || !moves.length || moves.length > 10) return null;

	const targets = moves.map((mv) => ({
		piece: enginePieceToChar[mv.piece],
		cells: getMoveCells(mv),
	}));
	const targetKeys = targets.map((t) => t.cells.map((c) => c.y * 10 + c.x));
	const fullMask = (1 << targets.length) - 1;

	const occupiedForMask = (mask) => {
		const occ = new Set();
		for (let i = 0; i < targets.length; i++) {
			if (mask & (1 << i)) {
				for (const k of targetKeys[i]) occ.add(k);
			}
		}
		return occ;
	};

	const canPlace = (target, occ) => {
		for (const c of target.cells) {
			if (occ.has(c.y * 10 + c.x)) return false;
		}
		let supported = false;
		for (const c of target.cells) {
			if (c.y === 0 || occ.has((c.y - 1) * 10 + c.x)) {
				supported = true;
				break;
			}
		}
		if (!supported) return false;
		if (!requireDropPath) return true;
		// Straight-drop path: nothing may sit above the target cells.
		for (const c of target.cells) {
			for (let y = c.y + 1; y < 4; y++) {
				const own = target.cells.some((o) => o.x === c.x && o.y === y);
				if (!own && occ.has(y * 10 + c.x)) return false;
			}
		}
		return true;
	};

	const seen = new Set();
	const stack = [{ queue: queuePieces.slice(), hold: holdPiece || null, mask: 0, order: [] }];
	while (stack.length) {
		const st = stack.pop();
		const key = st.queue.join('') + '|' + (st.hold || '_') + '|' + st.mask;
		if (seen.has(key)) continue;
		seen.add(key);
		if (st.mask === fullMask) return { order: st.order, queue: st.queue, hold: st.hold };

		const occ = occupiedForMask(st.mask);
		let qi = 0;
		while (qi < st.queue.length && st.queue[qi] === '|') qi++;
		const current = qi < st.queue.length ? st.queue[qi] : null;

		// Push the hold swap first so direct placements (pushed after, and
		// therefore popped first) are preferred; holding is only used when the
		// setup genuinely needs it.
		if (allowHold && current) {
			const nq = st.queue
				.slice(0, qi)
				.concat(st.hold != null ? [st.hold] : [], st.queue.slice(qi + 1));
			stack.push({ queue: nq, hold: current, mask: st.mask, order: st.order });
		}

		if (current) {
			for (let i = targets.length - 1; i >= 0; i--) {
				if ((st.mask & (1 << i)) === 0 && targets[i].piece === current && canPlace(targets[i], occ)) {
					stack.push({
						queue: st.queue.slice(0, qi).concat(st.queue.slice(qi + 1)),
						hold: st.hold,
						mask: st.mask | (1 << i),
						order: st.order.concat(i),
					});
				}
			}
		}
	}
	return null;
}

function buildPcSetupRoutes(pcCount) {
	const pcSet = (pcSetupData || {})[String(pcCount)] || {};
	const bagPieces = currentBagPieces();

	// The first five available pieces (active piece first), crossing into the
	// next bag if the current bag is short.
	const available = [];
	if (piece) available.push(piece);
	for (const p of queue) {
		if (p == '|') continue;
		available.push(p);
		if (available.length >= 5) break;
	}
	const firstFive = available.slice(0, 5);

	// The held piece is available too, so a setup may use it instead of one of
	// the five upcoming pieces. Enumerate 4-subsets of the full pool.
	const pool = holdP ? [holdP, ...firstFive] : firstFive;
	const combos = new Set();
	for (let a = 0; a < pool.length; a++) {
		for (let b = a + 1; b < pool.length; b++) {
			for (let c = b + 1; c < pool.length; c++) {
				for (let d = c + 1; d < pool.length; d++) {
					combos.add([pool[a], pool[b], pool[c], pool[d]].sort().join(''));
				}
			}
		}
	}

	// The queue the setup is played from: active piece first, bag separators
	// kept so the post-setup queue stays bag-accurate.
	const playQueue = [];
	if (piece) playQueue.push(piece);
	for (const p of queue) playQueue.push(p);

	const routes = [];
	let idx = 0;
	for (const combo of combos) {
		const setups = pcSet[combo];
		if (!Array.isArray(setups)) continue;
		for (const setup of setups) {
			// Try every dissection of the terrain until one is droppable in
			// the queue order; a terrain that only works with a tuck or spin
			// is not shown as a followable setup.
			let chosen = null;
			for (const moves of enumeratePcSetupDissections(setup.board || '')) {
				const res = pcSetupPlacementOrderFromMoves(moves, playQueue, true, holdP);
				if (res) {
					chosen = { moves, res };
					break;
				}
			}
			if (!chosen) continue;
			const prob = parseFloat(String(setup.prob || '').replace('%', '').trim());
			routes.push({
				key: `pc_setup_${idx++}`,
				label: `PC ${combo}${Number.isFinite(prob) ? ` ${prob.toFixed(1)}%` : ''}`,
				moves: chosen.moves,
				// Playable order (indices into `moves`) so the overlay can show
				// the piece the queue actually allows next.
				orderedMoves: chosen.res.order.map((i) => chosen.moves[i]),
				// Queue and hold after the setup, bag separators preserved.
				postQueue: chosen.res.queue,
				postHold: chosen.res.hold,
				score: Number.isFinite(prob) ? prob : 0,
				probability: Number.isFinite(prob) ? prob / 100 : null,
				hold_used: false,
				setup: { combo, board: setup.board, prob },
			});
		}
	}

	routes.sort((a, b) => b.score - a.score);
	return { routes: dedupePcSetupRoutes(routes).slice(0, 12), bagPieces, pcCount, firstFive };
}

function canonicalPcSetupBoard(boardStr) {
	// The source table lists several setups per combo, often the same terrain
	// with the pieces assigned differently, and mirrored terrains are the same
	// shape. Reduce the board to its filled-cell pattern, trim empty columns,
	// and pick the lexicographically smaller of the board and its horizontal
	// mirror so equivalent terrains collapse to one route.
	if (!boardStr || boardStr.length < 40) return boardStr || '';
	const rows = [];
	for (let r = 0; r < 4; r++) {
		rows.push(
			boardStr
				.slice(r * 10, r * 10 + 10)
				.split('')
				.map((ch) => (ch === '_' ? '_' : '#'))
				.join('')
		);
	}
	const colEmpty = (c) => rows.every((row) => row[c] === '_');
	let cs = 0;
	let ce = 9;
	while (cs <= ce && colEmpty(cs)) cs++;
	while (ce >= cs && colEmpty(ce)) ce--;
	const trimmed = rows.map((row) => row.slice(cs, ce + 1));
	const mirrored = trimmed.map((row) => row.split('').reverse().join(''));
	const straight = trimmed.join('/');
	const flipped = mirrored.join('/');
	return straight <= flipped ? straight : flipped;
}

function dedupePcSetupRoutes(routes) {
	// Routes are already sorted best-first, so keeping the first occurrence of
	// each canonical terrain keeps the highest-probability version.
	const seen = new Set();
	const unique = [];
	for (const route of routes) {
		const key = route.setup ? canonicalPcSetupBoard(route.setup.board) : route.key;
		if (seen.has(key)) continue;
		seen.add(key);
		unique.push(route);
	}
	return unique;
}

function applyPcSetup(route) {
	if (!route || !route.setup) return false;
	const cells = setupBoardToCells(route.setup.board);
	if (!cells.length) return false;

	// The plan starts from the board the setup is applied to, so the overlay
	// can follow the setup pieces and then the PC line the engine returns.
	const startRows = boardRowsForEngine();

	for (let i = 0; i < boardSize[1]; i++) {
		for (let x = 0; x < boardSize[0]; x++) {
			board[i][x] = { t: 0, c: '' };
		}
	}
	for (const cell of cells) {
		const row = boardSize[1] - 1 - cell.y;
		if (row < 0 || row >= boardSize[1]) continue;
		board[row][cell.x] = { t: 1, c: cell.piece };
	}

	// Consume the setup pieces exactly as the verified order did, so the
	// remaining queue matches what the PC check was run against.
	const q = (route.postQueue || []).slice();
	while (q[0] === '|') q.shift();
	piece = q.shift() || '';
	queue = q;
	holdP = route.postHold || '';
	// Keep the bag separators honest: a complete trailing bag needs its
	// separator before a new bag is appended.
	let sinceSep = 0;
	for (let i = queue.length - 1; i >= 0 && queue[i] !== '|'; i--) sinceSep++;
	if (sinceSep === 7) queue.push('|');
	// Keep two full bags after the setup so the engine's PC line and the
	// pieces the game will actually deal come from the same queue.
	while (queue.length < 17) {
		for (const p of names.shuffle()) queue.push(p);
		queue.push('|');
	}
	xPOS = spawn[0];
	yPOS = spawn[1];
	rot = 0;
	clearActive();
	checkTopOut();
	updateGhost();
	setShape();
	updateQueue();
	updateHistory();

	// The board changed: drop the empty-board route list and any verification
	// still running against it, then analyze the new position. Keep the setup
	// route visible while the engine finds the PC line, and arm the plan so
	// the overlay survives the search and the pieces the player places.
	evalState.analysisGeneration++;
	evalState.lastAppliedHash = '';
	evalState.latestData = {
		raw: { pc_setup: true },
		routes: [route],
		score: route.score,
	};
	evalState.pcSetupSolutions = route.pcSolutions || [];
	evalState.pcSetupBoard = route.setup.board;
	evalState.pcSetupQueue = [piece, ...queue].join('');
	armPcSetupPlan(route, startRows);
	renderRoutesList();
	rebuildEvaluationOverlay();
	setEvalStatus(`Applied PC setup ${route.setup.combo}. Finding the PC line...`);
	if (evalState.enabled) analyzeWithEngine(true);
	return true;
}

// gomen models the queue as concrete pieces followed by bag wildcards. Long
// concrete chains (>= 8 pieces) are mis-solved by gomen, so the concrete
// prefix is capped at the current bag remainder; complete bags after it are
// passed as bag wildcards with their exact piece multiset.
function pcSetupGomenQueueSpec(postQueue) {
	const bags = [];
	let current = [];
	for (const p of postQueue || []) {
		if (p === '|') {
			bags.push(current);
			current = [];
		} else {
			current.push(p);
		}
	}
	if (current.length) bags.push(current);

	const strict = (bags.shift() || []).slice(0, 7).join('');
	let spec = strict;
	for (const bag of bags) {
		// A bag holds at most 7 pieces; a longer run means two bags were
		// merged by the queue extension, so split it back into bags.
		for (let i = 0; i < bag.length; i += 7) {
			spec += `[${bag.slice(i, i + 7).join('')}]`;
		}
	}
	spec += '[IJLOSTZ]2';
	return { spec, strictLength: strict.length };
}

// Fast PC-existence check for the current position with the gomen solver.
// Used to tell the player a PC exists when the engine search runs out of
// budget before producing a move line.
async function gomenPcCount() {
	const rows = boardRowsForEngine();
	let garbage = 0n;
	for (let y = 0; y < 4; y++) {
		for (let x = 0; x < 10; x++) {
			if (rows[y] & (1 << x)) garbage |= 1n << BigInt(y * 10 + x);
		}
	}
	const playQueue = [];
	if (piece) playQueue.push(piece);
	for (const p of queue) playQueue.push(p);
	const { spec } = pcSetupGomenQueueSpec(playQueue);
	const data = await gomenSolver.solve({ garbage, queue: spec, hold: true, timeoutMs: 5000 });
	return data.count || 0;
}

// Ask the gomen solver whether each setup reaches a PC with the queue the
// player actually has. The solver is exhaustive for the 4-row window, so the
// answer is deterministic and does not depend on a time budget.
async function verifyPcSetupRoutes(routes) {
	const generation = evalState.analysisGeneration;
	let anyVerified = false;
	let anyChecked = false;
	for (const route of routes) {
		if (!route.setup) continue;
		// The board changed (a setup was applied or the player moved): stop
		// updating a route list that no longer describes the position.
		if (generation !== evalState.analysisGeneration) return { anyVerified, anyChecked };
		try {
			let garbage = 0n;
			for (const cell of setupBoardToCells(route.setup.board)) {
				if (cell.x >= 0 && cell.x < 10 && cell.y >= 0 && cell.y < 4) {
					garbage |= 1n << BigInt(cell.y * 10 + cell.x);
				}
			}
			const { spec, strictLength } = pcSetupGomenQueueSpec(route.postQueue);
			let data = await gomenSolver.solve({ garbage, queue: spec, hold: true });
			let count = data.count;
			// gomen's hold slot starts empty; a full hold slot is not modelled,
			// so retry with the held piece as the next piece.
			if (!count && route.postHold && strictLength < 7) {
				data = await gomenSolver.solve({ garbage, queue: route.postHold + spec, hold: true });
				count = data.count;
			}
			if (generation !== evalState.analysisGeneration) return { anyVerified, anyChecked };
			route.pcCheck = count > 0 ? 'verified' : 'none';
			route.pcSolutions = data.solutions || [];
			anyChecked = true;
			if (route.pcCheck === 'verified') anyVerified = true;
		} catch (error) {
			route.pcCheck = 'unchecked';
			setEvalStatus(`PC solver error: ${error.message}`, true);
		}
		updatePcSetupRouteItem(route);
	}
	return { anyVerified, anyChecked };
}

function pcSetupRouteStatus(route) {
	if (route.continuation) return 'continuation';
	if (route.pcCheck === 'verified') return 'PC found';
	if (route.pcCheck === 'none') return 'no PC';
	if (route.pcCheck === 'checking') return 'checking...';
	if (route.pcCheck === 'skipped') return 'unchecked';
	return '';
}

function pcSetupRouteText(route) {
	const status = pcSetupRouteStatus(route);
	return status ? `${route.label} - ${status}` : route.label;
}

function updatePcSetupRouteItem(route) {
	const listEl = getEvalElement('evalRoutesList');
	if (!listEl) return;
	const item = listEl.querySelector(`[data-route-key="${route.key}"]`);
	if (item) item.textContent = pcSetupRouteText(route);
}

function boardRowsEqual(a, b) {
	for (let y = 0; y < 40; y++) {
		if (a[y] !== b[y]) return false;
	}
	return true;
}

// Simulate the setup in the order the queue allows, including gravity and line
// clears, starting from the board the plan was armed on. Returns whether the
// live board still matches some point of the route, and the overlay for the
// moves still to come (the next one is `step: 0`).
function simulatePcSetupPlan(plan) {
	const ordered = plan.orderedMoves || plan.moves;
	if (!Array.isArray(ordered) || !ordered.length) {
		return { matched: false, overlay: [] };
	}

	const start = plan.startRows || boardRowsForEngine();
	const current = boardRowsForEngine();
	let rows = start.slice();
	let visualClearLift = 0;
	let matchedStep = boardRowsEqual(rows, current) ? 0 : -1;
	const stepCells = [];

	for (const move of ordered) {
		const cells = getMoveCells(move);
		if (!cells.length) continue;
		if (!cells.every((cell) => (rows[cell.y] & (1 << cell.x)) === 0)) break;

		const placed = [];
		for (const cell of cells) {
			rows[cell.y] |= 1 << cell.x;
			// Draw at the pre-clear position so the overlay lines up with the
			// board, which is not visually cleared while the route is followed.
			placed.push({ x: cell.x, y: cell.y + visualClearLift, piece: cell.piece });
		}
		stepCells.push(placed);

		const nextRows = [];
		for (let y = 0; y < 40; y++) {
			if (rows[y] !== 0x3ff) nextRows.push(rows[y]);
		}
		visualClearLift += 40 - nextRows.length;
		while (nextRows.length < 40) nextRows.push(0);
		rows = nextRows;

		if (boardRowsEqual(rows, current)) matchedStep = stepCells.length;
	}

	if (matchedStep < 0) return { matched: false, overlay: [] };

	const overlay = [];
	for (let s = matchedStep; s < stepCells.length; s++) {
		for (const cell of stepCells[s]) {
			overlay.push({ ...cell, step: s - matchedStep });
		}
	}
	return { matched: true, overlay };
}

function pcSetupPlanMatchesBoard(plan) {
	if (!plan || !plan.cells || !plan.cells.length) return false;
	return simulatePcSetupPlan(plan).matched;
}

function computePcSetupPlanOverlay(plan) {
	return simulatePcSetupPlan(plan).overlay;
}

function armPcSetupPlan(route, startRows = boardRowsForEngine()) {
	if (!route || !route.setup) return;
	const cells = setupBoardToCells(route.setup.board);
	if (!cells.length) return;
	const setupMoves = (route.orderedMoves || route.moves || []).slice();
	evalState.pcSetupPlan = {
		combo: route.setup.combo,
		board: route.setup.board,
		cells,
		moves: setupMoves.slice(),
		orderedMoves: setupMoves.slice(),
		setupMoves,
		startRows: startRows.slice(),
		pcMovesLoaded: false,
	};
}

function clearPcSetupPlan() {
	evalState.pcSetupPlan = null;
}

function setRouteFollowModeFromSelection(routeKey) {
	if (routeKey == 'best_pv') {
		evalState.routeFollowMode = 'pv';
		LS.evalRouteFollowMode = 'pv';
		return;
	}

	evalState.routeFollowMode = 'candidate1';
	LS.evalRouteFollowMode = 'candidate1';
}

function moveToInputRequest(moveObj) {
	return {
		piece: moveObj.piece,
		rotation: moveObj.rotation,
		x: moveObj.x,
		y: moveObj.y,
		spin: moveObj.spin,
	};
}

function engineInputName(code) {
	switch (code) {
		case 0:
			return 'NoInput';
		case 1:
			return 'ShiftRight';
		case 2:
			return 'ShiftLeft';
		case 3:
			return 'DasRight';
		case 4:
			return 'DasLeft';
		case 5:
			return 'RotateCw';
		case 6:
			return 'RotateCcw';
		case 7:
			return 'RotateFlip';
		case 8:
			return 'SoftDrop';
		case 9:
			return 'HardDrop';
		default:
			return `Unknown(${code})`;
	}
}

function analyzeInputSequenceHeuristics(inputs) {
	const arr = Array.isArray(inputs) ? inputs : [];
	const rotationCodes = new Set([5, 6, 7]);
	const shiftCodes = new Set([1, 2, 3, 4]);
	const softDropCode = 8;

	let rotationCount = 0;
	let shiftCount = 0;
	let softDropCount = 0;

	for (const code of arr) {
		if (rotationCodes.has(code)) rotationCount++;
		if (shiftCodes.has(code)) shiftCount++;
		if (code == softDropCode) softDropCount++;
	}

	const suspiciousNoShiftRotationHeavy = shiftCount == 0 && rotationCount >= 4;
	const suspiciousSoftDropThenRotationSpam = softDropCount >= 2 && rotationCount >= 5;

	return {
		length: arr.length,
		rotation_count: rotationCount,
		shift_count: shiftCount,
		softdrop_count: softDropCount,
		suspicious_no_shift_rotation_heavy: suspiciousNoShiftRotationHeavy,
		suspicious_softdrop_then_rotation_spam: suspiciousSoftDropThenRotationSpam,
	};
}

async function getInputCountForMove(apiBase, rows, moveObj, force) {
	const res = await fetch(`${apiBase}/v1/get_input_sequence`, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
		},
		body: JSON.stringify({
			board_rows: rows,
			mv: moveToInputRequest(moveObj),
			use_finesse: true,
			force,
		}),
	});

	if (!res.ok) return -1;
	const data = await res.json();
	if (typeof data.input_count == 'number') return data.input_count;
	if (Array.isArray(data.inputs)) return data.inputs.length;
	return -1;
}

async function getInputSequenceForMove(apiBase, rows, moveObj, force) {
	const useWasm = !!getEvalElement('evalUseWasm')?.checked;
	if (useWasm) {
		// WASM engine results usually have input_sequence attached to the route.
		// If we are here, it means we don't have it.
		// For Fusion WASM, we might need to expose pathfinder if it's critical.
		return [];
	}

	const res = await fetch(`${apiBase}/v1/get_input_sequence`, {
		method: 'POST',
		headers: {
			'content-type': 'application/json',
		},
		body: JSON.stringify({
			board_rows: rows,
			mv: moveToInputRequest(moveObj),
			use_finesse: true,
			force,
		}),
	});

	if (!res.ok) return [];
	const data = await res.json();
	return Array.isArray(data.inputs) ? data.inputs : [];
}

async function isMoveInEngineMovegen(apiBase, rows, pieceId, moveObj) {
	if (pieceId === undefined || pieceId === null || !moveObj) return null;

	const useWasm = !!getEvalElement('evalUseWasm')?.checked;
	const engineType = getEvalElement('evalEngineType')?.value || 'fusion';

	try {
		let moves = [];
		if (useWasm) {
			if (engineType === 'fusion' && wasmHelper.fusion.ready) {
				const { JsBoard, get_all_moves } = wasmHelper.fusion.module;
				const board = JsBoard.from_rows(new BigUint64Array(rows.map(BigInt)));
				moves = get_all_moves(board, pieceId) || [];
			} else if (engineType === 'falcon') {
				// Falcon currently doesn't expose get_all_moves in WASM, 
				// assume it's valid if found by search
				return true;
			}
		} else {
			const res = await fetch(`${apiBase}/v1/get_all_moves`, {
				method: 'POST',
				headers: {
					'content-type': 'application/json',
				},
				body: JSON.stringify({
					board_rows: rows,
					current_piece: pieceId,
				}),
			});

			if (!res.ok) return null;
			const data = await res.json();
			moves = Array.isArray(data?.moves) ? data.moves : [];
		}

		return moves.some(
			(m) =>
				m?.piece == moveObj.piece &&
				m?.rotation == moveObj.rotation &&
				m?.x == moveObj.x &&
				m?.y == moveObj.y &&
				m?.spin == moveObj.spin
		);
	} catch (error) {
		return null;
	}
}

function buildSimBoardFromEngineRows(rows) {
	const occ = Array.from({ length: 40 }, () => Array(10).fill(false));
	for (let y = 0; y < 40; y++) {
		const rowMask = rows[y] || 0;
		for (let x = 0; x < 10; x++) {
			if (rowMask & (1 << x)) occ[y][x] = true;
		}
	}
	return occ;
}

function simCanMove(occ, pieceChar, rot, x, y) {
	const base = pieceBaseCoords[pieceChar];
	if (!base) return false;

	for (const [dx, dy] of base) {
		const r = rotateCoordForEngine(rot, dx, dy);
		const bx = x + r.x;
		const by = y + r.y;
		if (bx < 0 || bx >= 10 || by < 0 || by >= 40) return false;
		if (occ[by][bx]) return false;
	}

	return true;
}

function simRotateState(occ, state, pieceChar, dir) {
	const nextRot = (state.rot + rotDir[dir]) % 4;
	const key = `${pieceChar == 'I' ? 'I' : 'N'}${state.rot}-${nextRot}`;
	const kickList = kicks[key] || [];

	for (const kick of kickList) {
		const nx = state.x + kick[0];
		const ny = state.y + kick[1];
		if (simCanMove(occ, pieceChar, nextRot, nx, ny)) {
			state.x = nx;
			state.y = ny;
			state.rot = nextRot;
			return true;
		}
	}

	return false;
}

function simCurrentCellsEngine(state, pieceChar) {
	const base = pieceBaseCoords[pieceChar];
	if (!base) return [];

	const out = [];
	for (const [dx, dy] of base) {
		const r = rotateCoordForEngine(state.rot, dx, dy);
		const bx = state.x + r.x;
		const by = state.y + r.y;
		if (bx < 0 || bx >= 10 || by < 0 || by >= 40) continue;
		out.push({ x: bx, y: by, piece: pieceChar });
	}
	return out;
}

function sameCellSet(a, b) {
	if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
	const key = (c) => `${c.x},${c.y}`;
	const setA = new Set(a.map(key));
	for (const c of b) {
		if (!setA.has(key(c))) return false;
	}
	return true;
}

function simulateLocalInputSequence(rows, moveObj, inputs) {
	const pieceChar = enginePieceToChar[moveObj?.piece];
	if (!pieceChar || !Array.isArray(inputs)) {
		return { ok: false, reason: 'invalid move or inputs', match: false };
	}

	const occ = buildSimBoardFromEngineRows(rows);
	const state = {
		x: 4,
		y: 21,
		rot: 0,
	};

	if (!simCanMove(occ, pieceChar, state.rot, state.x, state.y)) {
		return { ok: false, reason: 'spawn blocked in local simulator', match: false };
	}

	for (const code of inputs) {
		switch (code) {
			case 0:
				break;
			case 1:
				if (simCanMove(occ, pieceChar, state.rot, state.x - 1, state.y)) state.x--;
				break;
			case 2:
				if (simCanMove(occ, pieceChar, state.rot, state.x + 1, state.y)) state.x++;
				break;
			case 3:
				while (simCanMove(occ, pieceChar, state.rot, state.x - 1, state.y)) state.x--;
				break;
			case 4:
				while (simCanMove(occ, pieceChar, state.rot, state.x + 1, state.y)) state.x++;
				break;
			case 5:
				simRotateState(occ, state, pieceChar, 'CW');
				break;
			case 6:
				simRotateState(occ, state, pieceChar, 'CCW');
				break;
			case 7:
				simRotateState(occ, state, pieceChar, 'R180');
				break;
			case 8:
				if (simCanMove(occ, pieceChar, state.rot, state.x, state.y - 1)) state.y--;
				break;
			case 9:
				while (simCanMove(occ, pieceChar, state.rot, state.x, state.y - 1)) state.y--;
				break;
			default:
				return { ok: false, reason: `unknown input code ${code}`, match: false };
		}
	}

	const targetCells = getMoveCells(moveObj);
	const finalCells = simCurrentCellsEngine(state, pieceChar);
	const match = sameCellSet(targetCells, finalCells);

	return {
		ok: true,
		match,
		final_state: { x: state.x, y: state.y, rotation: state.rot },
		final_cells: finalCells,
		target_cells: targetCells,
	};
}

function reachabilityMoveVariants(moveObj) {
	if (!moveObj) return [];

	const variants = [];
	const seen = new Set();
	let allowedSpins;
	if (moveObj.piece == 2) {
		// T piece: NoSpin/Mini/Full are all valid labels.
		allowedSpins = [0, 1, 2];
	} else if (moveObj.piece == 1) {
		// O piece: no spin classification.
		allowedSpins = [0];
	} else {
		// I/J/L/S/Z: no-spin or all-spin mini only.
		allowedSpins = [0, 1];
	}

	const preferredSpin = Number.isInteger(moveObj.spin) ? moveObj.spin : 0;
	const spins = [preferredSpin, ...allowedSpins].filter((v) => allowedSpins.includes(v));

	for (const spin of spins) {
		const variant = {
			piece: moveObj.piece,
			rotation: moveObj.rotation,
			x: moveObj.x,
			y: moveObj.y,
			spin,
		};
		const key = `${variant.piece}:${variant.rotation}:${variant.x}:${variant.y}:${variant.spin}`;
		if (seen.has(key)) continue;
		seen.add(key);
		variants.push(variant);
	}

	return variants;
}

function applyEngineInputCode(code) {
	if (!evalControlApi) return false;

	switch (code) {
		case 0:
		case 'none':
			// NoInput: explicit no-op to keep mapping total.
			return true;
		case 1:
		case 'moveRight':
			evalControlApi.moveRight();
			return true;
		case 2:
		case 'moveLeft':
			evalControlApi.moveLeft();
			return true;
		case 3:
		case 'dasRight':
			evalControlApi.dasRight();
			return true;
		case 4:
		case 'dasLeft':
			evalControlApi.dasLeft();
			return true;
		case 5:
		case 'rotateCW':
			evalControlApi.rotateCw();
			return true;
		case 6:
		case 'rotateCCW':
			evalControlApi.rotateCcw();
			return true;
		case 7:
		case 'rotate180':
			evalControlApi.rotateFlip();
			return true;
		case 8:
		case 'softDrop':
			evalControlApi.softDrop();
			return true;
		case 9:
		case 'hardDrop':
			evalControlApi.hardDrop();
			return true;
		default:
			return false;
	}
}

async function playRoute(route) {
	if (!route || !route.moves?.length) return;
	if (!evalControlApi) {
		setEvalStatus('Playback unavailable before game init.', true);
		return;
	}
	if (evalState.playbackInFlight) {
		setEvalStatus('Playback already running.');
		return;
	}

	const apiBaseInput = getEvalElement('evalApiBase');
	const apiBase = normalizeEvalApiBase(apiBaseInput?.value || getDefaultEvalApiBase());
	const ips = getPlaybackInputRate();
	const stepDelayMs = 1000 / Math.max(ips, 0.1);
	const gravEl = document.getElementById('grav');
	const gravWasChecked = gravEl ? gravEl.checked : false;
	if (gravEl) gravEl.checked = false;

	evalState.playbackInFlight = true;
	setEvalStatus(`Playing route at ${ips.toFixed(1)} input/s...`);

	const moveObj = route.moves[0];

	// Reset piece to spawn position and type before playback
	piece = enginePieceToChar[moveObj.piece] || piece;
	const offset = engineToFrontendOffset[piece] || { x: 0, y: 0 };

	// Reset to engine spawn position (4, 21) mapped to frontend coords
	xPOS = 4 + offset.x;
	yPOS = (boardSize[1] - 1 - 21) + offset.y; // Engine y=21 is spawn_row
	rot = 0;
	clearActive();
	updateGhost();
	setShape();

	try {
		if (route.hold_used && evalControlApi.hold) {
			evalControlApi.hold();
			await sleepMs(stepDelayMs);
		}

		const rows = boardRowsForEngine();
		let inputs = route.input_sequence;
		if (!inputs) {
			inputs = await getInputSequenceForMove(apiBase, rows, moveObj, false);
		}

		if (!inputs || !inputs.length) {
			setEvalStatus('Playback stopped: no input sequence for selected move.', true);
			return;
		}

		// Optimized input playback: group repeated inputs to execute them faster.
		// "The repeated command (shift, rotation) should executed faster as one single input time."
		// "The SDR when executing the softdrop should be a non zero value."
		const SDR_DELAY_MS = 10; // Fast SDR for softdrop playback

		let lastX = xPOS, lastY = yPOS, lastRot = rot;

		for (let i = 0; i < inputs.length; i++) {
			const code = inputs[i];
			const nextCode = i < inputs.length - 1 ? inputs[i + 1] : null;

			if (code === 9) {
				// Hard drop is about to happen, capture the position it will land at
				lastX = xPOS;
				lastY = yGHO; // Hard drop lands at ghost
				lastRot = rot;
			}

			applyEngineInputCode(code);

			if (code !== 9) {
				// Capture current position for normal moves
				lastX = xPOS;
				lastY = yPOS;
				lastRot = rot;
			}

			// If next command is the same, and it's a "repeatable" command, don't wait or wait less.
			// Repeatable: ShiftLeft(1), ShiftRight(2), DasLeft(3), DasRight(4), RotateCw(5), RotateCcw(6), RotateFlip(7), SoftDrop(8)
			const isRepeatable = code >= 1 && code <= 8;
			const isSoftDrop = code === 8;

			if (nextCode === code && isRepeatable) {
				if (isSoftDrop) {
					await sleepMs(SDR_DELAY_MS);
				} else {
					// Execute identical shifts/rotations immediately (same frame)
					continue;
				}
			} else {
				await sleepMs(stepDelayMs);
			}
		}

		// Debug validation: check if final position matches target move
		const finalX = lastX - offset.x;
		const finalY = boardSize[1] - 1 - (lastY - offset.y);
		const finalRot = lastRot;

		if (finalX !== moveObj.x || finalY !== moveObj.y || finalRot !== moveObj.rotation) {
			console.error('Playback Position Mismatch!', {
				target: { x: moveObj.x, y: moveObj.y, rotation: moveObj.rotation },
				actual: { x: finalX, y: finalY, rotation: finalRot },
				inputs: inputs
			});
			setEvalStatus('Playback mismatch detected (see console).', true);
		} else {
			setEvalStatus('Move playback complete.');
		}
	} catch (error) {
		setEvalStatus(`Playback failed: ${error.message}`, true);
	} finally {
		if (gravEl) gravEl.checked = gravWasChecked;
		evalState.playbackInFlight = false;
	}
}

async function isMoveReachable(apiBase, rows, moveObj, mode) {
	if (!moveObj) return false;

	if (mode == 'strict') {
		const strictVariant = {
			piece: moveObj.piece,
			rotation: moveObj.rotation,
			x: moveObj.x,
			y: moveObj.y,
			spin: Number.isInteger(moveObj.spin) ? moveObj.spin : 0,
		};
		const strictCount = await getInputCountForMove(apiBase, rows, strictVariant, false);
		return strictCount > 0;
	}

	const variants = reachabilityMoveVariants(moveObj);
	if (!variants.length) return false;

	for (const variant of variants) {
		const strictCount = await getInputCountForMove(apiBase, rows, variant, false);
		if (strictCount > 0) return true;
	}

	return false;
}

async function filterRoutesByReachability(apiBase, rows, routes, mode) {
	if (!routes.length) return { routes: [], failedChecks: 0, relaxed: false };
	const useWasm = !!getEvalElement('evalUseWasm')?.checked;
	if (mode == 'off' || useWasm) return { routes, failedChecks: 0, relaxed: false };

	const checks = await Promise.all(
		routes.map(async (route) => {
			try {
				const reachable = await isMoveReachable(apiBase, rows, route.orderedMoves?.[0] || route.moves?.[0], mode);
				return { route, reachable, failed: false };
			} catch (error) {
				return { route, reachable: false, failed: true };
			}
		})
	);

	let failedChecks = 0;
	const filtered = checks
		.filter((entry) => {
			if (entry.failed) failedChecks++;
			return entry.reachable;
		})
		.map((entry) => entry.route);

	return { routes: filtered, failedChecks, relaxed: false };
}

function updateRouteSelectionClasses() {
	const listEl = getEvalElement('evalRoutesList');
	if (!listEl) return;
	listEl.querySelectorAll('.eval-route-item').forEach((item) => {
		item.classList.toggle('eval-route-item--active', item.dataset.routeKey == evalState.selectedRouteKey);
	});
}

function renderRoutesList() {
	const listEl = getEvalElement('evalRoutesList');
	if (!listEl) return;

	const routes = evalState.latestData?.routes || [];
	listEl.innerHTML = '';

	if (!routes.length) {
		listEl.textContent = 'No routes yet';
		evalState.selectedRouteKey = '';
		evalState.hoverRouteKey = '';
		return;
	}

	if (!routes.some((r) => r.key == evalState.selectedRouteKey)) {
		evalState.selectedRouteKey = preferredRouteKeyForMode(routes) || routes[0].key;
	}

	routes.forEach((route) => {
		const item = document.createElement('div');
		item.className = 'eval-route-item';
		item.dataset.routeKey = route.key;
		item.title = route.setup ? 'Double-click to apply this PC setup' : 'Double-click to play this route';
		if (route.key == evalState.selectedRouteKey) {
			item.classList.add('eval-route-item--active');
		}
		if (route.setup) {
			item.textContent = pcSetupRouteText(route);
		} else {
			const scoreText = `score ${formatEvalNumber(route.score)}`;
			const probText = typeof route.probability == 'number' ? `, p ${(route.probability * 100).toFixed(1)}%` : '';
			item.textContent = `${route.label} | ${scoreText}${probText}`;
		}

		item.addEventListener('mouseenter', () => {
			evalState.hoverRouteKey = route.key;
			rebuildEvaluationOverlay();
		});

		item.addEventListener('mouseleave', () => {
			evalState.hoverRouteKey = '';
			rebuildEvaluationOverlay();
		});

		item.addEventListener('click', () => {
			if (route.setup) {
				armPcSetupPlan(route);
			} else {
				clearPcSetupPlan();
				setRouteFollowModeFromSelection(route.key);
			}
			evalState.selectedRouteKey = route.key;
			evalState.hoverRouteKey = route.key;
			updateRouteSelectionClasses();
			rebuildEvaluationOverlay();
		});

		item.addEventListener('dblclick', () => {
			if (route.setup) {
				applyPcSetup(route);
				return;
			}
			setRouteFollowModeFromSelection(route.key);
			evalState.selectedRouteKey = route.key;
			evalState.hoverRouteKey = route.key;
			updateRouteSelectionClasses();
			rebuildEvaluationOverlay();
			playRoute(route);
		});

		listEl.appendChild(item);
	});
}

function simulateOverlayForRoute(routeMoves, baseRows) {
	let rows = baseRows.slice();
	const overlay = [];
	let visualClearLift = 0;

	routeMoves.forEach((moveObj, stepIndex) => {
		const cells = getMoveCells(moveObj);
		if (!cells.length) {
			console.warn('simulateOverlayForRoute: getMoveCells returned no cells for move', moveObj);
			return;
		}

		const legal = cells.every((cell) => {
			const inBounds = inRange(cell.x, 0, 9) && inRange(cell.y, 0, 39);
			if (!inBounds) {
				console.warn(`simulateOverlayForRoute: cell out of bounds: x=${cell.x}, y=${cell.y} for piece ${cell.piece}`);
				return false;
			}
			const free = (rows[cell.y] & (1 << cell.x)) == 0;
			if (!free) {
				console.warn(`simulateOverlayForRoute: cell occupied at x=${cell.x}, y=${cell.y} for piece ${cell.piece}`);
				return false;
			}
			return true;
		});

		if (!legal) return;

		cells.forEach((cell) => {
			rows[cell.y] |= 1 << cell.x;
			overlay.push({
				x: cell.x,
				y: cell.y + visualClearLift,
				piece: cell.piece,
				step: stepIndex,
			});
		});

		const nextRows = [];
		for (let y = 0; y < 40; y++) {
			if (rows[y] !== 0x3ff) {
				nextRows.push(rows[y]);
			}
		}
		const clearedLines = 40 - nextRows.length;
		visualClearLift += clearedLines;

		while (nextRows.length < 40) {
			nextRows.push(0);
		}

		rows = nextRows;
	});

	return overlay;
}

function updateEvaluationText() {
	const scoreEl = getEvalElement('evalScores');
	const pvEl = getEvalElement('evalPv');
	if (!scoreEl || !pvEl) return;

	const data = evalState.latestData;
	if (!data || !data.routes?.length) {
		scoreEl.textContent = '';
		pvEl.textContent = '';
		return;
	}

	const selectedRoute = data.routes.find((r) => r.key == evalState.selectedRouteKey) || data.routes[0];
	const scoreLine = [
		`Best: ${formatEvalNumber(data.score)}`,
		`Selected: ${formatEvalNumber(selectedRoute.score)}`,
		`Hold used: ${selectedRoute.hold_used ? 'yes' : 'no'}`,
	];
	scoreEl.textContent = scoreLine.join('\n');

	const pvSummary = (selectedRoute.orderedMoves || selectedRoute.moves)
		.map((m) => {
			const p = enginePieceToChar[m.piece] || '?';
			return `${p}@x${m.x},y${m.y},r${m.rotation}`;
		})
		.join(' -> ');
	const holdPrefix = selectedRoute.hold_used ? '[HOLD] ' : '';
	pvEl.textContent = pvSummary ? `Route: ${holdPrefix}${pvSummary}` : '';
}

function rebuildEvaluationOverlay() {
	// While the player follows a 4-piece PC setup, keep showing the pieces that
	// are still to come as shadows instead of dropping the overlay.
	if (evalState.pcSetupPlan) {
		if (pcSetupPlanMatchesBoard(evalState.pcSetupPlan)) {
			const planOverlay = computePcSetupPlanOverlay(evalState.pcSetupPlan);
			if (planOverlay.length) {
				evalState.overlayCells = planOverlay;
				updateEvaluationText();
				return;
			}
			if (evalState.pcSetupPlan.pcMovesLoaded) {
				evalState.pcSetupPlan = null;
			} else {
				// The setup is complete but the engine has not appended the
				// PC line yet. Keep the plan and wait for the analysis.
				evalState.overlayCells = [];
				updateEvaluationText();
				return;
			}
		} else {
			evalState.pcSetupPlan = null;
		}
	}

	const data = evalState.latestData;
	if (!data || !data.routes?.length) {
		evalState.overlayCells = [];
		updateEvaluationText();
		return;
	}

	const activeRouteKey = evalState.hoverRouteKey || evalState.selectedRouteKey;
	const selectedRoute = data.routes.find((r) => r.key == activeRouteKey) || data.routes[0];
	// PC setup routes carry a queue-legal `orderedMoves`; use it so the first
	// piece shown is the one the queue actually allows, even before selecting.
	const routeMoves = selectedRoute.orderedMoves || selectedRoute.moves;
	evalState.overlayCells = simulateOverlayForRoute(routeMoves, boardRowsForEngine());
	updateEvaluationText();
}

function finishAnalysis() {
	evalState.inFlight = false;
	if (evalState.refreshQueued) {
		evalState.refreshQueued = false;
		analyzeWithEngine(true);
	}
}

async function analyzeWithEngine(forceRefresh = false) {
	if (isFourWMode()) {
		await analyzeFourW(forceRefresh);
		return;
	}
	if (evalState.inFlight) {
		// A state change arrived while a search is running; re-run once it
		// finishes so the route list always reflects the current board.
		evalState.refreshQueued = true;
		return;
	}

	// A setup can be applied while the empty-board lookup is still running.
	// Ignore that older result instead of overwriting the applied route.
	const generation = evalState.analysisGeneration;

	// PC mode gets much faster once the precomputed legal-board database is
	// loaded, so kick the (lazy, one-time) fetch off on first use.
	if (isPcModeEnabled()) ensureLegalBoardsLoaded();

	// A live 4-piece setup plan owns the overlay until the player deviates from
	// it or completes it, so don't overwrite the shadows with a fresh search.
	if (evalState.pcSetupPlan) {
		if (pcSetupPlanMatchesBoard(evalState.pcSetupPlan)) {
			const planOverlay = computePcSetupPlanOverlay(evalState.pcSetupPlan);
			if (planOverlay.length) {
				evalState.overlayCells = planOverlay;
				updateEvaluationText();
				return;
			}
			// The setup is complete but the engine has not appended the PC
			// line yet. Keep the plan so this analysis can extend it.
			if (evalState.pcSetupPlan.pcMovesLoaded) {
				evalState.pcSetupPlan = null;
			}
		} else {
			evalState.pcSetupPlan = null;
		}
	}

	const useWasm = !!getEvalElement('evalUseWasm')?.checked;
	const apiBaseInput = getEvalElement('evalApiBase');
	const apiBase = normalizeEvalApiBase(apiBaseInput?.value || getDefaultEvalApiBase());
	if (!apiBase && !useWasm) {
		setEvalStatus('Engine API address is empty.', true);
		return;
	}
	if (apiBase) LS.evalApiBase = apiBase;

	const stateHash = getEvaluationStateHash();
	if (!forceRefresh && stateHash == evalState.lastAppliedHash) {
		return;
	}

	const rows = boardRowsForEngine();
	const pieceId = charToEnginePiece[piece];
	if (pieceId === undefined) {
		setEvalStatus('No active piece to analyze.', true);
		return;
	}

	// On an empty board a generic PC search has nothing to bite on, so fall
	// back to the known high-probability PC setup list. The current bag (from
	// the queue separators) selects which opening table to consult.
	if (isPcModeEnabled() && currentBoardHeight() == 0) {
		evalState.inFlight = true;
		evalState.lastRequestAt = Date.now();
		setEvalStatus('Looking up PC setups for an empty board...');
		// Warm the gomen solver while the setup tables load; the PC checks
		// below run on it.
		gomenSolver.ensure().catch(() => {});
		try {
			await loadPcSetupData();
			if (generation !== evalState.analysisGeneration) return;
			const bagPieces = currentBagPieces();
			const pcCount = pcSetupCountForBag(bagPieces);
			let result = buildPcSetupRoutes(pcCount);
			let usedCount = pcCount;

			if (!result.routes.length) {
				// Nothing for the derived count; scan every opening table.
				const all = [];
				for (let c = 1; c <= 8; c++) {
					const r = buildPcSetupRoutes(c);
					for (const route of r.routes) {
						route.label = `${route.label} (bag ${c})`;
						all.push(route);
					}
				}
				all.sort((a, b) => b.score - a.score);
				result = { routes: dedupePcSetupRoutes(all).slice(0, 12), bagPieces, pcCount: null };
				usedCount = null;
			}

			if (generation !== evalState.analysisGeneration) return;
			const routes = result.routes;
			evalState.latestData = {
				raw: { pc_setups: true },
				routes,
				score: routes.length ? routes[0].score : null,
			};
			evalState.lastAppliedHash = stateHash;
			renderRoutesList();
			rebuildEvaluationOverlay();

			if (!routes.length) {
				setEvalStatus(
					`No PC setup found for the current bag (${bagPieces.length} piece(s) left: ${bagPieces.join('') || '-'}).`,
					true
				);
			} else {
				const where = usedCount ? `PC #${usedCount}` : 'all PC tables';
				for (const route of routes) {
					if (route.setup) route.pcCheck = 'checking';
				}
				renderRoutesList();
				setEvalStatus(
					`PC setup list: ${routes.length} option(s) for ${where}, ${bagPieces.length} piece(s) left in bag. Checking which setups reach a PC...`
				);
				const { anyVerified, anyChecked } = await verifyPcSetupRoutes(routes);
				if (generation !== evalState.analysisGeneration) return;
				if (anyChecked && !anyVerified) {
					// No setup clears immediately. Keep the same fields but mark
					// them as 4-line PC continuations instead of dead ends.
					for (const route of routes) {
						if (route.setup && route.pcCheck !== 'verified') route.continuation = true;
					}
					setEvalStatus(
						`No setup reaches an immediate PC; showing 4-line PC continuation setups for ${where}. Double-click a setup to apply it.`
					);
				} else {
					setEvalStatus(
						`PC setup list: ${routes.length} option(s) for ${where}, ${bagPieces.length} piece(s) left in bag. Double-click a setup to apply it.`
					);
				}
				renderRoutesList();
				rebuildEvaluationOverlay();
			}
		} catch (error) {
			if (generation !== evalState.analysisGeneration) return;
			evalState.overlayCells = [];
			evalState.latestData = null;
			renderRoutesList();
			rebuildEvaluationOverlay();
			setEvalStatus(`PC setup lookup failed: ${error.message}`, true);
		} finally {
			finishAnalysis();
		}
		return;
	}

	evalState.inFlight = true;
	evalState.lastRequestAt = Date.now();
	setEvalStatus('Analyzing position...');

	try {
		const sentB2b = currentB2BForEngine();
		const sentCombo = currentComboForEngine();
		const sentPending = Math.floor(readNumberInput('evalPendingGarbage', 0, 0));
		const overrides = getSearchOverridesFromUi();
		const engineType = getEvalElement('evalEngineType')?.value || 'fusion';
		const useWasm = !!getEvalElement('evalUseWasm')?.checked;

		if (!useWasm && engineType === 'cold-clear') {
			throw new Error('Cold Clear 2 only supports WASM mode');
		}

		let data;
		if (useWasm) {
			const holdId = holdP ? charToEnginePiece[holdP] : null;
			const queueIds = queueForEngineSearch();
			data = await wasmHelper.findBestMove(engineType, {
				rows,
				pieceId,
				queue: queueIds,
				holdId,
				overrides: {
					...overrides,
					b2b: sentB2b,
					combo: sentCombo,
					pending_garbage: sentPending,
				}
			});
			if (!data) {
				if (isPcModeEnabled()) {
					try {
						const count = await gomenPcCount();
						if (generation !== evalState.analysisGeneration) return;
						if (count > 0) {
							// Keep the setup route visible; the engine just
							// needs a larger budget to produce the move line.
							setEvalStatus(
								`PC available (${count} line(s)) but the engine could not produce a move line within the budget. Increase the time budget or use the PC preset.`
							);
							return;
						}
					} catch (error) {
						// fall through to the generic error
					}
				}
				throw new Error('WASM engine returned no result');
			}
		} else {
			const payload = {
				board_rows: rows,
				current_piece: pieceId,
				queue: queueForEngineSearch(),
				hold: holdP ? charToEnginePiece[holdP] : null,
				b2b: sentB2b,
				combo: sentCombo,
				pending_garbage: sentPending,
				include_candidates: true,
				candidate_limit: 8,
				candidate_temperature: 1.0,
				search: overrides,
			};

			const res = await fetch(`${apiBase}/v1/find_best_move`, {
				method: 'POST',
				headers: {
					'content-type': 'application/json',
				},
				body: JSON.stringify(payload),
			});

			if (!res.ok) {
				let msg = `HTTP ${res.status}`;
				try {
					const body = await res.json();
					if (body?.error) msg = body.error;
				} catch (error) {
					// noop
				}
				throw new Error(msg);
			}

			data = await res.json();
		}

		if (generation !== evalState.analysisGeneration) return;

		const rawRoutes = buildEvaluationRoutes(data);
		const holdId = holdP ? charToEnginePiece[holdP] : null;
		const queueIds = queueForEngineSearch();
		const nextQueuePieceId = queueIds.length ? queueIds[0] : null;
		const contextRoutes = rawRoutes.filter((route) => {
			const check = validateRoutePieceContext(route, pieceId, holdId, nextQueuePieceId);
			return check.ok;
		});
		const filtered = await filterRoutesByReachability(apiBase, rows, contextRoutes, evalState.reachabilityMode);
		if (generation !== evalState.analysisGeneration) return;
		const finalRoutes = filtered.routes;

		// The engine just found the PC line for the setup board. Append it to
		// the armed plan so the overlay keeps following the route as the
		// player places the remaining pieces instead of re-searching.
		if (evalState.pcSetupPlan && !evalState.pcSetupPlan.pcMovesLoaded) {
			const pcRoute = finalRoutes.find((route) => route.moves?.length);
			if (pcRoute && pcSetupPlanMatchesBoard(evalState.pcSetupPlan)) {
				const pcMoves = (pcRoute.orderedMoves || pcRoute.moves).slice();
				evalState.pcSetupPlan.moves = [...evalState.pcSetupPlan.setupMoves, ...pcMoves];
				evalState.pcSetupPlan.orderedMoves = [...evalState.pcSetupPlan.setupMoves, ...pcMoves];
				evalState.pcSetupPlan.pcMovesLoaded = true;
			}
		}

		evalState.latestData = {
			raw: data,
			routes: finalRoutes,
			score: data.score,
		};

		renderRoutesList();
		rebuildEvaluationOverlay();
		
		evalState.lastAppliedHash = stateHash;
		if (!finalRoutes.length) {
			setEvalStatus(
				`No reachable route (sent: b2b=${sentB2b}, combo=${sentCombo}, pending=${sentPending}).`,
				true
			);
		} else if (evalState.reachabilityMode == 'off') {
			setEvalStatus(
				`Evaluation updated (${finalRoutes.length} routes, reachability off, sent b2b=${sentB2b}, combo=${sentCombo}).`
			);
		} else if (filtered.relaxed) {
			setEvalStatus(
				`Evaluation updated (${finalRoutes.length} routes, relaxed, sent b2b=${sentB2b}, combo=${sentCombo}).`
			);
		} else if (filtered.failedChecks > 0) {
			setEvalStatus(
				`Evaluation updated (${finalRoutes.length} reachable, ${filtered.failedChecks} unchecked, sent b2b=${sentB2b}, combo=${sentCombo}).`
			);
		} else {
			setEvalStatus(
				`Evaluation updated (${finalRoutes.length} reachable, sent b2b=${sentB2b}, combo=${sentCombo}, pending=${sentPending}).`
			);
		}
	} catch (error) {
		if (generation !== evalState.analysisGeneration) return;
		evalState.overlayCells = [];
		evalState.latestData = null;
		renderRoutesList();
		rebuildEvaluationOverlay();
		
		if (error.message.includes('no PC solution found') || error.message.includes('no result')) {
			const height = currentBoardHeight();
			if (height > 6) {
				setEvalStatus(`No PC solution: board is ${height} rows high, PC search only covers up to 6.`, true);
			} else {
				setEvalStatus(`No PC found for this board/queue (height ${height}). Try the PC preset or a longer time budget.`, true);
			}
		} else {
			setEvalStatus(`Evaluation failed: ${error.message}`, true);
		}
	} finally {
		finishAnalysis();
	}
}

async function probeRouteMoveReachability(apiBase, rows, moveObj) {
	if (!moveObj) {
		return {
			ok: false,
			error: 'missing move object',
			variants: [],
		};
	}

	const variants = reachabilityMoveVariants(moveObj);
	const checks = [];

	for (const variant of variants) {
		let strictCount = -1;
		let forcedCount = -1;
		let strictInputs = [];
		let forcedInputs = [];

		try {
			strictCount = await getInputCountForMove(apiBase, rows, variant, false);
			if (strictCount > 0) {
				strictInputs = await getInputSequenceForMove(apiBase, rows, variant, false);
			}
		} catch (error) {
			strictCount = -1;
		}

		try {
			forcedCount = await getInputCountForMove(apiBase, rows, variant, true);
			if (forcedCount > 0) {
				forcedInputs = await getInputSequenceForMove(apiBase, rows, variant, true);
			}
		} catch (error) {
			forcedCount = -1;
		}

		checks.push({
			move: variant,
			cells: getMoveCells(variant),
			strict_count: strictCount,
			strict_inputs: strictInputs,
			strict_input_names: strictInputs.map((code) => engineInputName(code)),
			strict_input_heuristics: analyzeInputSequenceHeuristics(strictInputs),
			strict_local_simulation: strictInputs.length
				? simulateLocalInputSequence(rows, variant, strictInputs)
				: null,
			forced_count: forcedCount,
			forced_inputs: forcedInputs,
			forced_input_names: forcedInputs.map((code) => engineInputName(code)),
			forced_input_heuristics: analyzeInputSequenceHeuristics(forcedInputs),
			forced_local_simulation: forcedInputs.length
				? simulateLocalInputSequence(rows, variant, forcedInputs)
				: null,
		});
	}

	return {
		ok: true,
		variants: checks,
	};
}

function validateRoutePieceContext(route, currentPieceId, holdPieceId, nextQueuePieceId) {
	const firstMove = route?.moves?.[0] || null;
	if (!firstMove) {
		return {
			ok: false,
			reason: 'missing first move',
		};
	}

	if (route.hold_used) {
		if (holdPieceId !== null && holdPieceId !== undefined) {
			if (firstMove.piece !== holdPieceId) {
				return {
					ok: false,
					reason: `route marked hold_used, but move piece ${firstMove.piece} != hold piece ${holdPieceId}`,
				};
			}
			return {
				ok: true,
				reason: 'hold route piece matches hold piece',
			};
		}

		// Empty hold: first hold consumes current and plays queue[0].
		if (nextQueuePieceId === null || nextQueuePieceId === undefined) {
			return {
				ok: false,
				reason: 'route requires hold from empty hold, but queue is empty',
			};
		}
		if (firstMove.piece !== nextQueuePieceId) {
			return {
				ok: false,
				reason: `route marked hold_used from empty hold, but move piece ${firstMove.piece} != queue[0] ${nextQueuePieceId}`,
			};
		}
		return {
			ok: true,
			reason: 'hold route piece matches queue[0] for empty-hold swap',
		};
	}

	// Candidates may occasionally miss hold_used metadata; infer when possible.
	if (firstMove.piece !== currentPieceId) {
		if (holdPieceId !== null && holdPieceId !== undefined && firstMove.piece == holdPieceId) {
			return {
				ok: true,
				reason: 'inferred hold route: move piece matches hold piece',
			};
		}
		if ((holdPieceId === null || holdPieceId === undefined) && nextQueuePieceId !== null && nextQueuePieceId !== undefined && firstMove.piece == nextQueuePieceId) {
			return {
				ok: true,
				reason: 'inferred empty-hold swap route: move piece matches queue[0]',
			};
		}

		return {
			ok: false,
			reason: `route uses current piece path, but move piece ${firstMove.piece} != current piece ${currentPieceId}`,
		};
	}

	return {
		ok: true,
		reason: 'non-hold route piece matches current piece',
	};
}

window.evalDebugDump = async function evalDebugDump(options = {}) {
	const runFreshAnalyze = options.runFreshAnalyze !== false;
	if (runFreshAnalyze) {
		try {
			await analyzeWithEngine(true);
		} catch (error) {
			// Continue and include failure details in dump.
		}
	}

	const apiBaseInput = getEvalElement('evalApiBase');
	const apiBase = normalizeEvalApiBase(apiBaseInput?.value || getDefaultEvalApiBase());
	const rows = boardRowsForEngine();
	const pieceId = charToEnginePiece[piece];
	const queueIds = queueForEngine();
	const holdId = holdP ? charToEnginePiece[holdP] : null;
	const sentB2b = currentB2BForEngine();
	const sentCombo = currentComboForEngine();
	const sentPending = Math.floor(readNumberInput('evalPendingGarbage', 0, 0));

	const payload = {
		board_rows: rows,
		current_piece: pieceId,
		queue: queueIds,
		hold: holdId,
		b2b: sentB2b,
		combo: sentCombo,
		pending_garbage: sentPending,
		include_candidates: true,
		candidate_limit: 8,
		candidate_temperature: 1.0,
		search: getSearchOverridesFromUi(),
	};

	let findBestMoveStatus = null;
	let findBestMoveBody = null;
	let findBestMoveError = null;

	try {
		const res = await fetch(`${apiBase}/v1/find_best_move`, {
			method: 'POST',
			headers: {
				'content-type': 'application/json',
			},
			body: JSON.stringify(payload),
		});
		findBestMoveStatus = res.status;
		findBestMoveBody = await res.json();
	} catch (error) {
		findBestMoveError = String(error?.message || error);
	}

	const rawRoutes = findBestMoveBody ? buildEvaluationRoutes(findBestMoveBody) : [];
	const routeProbes = [];
	for (const route of rawRoutes) {
		const firstMove = route.moves?.[0] || null;
		const probe = await probeRouteMoveReachability(apiBase, rows, firstMove);
		const movegenContains = await isMoveInEngineMovegen(apiBase, rows, pieceId, firstMove);
		const nextQueuePieceId = queueIds.length ? queueIds[0] : null;
		const contextCheck = validateRoutePieceContext(route, pieceId, holdId, nextQueuePieceId);
		routeProbes.push({
			key: route.key,
			label: route.label,
			score: route.score,
			first_move: firstMove,
			engine_movegen_contains_first_move: movegenContains,
			piece_context_check: contextCheck,
			reachability_probe: probe,
		});
	}

	const selectedRoute = evalState.latestData?.routes?.find((r) => r.key == evalState.selectedRouteKey) || null;
	const selectedMove = selectedRoute?.moves?.[0] || null;
	const selectedMoveProbe = await probeRouteMoveReachability(apiBase, rows, selectedMove);
	const selectedMoveInMovegen = await isMoveInEngineMovegen(apiBase, rows, pieceId, selectedMove);
	const customMoveProbe = options.probeMove
		? await probeRouteMoveReachability(apiBase, rows, options.probeMove)
		: null;
	const customMoveInMovegen = options.probeMove
		? await isMoveInEngineMovegen(apiBase, rows, pieceId, options.probeMove)
		: null;

	const dump = {
		timestamp: new Date().toISOString(),
		url: window.location?.href || '',
		api_base: apiBase,
		reachability_mode: evalState.reachabilityMode,
		selected_route_key: evalState.selectedRouteKey,
		hover_route_key: evalState.hoverRouteKey,
		state_hash: getEvaluationStateHash(),
		state: {
			piece_char: piece,
			piece_id: pieceId,
			hold_char: holdP || null,
			hold_id: holdId,
			queue_chars: queue.filter((p) => p != '|'),
			queue_ids: queueIds,
			b2b: sentB2b,
			combo: sentCombo,
			pending_garbage: sentPending,
			board_rows: rows,
		},
		request_payload: payload,
		find_best_move: {
			status: findBestMoveStatus,
			error: findBestMoveError,
			body: findBestMoveBody,
		},
		raw_routes: rawRoutes,
		route_probes: routeProbes,
		latest_data: evalState.latestData,
		selected_route_probe: {
			route: selectedRoute,
			engine_movegen_contains_first_move: selectedMoveInMovegen,
			probe: selectedMoveProbe,
		},
		custom_move_probe: {
			move: options.probeMove || null,
			engine_movegen_contains_move: customMoveInMovegen,
			probe: customMoveProbe,
		},
	};

	console.groupCollapsed('[evalDebugDump] Engine snapshot');
	console.log(dump);
	console.log('[evalDebugDump] Copy JSON:', JSON.stringify(dump));
	console.groupEnd();

	return dump;
};

function setEvaluationMode(enabled) {
	evalState.enabled = enabled;
	// The generic engine hides the board options to save space. In 4W modes
	// the combo panel replaces only the engine section, so keep the queue,
	// hold, color, gravity and garbage controls visible.
	evalState.optionsHidden = isFourWMode() ? false : enabled;
	if (isFourWMode()) {
		fourWState.settings.enabled = enabled;
		persistFourWSettings();
	}
	if (!enabled) {
		evalState.overlayCells = [];
		evalState.hoverRouteKey = '';
		clearPcSetupPlan();
		if (isFourWMode()) {
			clearFourWOverlay();
		} else {
			setEvalStatus(`Evaluation is disabled. (PC analyzer build ${ZZ_PC_BUILD})`);
		}
	}
	applyCompactOptionsVisibility();
	if (enabled) {
		analyzeWithEngine(true);
	}
}

function setFourWEngineEnabled(enabled) {
	fourWState.settings.enabled = !!enabled;
	persistFourWSettings();
	const toggle = getEvalElement('evalModeToggle');
	if (toggle) toggle.checked = !!enabled;
	setEvaluationMode(!!enabled);
}

function initEvaluationUi() {
	if (evalUiReady) return;

	const modeToggle = getEvalElement('evalModeToggle');
	const analyzeBtn = getEvalElement('evalAnalyzeBtn');
	const routeList = getEvalElement('evalRoutesList');
	const toggleOptionsBtn = getEvalElement('evalToggleOptionsBtn');
	const reachabilityBtn = getEvalElement('evalReachabilityBtn');
	const apiBaseInput = getEvalElement('evalApiBase');
	const engineTypeSelect = getEvalElement('evalEngineType');
	const beamWidthInput = getEvalElement('evalBeamWidth');
	const depthInput = getEvalElement('evalDepth');
	const useWasmCheckbox = getEvalElement('evalUseWasm');
	const apiBaseContainer = getEvalElement('apiBaseContainer');

	const applyEngineVisibility = (type) => {
		document.querySelectorAll('.fusion-only').forEach((el) => {
			el.style.display = type === 'fusion' ? '' : 'none';
		});
		document.querySelectorAll('.falcon-only').forEach((el) => {
			el.style.display = type === 'falcon' ? '' : 'none';
		});
		document.querySelectorAll('.cold-clear-only').forEach((el) => {
			el.style.display = type === 'cold-clear' ? '' : 'none';
		});

		// Beam width / depth are hidden for Cold Clear.
		const beamRow = beamWidthInput?.closest('.eval-row');
		const depthRow = depthInput?.closest('.eval-row');
		if (beamRow) beamRow.style.display = type === 'cold-clear' ? 'none' : 'flex';
		if (depthRow) depthRow.style.display = type === 'cold-clear' ? 'none' : 'flex';
	};

	if (useWasmCheckbox && apiBaseContainer) {
		useWasmCheckbox.addEventListener('change', () => {
			apiBaseContainer.style.display = useWasmCheckbox.checked ? 'none' : 'grid';
			LS.evalUseWasm = useWasmCheckbox.checked ? '1' : '0';
		});
		if (LS.evalUseWasm === '0') {
			useWasmCheckbox.checked = false;
			apiBaseContainer.style.display = 'grid';
		}
	}

	if (engineTypeSelect) {
		engineTypeSelect.addEventListener('change', () => {
			const type = engineTypeSelect.value;
			applyEngineVisibility(type);

			if (type === 'falcon') {
				if (!apiBaseInput.value || apiBaseInput.value == evalServerConfig.fusionApiBase || apiBaseInput.value.includes('8787')) {
					apiBaseInput.value = evalServerConfig.falconApiBase;
				}
				if (beamWidthInput) beamWidthInput.value = '500';
				if (depthInput) depthInput.value = '8';
			} else if (type === 'fusion') {
				if (!apiBaseInput.value || apiBaseInput.value == evalServerConfig.falconApiBase || apiBaseInput.value.includes('8888')) {
					apiBaseInput.value = evalServerConfig.fusionApiBase;
				}
				if (beamWidthInput) beamWidthInput.value = '500';
				if (depthInput) depthInput.value = '12';
			}
		});
		applyEngineVisibility(engineTypeSelect.value);
	}

	const inputRateEl = getEvalElement('evalInputRate');
	const comboInput = getEvalElement('evalCurrentCombo');
	const b2bInput = getEvalElement('evalCurrentB2b');
	if (!modeToggle || !analyzeBtn || !routeList || !toggleOptionsBtn || !apiBaseInput || !reachabilityBtn || !inputRateEl) {
		return;
	}

	const fourWMode = isFourWMode();
	const evalPanel = getEvalElement('evalPanel');
	if (fourWMode) {
		evalPanel?.classList.add('eval-panel--fourw');
		const label = document.querySelector('label[for="evalModeToggle"]');
		if (label) label.textContent = '4W Combo Engine';
		loadFourWSettings();
		applyFourWSettingsToUi();
	} else {
		evalPanel?.classList.remove('eval-panel--fourw');
	}

	if (LS.evalApiBase) {
		apiBaseInput.value = LS.evalApiBase;
	} else {
		apiBaseInput.value = getDefaultEvalApiBase();
		loadEvalServerConfig();
	}

	if (LS.evalReachabilityMode && ['strict', 'relaxed', 'off'].includes(LS.evalReachabilityMode)) {
		evalState.reachabilityMode = LS.evalReachabilityMode == 'relaxed' ? 'strict' : LS.evalReachabilityMode;
	}

	if (LS.evalRouteFollowMode && ['pv', 'candidate1'].includes(LS.evalRouteFollowMode)) {
		evalState.routeFollowMode = LS.evalRouteFollowMode;
	}

	if (LS.evalPlaybackInputsPerSecond) {
		const v = parseFloat(LS.evalPlaybackInputsPerSecond);
		if (Number.isFinite(v) && v > 0) {
			evalState.playbackInputsPerSecond = v;
			inputRateEl.value = String(v);
		}
	}

	reachabilityBtn.textContent = getReachabilityButtonText();

	modeToggle.addEventListener('change', () => {
		setEvaluationMode(modeToggle.checked);
	});

	analyzeBtn.addEventListener('click', () => {
		analyzeWithEngine(true);
	});

	reachabilityBtn.addEventListener('click', () => {
		const modes = ['strict', 'off'];
		const idx = modes.indexOf(evalState.reachabilityMode);
		evalState.reachabilityMode = modes[(idx + 1) % modes.length];
		LS.evalReachabilityMode = evalState.reachabilityMode;
		reachabilityBtn.textContent = getReachabilityButtonText();
		if (evalState.enabled) {
			analyzeWithEngine(true);
		}
	});

	inputRateEl.addEventListener('change', () => {
		const rate = getPlaybackInputRate();
		inputRateEl.value = String(rate);
		LS.evalPlaybackInputsPerSecond = String(rate);
	});

	if (comboInput) {
		comboInput.addEventListener('change', () => {
			applyEvalChainInputsToGame();
		});
	}

	if (b2bInput) {
		b2bInput.addEventListener('change', () => {
			applyEvalChainInputsToGame();
		});
	}

	// Add listeners for all fusion parameters to trigger re-analysis
	[
		'evalBeamWidth',
		'evalDepth',
		'evalTimeBudgetMs',
		'evalFutilityDelta',
		'evalAttackWeight',
		'evalChainWeight',
		'evalContextWeight',
		'evalB2bWeight',
		'evalDownstackWeight',
		'evalPcMode',
		'evalSpinFullWeight',
		'evalSpinMiniWeight',
		'evalBoardWeight',
		'evalQMaxExtensions',
		'evalQBeamFraction',
		'evalUseTt',
		'evalExtendQueue',
		'evalPcGarbage',
		'evalPcB2b',
		'evalB2bChaining',
		'evalB2bBonus',
		'evalBaseAttack',
		'evalMiniSpinAttack',
		'evalSpinAttack',
		'evalComboTable',
		].forEach(id => {
		getEvalElement(id)?.addEventListener('change', () => {
			if (evalState.enabled) analyzeWithEngine(true);
		});
	});

	if (fourWMode) {
		['fourWShowNext', 'fourWShowRoute', 'fourWShowAll', 'fourWShowSurvival'].forEach((id) => {
			getEvalElement(id)?.addEventListener('change', () => {
				saveFourWSettingsFromUi();
				renderFourWCandidates(fourWState.latestData);
				rebuildFourWOverlay();
			});
		});
		getEvalElement('fourWLookahead')?.addEventListener('change', () => {
			saveFourWSettingsFromUi();
			if (evalState.enabled) analyzeFourW(true);
		});
		getEvalElement('fourWTieBreak')?.addEventListener('change', () => {
			saveFourWSettingsFromUi();
			if (evalState.enabled) analyzeFourW(true);
		});
	}

	toggleOptionsBtn.addEventListener('click', () => {
		evalState.optionsHidden = !evalState.optionsHidden;
		applyCompactOptionsVisibility();
	});

	applyCompactOptionsVisibility();
	syncEvalChainInputsFromGame();
	if (!fourWMode) {
		initPresets();
		loadPcSetupData();
	}
	if (fourWMode) {
		setFourWStatus('4W Combo Engine is off.');
		if (fourWState.settings.enabled) {
			modeToggle.checked = true;
			setEvaluationMode(true);
		}
	} else {
		setEvalStatus(`Evaluation is disabled. (PC analyzer build ${ZZ_PC_BUILD})`);
	}
	evalUiReady = true;
}

function drawEvaluationOverlay(phase = 'all') {
	if (!evalState.enabled || !evalState.overlayCells.length) return;

	const pcMode = isPcModeEnabled();
	const drawShadows = phase === 'all' || phase === 'shadows';
	const drawNext = phase === 'all' || phase === 'next';

	const drawOverlayCell = (cell, isNext) => {
		const boardRowIndex = boardSize[1] - 1 - cell.y;
		const drawY = boardRowIndex - hiddenRows + 3;
		if (!inRange(drawY, 0, boardSize[1])) return;

		const pieceHex = color[cell.piece] || '#ffffff';

		if (isNext) {
			// The placement to make right now: bright and clearly outlined.
			ctx.fillStyle = hexToRgba(pieceHex, 0.7);
			ctx.fillRect(cell.x * cellSize + 1, drawY * cellSize + 1, cellSize - 2, cellSize - 2);

			ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
			ctx.lineWidth = 2;
			ctx.strokeRect(cell.x * cellSize + 1.5, drawY * cellSize + 1.5, cellSize - 3, cellSize - 3);
		} else {
			// Follow-up pieces of the route: faint shadows that recede with
			// each step so the ordering stays readable.
			const fade = Math.pow(0.62, Math.max(0, cell.step - 1));
			ctx.fillStyle = hexToRgba(pieceHex, Math.max(0.04, 0.18 * fade));
			ctx.fillRect(cell.x * cellSize + 1, drawY * cellSize + 1, cellSize - 2, cellSize - 2);

			ctx.strokeStyle = hexToRgba(pieceHex, Math.max(0.1, 0.45 * fade));
			ctx.lineWidth = 1;
			ctx.strokeRect(cell.x * cellSize + 2, drawY * cellSize + 2, cellSize - 4, cellSize - 4);
		}
	};

	// In PC mode every piece of the route is shown; the follow-ups are drawn
	// as shadows behind the stack and the next placement on top of it. Outside
	// PC mode only the immediate move is shown.
	if (pcMode && drawShadows) {
		for (const cell of evalState.overlayCells) {
			if (cell.step !== 0) drawOverlayCell(cell, false);
		}
	}
	if (drawNext) {
		for (const cell of evalState.overlayCells) {
			if (cell.step === 0) drawOverlayCell(cell, true);
		}
	}
}

function callback(gravity=700, special_restart=false, cheese=false) {
	// pieces = SRSX.pieces;
	// kicks = SRSX.kicks;
	kicks = kicksets['SRS+'];
    lastCol = Math.floor(Math.random() * 10);
	initEvaluationUi();

	keysDown = 0;
	lastKeys = 0;
	var HANDLING_STEP = 1000 / 60;

	// Hold-lock applies to every practice mode, not only replay practice.
	// Unchecked means free hold: the held piece can be swapped repeatedly.
	const holdLockCheckbox = document.getElementById('replayLockHold');
	if (holdLockCheckbox) {
		const syncHoldLock = () => {
			let savedHoldLock = null;
			try {
				savedHoldLock = localStorage.getItem('zztetris_hold_lock_v1');
			} catch (error) {
				// Storage can be unavailable in private mode.
			}
			// No saved value means the default: free hold.
			holdLockCheckbox.checked = savedHoldLock === '1';
			replayFreeHold = !holdLockCheckbox.checked;
			if (replayFreeHold) replayHoldLocked = false;
		};
		syncHoldLock();
		holdLockCheckbox.addEventListener('change', () => {
			replayFreeHold = !holdLockCheckbox.checked;
			if (replayFreeHold) replayHoldLocked = false;
			try {
				localStorage.setItem(
					'zztetris_hold_lock_v1',
					holdLockCheckbox.checked ? '1' : '0'
				);
			} catch (error) {
				// Storage can be unavailable in private mode.
			}
		});
		// Settings imports write the key from the settings popup.
		window.addEventListener('storage', (event) => {
			if (event.key === 'zztetris_hold_lock_v1' || event.key === null) {
				syncHoldLock();
			}
		});
	}

	document.getElementById('tc-un').addEventListener('touchstart', function (e) {
		input = 'UNDO';
		keysDown |= flags[input];
		undo();
	});

	document.getElementById('tc-re').addEventListener('touchstart', function (e) {
		input = 'RE';
		keysDown |= flags[input];
		restart();
	});

	document.getElementById('tc-hd').addEventListener('touchstart', function (e) {
		input = 'HD';
		keysDown |= flags[input];
		window.ZZStats?.onKeyDown(input);
		hardDrop();
	});

	document.getElementById('tc-h').addEventListener('touchstart', function (e) {
		input = 'HL';
		keysDown |= flags[input];
		window.ZZStats?.onKeyDown(input);
		hold();
	});

	document.getElementById('tc-dr').addEventListener('touchstart', function (e) {
		input = 'R180';
		keysDown |= flags[input];
		window.ZZStats?.onKeyDown(input);
		rotate('R180');
	});

	document.getElementById('tc-cc').addEventListener('touchstart', function (e) {
		input = 'CCW';
		keysDown |= flags[input];
		window.ZZStats?.onKeyDown(input);
		rotate('CCW');
	});

	document.getElementById('tc-c').addEventListener('touchstart', function (e) {
		input = 'CW';
		keysDown |= flags[input];
		window.ZZStats?.onKeyDown(input);
		rotate('CW');
	});

	document.getElementById('tc-d').addEventListener('touchstart', function (e) {
		input = 'SD';
		keysDown |= flags[input];
		window.ZZStats?.onKeyDown(input);
		softDrop();
	});

	document.getElementById('tc-d').addEventListener('touchend', function (e) {
		input = 'SD';
		if (keysDown & flags[input]) keysDown ^= flags[input];
		window.ZZStats?.onKeyUp(input);
	});

	document.getElementById('tc-r').addEventListener('touchstart', function (e) {
		input = 'R';
		keysDown |= flags[input];
		window.ZZStats?.onKeyDown(input);
		checkShift();
	});

	document.getElementById('tc-r').addEventListener('touchend', function (e) {
		input = 'R';
		if (keysDown & flags[input]) keysDown ^= flags[input];
		window.ZZStats?.onKeyUp(input);
		if (!(keysDown & flags.L) && !(keysDown & flags.R)) {
			dasID++;
		}
		checkShift();
	});

	document.getElementById('tc-l').addEventListener('touchstart', function (e) {
		input = 'L';
		keysDown |= flags[input];
		window.ZZStats?.onKeyDown(input);
		checkShift();
	});

	document.getElementById('tc-l').addEventListener('touchend', function (e) {
		input = 'L';
		if (keysDown & flags[input]) keysDown ^= flags[input];
		window.ZZStats?.onKeyUp(input);
		if (!(keysDown & flags.L) && !(keysDown & flags.R)) {
			dasID++;
		}
		checkShift();
	});


	//* keyboard input
	// Active shortcuts, keyed by canonical binding. Tracking the binding rather
	// than only the action bit lets a chord release cleanly when a modifier is
	// released before the base key.
	const activeBindings = new Map();

	function actionHasActiveBinding(action) {
		for (const entry of activeBindings.values()) {
			if (entry.action === action) return true;
		}
		return false;
	}

	function pressKeyboardBinding(binding, input, code) {
		if (activeBindings.has(binding)) return false;
		activeBindings.set(binding, { action: input, code });
		keysDown |= flags[input];
		window.ZZStats?.onKeyDown(input);
		checkShift();
		return true;
	}

	function releaseKeyboardBinding(binding) {
		const entry = activeBindings.get(binding);
		if (!entry) return;
		activeBindings.delete(binding);
		if (actionHasActiveBinding(entry.action)) return;
		if (keysDown & flags[entry.action]) keysDown ^= flags[entry.action];
		window.ZZStats?.onKeyUp(entry.action);
		if (!(keysDown & flags.L) && !(keysDown & flags.R)) dasID++;
		checkShift();
	}

	function releaseBindingsForEvent(event) {
		if (!window.ZZKeybinds) {
			const input = ctrl[event.code];
			if (input) {
				if (keysDown & flags[input]) keysDown ^= flags[input];
				window.ZZStats?.onKeyUp(input);
				if (!(keysDown & flags.L) && !(keysDown & flags.R)) dasID++;
				checkShift();
			}
			return;
		}
		const modifierReleased = ZZKeybinds.isModifierCode(event.code);
		for (const [binding, entry] of Array.from(activeBindings.entries())) {
			if (
				entry.code === event.code ||
				(modifierReleased && !ZZKeybinds.modifiersSatisfied(binding, event))
			) {
				releaseKeyboardBinding(binding);
			}
		}
		checkShift();
	}

	window.ZZClearActiveBindings = () => {
		activeBindings.clear();
		keysDown = 0;
		lastKeys = 0;
		dasID++;
		stopShift();
	};

	document.addEventListener('keydown', e => {
		if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
			return;
		}
		if (zzPaused) return;
		const binding = window.ZZKeybinds ? ZZKeybinds.fromEvent(e) : e.code;
		const input = binding ? ctrl[binding] : undefined;
		if (!input) return;
		e.preventDefault();
		if (document.activeElement && document.activeElement.blur) {
			document.activeElement.blur();
		}
		if (e.repeat) return;
		if (!pressKeyboardBinding(binding, input, e.code)) return;
		switch (input) {  // handles non-movement keys
			case 'SD':
				softDrop();
				break;
			case 'HD':
				hardDrop();
				break;
			case 'HL':
				hold();
				break;
			case 'CW':
				rotate('CW');
				break;
			case 'CCW':
				rotate('CCW');
				break;
			case 'R180':
				rotate('R180');
				break;
			case 'RE':
				restart();
				break;
			case 'UNDO':
				undo();
				break;
			case 'REDO':
				redo();
				break;
			case 'RESET_SESSION':
				window.ZZStats?.resetSession();
				break;
			case 'RESET_QUEUE':
				window.ZZStats?.resetQueue();
				break;
			case 'RESET_QUEUE_HOLD':
				window.ZZStats?.resetQueueHold();
				break;
		}
	});

	document.addEventListener('keyup', function (e) {
		if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA') {
			return;
		}
		if (zzPaused) return;
		releaseBindingsForEvent(e);
	});

	// Tabbing away or losing focus can swallow a keyup. Release everything so
	// movement and soft drop do not stay stuck.
	window.addEventListener('blur', () => {
		activeBindings.clear();
		keysDown = 0;
		lastKeys = 0;
		dasID++;
		stopShift();
		clearActive();
		setShape();
	});

	// Shared input API for the mobile shell. It mirrors the keyboard path so
	// gestures and on-screen buttons get the same DAS/ARR/SDR behaviour.
	function setPaused(value) {
		zzPaused = !!value;
		window.ZZAutoLock?.onPause(zzPaused);
		if (zzPaused) {
			activeBindings.clear();
			keysDown = 0;
			lastKeys = 0;
			dasID++;
			stopShift();
			clearActive();
			setShape();
		}
	}

	function pressAction(action) {
		if (zzPaused || !flags[action]) return;
		keysDown |= flags[action];
		window.ZZStats?.onKeyDown(action);
		switch (action) {
			case 'SD':
				softDrop();
				break;
			case 'HD':
				hardDrop();
				break;
			case 'HL':
				hold();
				break;
			case 'CW':
				rotate('CW');
				break;
			case 'CCW':
				rotate('CCW');
				break;
			case 'R180':
				rotate('R180');
				break;
			case 'RE':
				restart();
				break;
			case 'UNDO':
				undo();
				break;
			case 'REDO':
				redo();
				break;
			case 'RESET_SESSION':
				window.ZZStats?.resetSession();
				break;
			case 'RESET_QUEUE':
				window.ZZStats?.resetQueue();
				break;
			case 'RESET_QUEUE_HOLD':
				window.ZZStats?.resetQueueHold();
				break;
		}
		checkShift();
	}

	function releaseAction(action) {
		if (!flags[action]) return;
		if (keysDown & flags[action]) keysDown ^= flags[action];
		window.ZZStats?.onKeyUp(action);
		if (!(keysDown & flags.L) && !(keysDown & flags.R)) dasID++;
		checkShift();
	}

	function tapAction(action) {
		if (zzPaused || !flags[action]) return;
		window.ZZStats?.onKeyDown(action);
		switch (action) {
			case 'L':
				move('L');
				break;
			case 'R':
				move('R');
				break;
			case 'SD':
				move('SD');
				break;
			case 'HD':
				hardDrop();
				break;
			case 'HL':
				hold();
				break;
			case 'CW':
				rotate('CW');
				break;
			case 'CCW':
				rotate('CCW');
				break;
			case 'R180':
				rotate('R180');
				break;
			case 'RE':
				restart();
				break;
			case 'UNDO':
				undo();
				break;
			case 'REDO':
				redo();
				break;
			case 'RESET_SESSION':
				window.ZZStats?.resetSession();
				break;
			case 'RESET_QUEUE':
				window.ZZStats?.resetQueue();
				break;
			case 'RESET_QUEUE_HOLD':
				window.ZZStats?.resetQueueHold();
				break;
		}
		window.ZZStats?.onKeyUp(action);
	}

	window.ZZInput = {
		press: pressAction,
		release: releaseAction,
		tap: tapAction,
		setPaused,
		isPaused: () => zzPaused,
		actions: flags,
	};

	const replayLoaded = window.ZZReplayPractice?.loadFromSession();
	if (!replayLoaded) {
		newPiece();
		hist = [
			{
				board: JSON.stringify(board),
				queue: JSON.stringify(queue),
				hold: holdP,
				piece: piece,
				stats: window.ZZStats?.snapshot(),
				combo: -1,
				b2b: 0,
				oldcombo: -1,
				oldb2b: 0,
				attackDisplay: { damage: 0, spike: 0 },
			},
		];
		histPos = 0;
		combo = -1;
		oldcombo = -1;
		oldb2b = 0;
		b2b = 0;
	}
	syncEvalChainInputsFromGame();

    if (special_restart) {
        restart();
    }

	if (!replayLoaded) {
		fullQuery = window.location.search;
		if (fullQuery.length > 0 && fullQuery[0] == '?') {
			queries = fullQuery.slice(1).split('&');
			for (let query of queries) {
				if (query.length > 0) {
					if (query.slice(0, 6) == 'fumen=') {
						// waow lazy handling
						fumen = query.slice(6);
						try {
							result = fullDecode(fumen, hist[0]);
							hist = JSON.parse(JSON.stringify(result));
							histPos = 0;
							board = JSON.parse(hist[0]['board']);
							queue = JSON.parse(hist[0]['queue']);
							holdP = hist[0]['hold'];
							piece = hist[0]['piece'];
							xPOS = spawn[0];
							yPOS = spawn[1];
							rot = 0;
							clearActive();
							updateGhost();
							setShape();
							updateQueue();
						} catch (error) {
							console.log(error);
						}
					}
					if (query.slice(0, 4) == 'pos=') {
						pos = parseInt(query.slice(4));
						if (!isNaN(pos) && hist.length > pos) {
							histPos = pos;
							board = JSON.parse(hist[pos]['board']);
							queue = JSON.parse(hist[pos]['queue']);
							holdP = hist[pos]['hold'];
							piece = hist[pos]['piece'];
							POS = spawn[0];
							yPOS = spawn[1];
							rot = 0;
							clearActive();
							updateGhost();
							setShape();
						}
					}
				}
			}
		}
	}

	zzGravityMs = gravity;
	// Replay practice keeps the captured replay's gravity. Other modes use the
	// persisted Practice Gravity value, except Grav mode which defines its own.
	if (window.ZZReplayPractice?.isActive()) {
		zzGravityMs = window.ZZReplayPractice.getGravityMs?.() ?? zzGravityMs;
	} else if (typeof mode === 'undefined' || mode !== 'grav') {
		window.ZZPracticeSettings?.applyGravity();
	}

	// Gravity is a self-rescheduling timeout so the interval can change live.
	// scheduleGravity() keeps the time already spent in the current row, so a
	// new Practice Gravity value takes effect immediately instead of waiting
	// for the old interval to elapse.
	if (zzGravityTimer) {
		clearTimeout(zzGravityTimer);
		zzGravityTimer = null;
	}
	function scheduleGravity() {
		if (zzGravityTimer) clearTimeout(zzGravityTimer);
		const interval = Math.max(0, zzGravityMs);
		const elapsed = performance.now() - zzGravityLastTick;
		zzGravityTimer = setTimeout(gravityLoop, Math.max(0, interval - elapsed));
	}
	function gravityLoop() {
		zzGravityLastTick = performance.now();
		if (!zzPaused && document.getElementById('grav').checked) move('SD');
		scheduleGravity();
	}
	window.ZZGravity = {
		getMs: () => zzGravityMs,
		setMs(value) {
			zzGravityMs = Math.max(0, Number(value) || 0);
			scheduleGravity();
		},
		reschedule: scheduleGravity,
	};
	zzGravityLastTick = performance.now();
	scheduleGravity();

	// TETR.IO advances handling once per 60 Hz frame. A dedicated timer keeps
	// that rate independent of the render rate and avoids replaying a burst
	// of moves after a slow frame.
	if (window.__zzHandlingInterval) clearInterval(window.__zzHandlingInterval);
	window.__zzHandlingInterval = setInterval(handleShiftTick, HANDLING_STEP);

	function move(dir) {
		let moved = false;
		switch (dir) {
			case 'L':
				if (canMove(pieces[piece][rot], xPOS - 1, yPOS)) {
					xPOS--;
					updateGhost();
					// With instant soft drop, follow the new lowest point
					// immediately. Otherwise a fast ARR can slide past a hole
					// before the soft-drop timer gets a chance to drop into it.
					if (SDR === 0 && (keysDown & flags.SD)) {
						yPOS = yGHO;
						window.ZZAutoLock?.onFall();
					}
					playSnd('Move');
					lastAction = 'L';
					moved = true;
				}
				break;
			case 'R':
				if (canMove(pieces[piece][rot], xPOS + 1, yPOS)) {
					xPOS++;
					updateGhost();
					if (SDR === 0 && (keysDown & flags.SD)) {
						yPOS = yGHO;
						window.ZZAutoLock?.onFall();
					}
					playSnd('Move');
					lastAction = 'R';
					moved = true;
				}
				break;
			case 'SD':
				if (canMove(pieces[piece][rot], xPOS, yPOS + 1)) {
					yPOS++;
					lastAction = 'SD';
					moved = true;
					window.ZZAutoLock?.onFall();
				}
				break;
		}
		clearActive();
		setShape();
		// Horizontal movement is a lock reset in TETR.IO. Falling (gravity or
		// soft drop) only resets the counters when it reaches a new low row.
		if (moved && dir !== 'SD') window.ZZAutoLock?.onMove();
	}

	function rotate(dir) {
		var newRot = (rot + rotDir[dir]) % 4;
		lastRotationType = dir === 'R180' ? 180 : 90;

		var kickIndex = 0;
		let rotated = false;
		for (const kick of kicks[`${piece == 'I' ? 'I' : 'N'}${rot}-${newRot}`]) {
			if (canMove(pieces[piece][newRot], xPOS + kick[0], yPOS - kick[1])) {
				// Y is inverted lol
				xPOS += kick[0];
				yPOS -= kick[1];
				rot = newRot;
				lastKick = kickIndex;
				playSnd('Rotate', true);
				lastAction = 'ROT';
				rotated = true;
				break;
			}
			kickIndex++;
		}

		clearActive();
		updateGhost();
		setShape();
		if (rotated) {
			const spin = detectSpin();
			if (spin.tspin || spin.mini || spin.allspinMini) {
				playSnd('Spin');
			}
			window.ZZAutoLock?.onMove();
		}
	}

	// TETR.IO-style horizontal handling. TETR.IO waits DAS, moves once, then
	// repeats every ARR. JSTRIS instead waits DAS + ARR before the first
	// repeat; the TETR.IO FAQ gives the conversion
	// TETR.IO DAS = JSTRIS DAS + JSTRIS ARR.
	//
	// The tick still runs at 60 Hz, but elapsed time is measured from the
	// keydown timestamp. Counting ticks alone fired DAS up to one frame early
	// because the first tick after keydown could be almost immediate
	// (DAS 83 ms could complete in ~67 ms).
	//
	// TETR.IO stores handling in frames and allows fractional values. ARR is
	// kept as milliseconds here so ARR 2 ms behaves like TETR.IO's 0.12F
	// instead of being rounded down to "instant" 0 frames.
	var shiftDir = null;
	var shiftCharged = false;
	var shiftStartTime = 0;
	var shiftArrTime = 0;

	function startShift(dir) {
		shiftDir = dir;
		shiftCharged = false;
		shiftStartTime = performance.now();
		shiftArrTime = shiftStartTime;
		move(dir); // the initial move happens on keydown
	}

	function stopShift() {
		shiftDir = null;
		shiftCharged = false;
		shiftStartTime = 0;
		shiftArrTime = 0;
	}

	function moveToWall(dir) {
		let moved = true;
		while (moved) {
			const before = xPOS;
			move(dir);
			moved = xPOS !== before;
		}
	}

	function handleShiftTick(now) {
		if (zzPaused || !shiftDir) return;
		if (!(keysDown & flags[shiftDir])) {
			stopShift();
			return;
		}
		if (typeof now !== 'number') now = performance.now();
		const das = Math.max(0, DAS);
		const arr = Math.max(0, ARR);

		if (!shiftCharged) {
			if (now - shiftStartTime < das) return;
			shiftCharged = true;
			// ARR starts from the exact DAS deadline, so a late tick does not
			// lose the auto-repeat time that elapsed during that tick.
			shiftArrTime = shiftStartTime + das;
			if (arr === 0) {
				moveToWall(shiftDir);
				return;
			}
			move(shiftDir); // first repeat at DAS
		}

		if (arr === 0) {
			moveToWall(shiftDir);
			return;
		}

		const elapsed = now - shiftArrTime;
		if (elapsed < arr) return;
		let moves = Math.floor(elapsed / arr);
		shiftArrTime += moves * arr;
		// A throttled background tab should not replay thousands of moves.
		const maxMoves = boardSize[0] + 1;
		if (moves > maxMoves) {
			moves = maxMoves;
			shiftArrTime = now;
		}
		for (let i = 0; i < moves; i++) move(shiftDir);
	}

	function softDrop() {
		// Move once immediately. Mobile browsers can delay the first 0ms
		// interval after a touch by ~100ms, which made soft drop feel like it
		// needed a hold before starting.
		if (SDR) {
			move('SD');
			let loop = setInterval(() => {
				if (!zzPaused && keysDown & flags.SD) {
					move('SD');
				} else {
					clearInterval(loop);
				}
			}, SDR);
		} else {
			// SDR is 0ms = instant SD
			const beforeY = yPOS;
			if (yPOS != yGHO) lastAction = 'SD';
			yPOS = yGHO;
			clearActive();
			setShape();
			if (yPOS !== beforeY) window.ZZAutoLock?.onFall();
			let loop = setInterval(() => {
				if (!zzPaused && keysDown & flags.SD) {
					const loopBefore = yPOS;
					yPOS = yGHO;
					clearActive();
					setShape();
					if (yPOS !== loopBefore) window.ZZAutoLock?.onFall();
				} else {
					clearInterval(loop);
				}
			}, 0);
		}
	}

	function checkShift() {
		// Start/stop/switch the active horizontal direction. The DAS/ARR
		// timing itself is handled by handleShiftTick() on the 60 Hz tick.
		if (zzPaused) {
			lastKeys = keysDown;
			return;
		}

		const left = !!(keysDown & flags.L);
		const right = !!(keysDown & flags.R);
		const lastLeft = !!(lastKeys & flags.L);
		const lastRight = !!(lastKeys & flags.R);
		let started = false;

		if (left && !lastLeft) {
			startShift('L');
			started = true;
		}
		if (right && !lastRight) {
			startShift('R');
			started = true;
		}
		if (!started && !left && right && lastLeft && shiftDir !== 'R') {
			// just released left and holding right
			startShift('R');
			started = true;
		}
		if (!started && left && !right && lastRight && shiftDir !== 'L') {
			// just released right and holding left
			startShift('L');
			started = true;
		}
		if (!started && !left && !right && (lastLeft || lastRight)) {
			stopShift();
		}

		if (lastKeys !== keysDown) {
			lastKeys = keysDown;
		}
	}

	function lockPiece() {
		window.ZZAutoLock?.onLock();
		setShape(true);
		clearActive();

		const b2bBefore = b2b;
		const comboBefore = combo;
		cleared = checkLines();
		const attack = window.ZZStats?.onPlacement({
			piece,
			x: xPOS,
			y: yPOS,
			rot,
			cleared,
			garbageCleared: garbageLinesCleared,
			tspin,
			mini,
			allspinMini,
			pc,
			b2b,
			combo,
			b2bBefore,
			comboBefore,
			b2bEligible,
			lastKick,
			lastRotationType,
		});
		if (attack > 0) {
			const size =
				attack >= 6 ? 'Large' : attack >= 3 ? 'Med' : 'Light';
			playSnd('GarbageOut' + size);
		}
		window.ZZReplayPractice?.afterLock({ cleared, attack });
		window.ZZAttackSim?.afterLock({ cleared, attack });
		newPiece();

        if (cheese) {
            if (cleared == 0) {
                curCol = Math.floor(Math.random() * 10);
                while (garbageHeight() < 10) {
                    while (curCol == lastCol) {
                        curCol = Math.floor(Math.random() * 10);
                    }
                    garbage(curCol);
                    lastCol = curCol;
                }
            } else if (garbageHeight() < 3) {
                while (curCol == lastCol) {
                    curCol = Math.floor(Math.random() * 10);
                }
                garbage(curCol);
                lastCol = curCol;
		    }
        }

		updateHistory();
	}
	// Used by the auto-lock module when a grounded piece's lock delay expires.
	window.ZZLockPiece = lockPiece;

	function hardDrop() {
		if (yPOS != yGHO) lastAction = 'HD';
		yPOS = yGHO;
		held = false;
		playSnd('HardDrop', true);
		lockPiece();
	}

	function hold() {
		//if(held) return;
		if (replayHoldLocked) return;
		rot = 0;
		xPOS = spawn[0];
		yPOS = spawn[1];
		held = true;
		// Free-hold mode keeps the hold unlocked so the piece can be swapped
		// back and forth; otherwise it is one hold per piece.
		replayHoldLocked = !replayFreeHold;
		if (holdP) {
			holdP = [piece, (piece = holdP)][0];
		} else {
			holdP = piece;
			if (queue[0] == '|') queue.shift();
			piece = queue.shift();
		}
		playSnd('Hold');
		clearActive();
		checkTopOut();
		updateGhost();
		setShape();
		updateQueue();
		lastAction = 'HOLD';
		window.ZZStats?.onHold();
		window.ZZAutoLock?.onNewPiece();
	}

	evalControlApi = {
		moveLeft: () => move('L'),
		moveRight: () => move('R'),
		dasLeft: () => {
			for (let i = 0; i < 10; i++) {
				const before = xPOS;
				move('L');
				if (xPOS == before) break;
			}
		},
		dasRight: () => {
			for (let i = 0; i < 10; i++) {
				const before = xPOS;
				move('R');
				if (xPOS == before) break;
			}
		},
		rotateCw: () => rotate('CW'),
		rotateCcw: () => rotate('CCW'),
		rotateFlip: () => rotate('R180'),
		softDrop: () => move('SD'),
		hardDrop: () => hardDrop(),
		hold: () => hold(),
	};

	function detectSpin() {
		let spinT = false;
		let spinMini = false;
		let spinAllMini = false;
		if (piece == 'T' && lastAction == 'ROT') {
			const corners = [
				[yPOS + 1, xPOS],
				[yPOS + 1, xPOS + 2],
				[yPOS + 3, xPOS + 2],
				[yPOS + 3, xPOS],
			];
			const facingCorners = [corners[rot], corners[(rot + 1) % 4]];
			let filledCorners = 0;
			corners.forEach((corner) => {
				if (
					corner[0] >= 40 ||
					corner[1] < 0 ||
					corner[1] >= 10
				) {
					filledCorners++;
				} else if (
					board[corner[0]] &&
					board[corner[0]][corner[1]] &&
					board[corner[0]][corner[1]]['t'] == 1
				) {
					filledCorners++;
				}
			});
			spinT = filledCorners >= 3;
			if (spinT) {
				let filledFacingCorners = 0;
				facingCorners.forEach((corner) => {
					if (
						corner[0] >= 40 ||
						corner[1] < 0 ||
						corner[1] >= 10
					) {
						filledFacingCorners++;
					} else if (
						board[corner[0]] &&
						board[corner[0]][corner[1]] &&
						board[corner[0]][corner[1]]['t'] == 1
					) {
						filledFacingCorners++;
					}
				});
				spinMini = filledFacingCorners < 2;
				if (spinMini && lastRotationType === 90 && lastKick === 4) {
					spinMini = false;
				}
			} else if (isImmobile(pieces[piece][rot], xPOS, yPOS)) {
				spinT = true;
				spinMini = true;
			}
		}
		if (!spinT && piece != 'T' && piece != 'O' && lastAction == 'ROT') {
			if (isImmobile(pieces[piece][rot], xPOS, yPOS)) {
				spinMini = true;
				spinAllMini = true;
			}
		}
		return { tspin: spinT, mini: spinMini, allspinMini: spinAllMini };
	}

	function checkLines() {
		const comboBefore = combo;
		const b2bBefore = b2b;
		tspin = false;
		mini = false;
		allspinMini = false;
		pc = false;
		spinText = '';
		const spin = detectSpin();
		tspin = spin.tspin;
		mini = spin.mini;
		allspinMini = spin.allspinMini;

		clearedIndexes = [];
		garbageLinesCleared = 0;
		let permanentLinesCleared = 0;

		board = board.filter((r, i) => {
			let isFull = r.every((c) => c.t == 1);
			if (isFull) {
				clearedIndexes.push(i);
				if (r.some(c => c.c === 'X')) {
					garbageLinesCleared++;
				}
				if (r.some(c => c.permanent)) {
					permanentLinesCleared++;
				}
				return false;
			}
			return true;
		});
		var l = board.length;
		for (let i = 0; i < boardSize[1] - l; i++) {
			board.unshift(aRow());
		}

		var cleared = clearedIndexes.length;

		if (permanentLinesCleared > 0) {
			// Respawn permanent garbage at the bottom. In 4W/3W modes this
			// keeps the hole inside the well and preserves the side walls.
			const messiness = document.getElementById('practiceMessiness') ? parseInt(document.getElementById('practiceMessiness').value) : 0;
			addPracticeGarbage(permanentLinesCleared, messiness, true);
		}

		// 4W/3W always keep their side walls, but cleared lines are not
		// replaced automatically. Permanent garbage respawns above; the
		// attack simulator adds its own garbage when it sends attacks.
		if (typeof addInfiniteGarbage === 'function') {
			addInfiniteGarbage(cleared, false);
		}

		if (tspin) {
			spinText = mini ? 'T-SPIN MINI' : 'T-SPIN';
		} else if (allspinMini) {
			spinText = `${piece}-SPIN MINI`;
		}

		if (board[board.length - 1].filter((c) => c.t == 0).length == boardSize[0]) pc = true;

		if (cleared == 0) 
        {    
            if(combo >= 1)
            {
              oldcombo = combo;
            }
            if(b2b >= 1)
            {
                oldb2b = b2b;
            }
            combo = -1;
            console.log("nothing cleared");
        }
		else {
            combo += 1;
			oldcombo = combo;
		}

		b2bEligible = cleared > 0 && (tspin || mini || cleared == 4);

		if (cleared > 0) 
        {
			if (b2bEligible) 
            {
                b2b += 1;
                oldb2b = b2b;
            }
			else if (pc)
			{
				b2b += 1;
				oldb2b = b2b;
			}
			else if (!pc)
            {
                console.log("no b2b");
				b2b = 0;
            }
		}

		text = '';
		if (combo > 0) text += combo.toString() + '_COMBO\n';
		if (b2b > 0 && b2bEligible) text += 'B2B ';
		if (spinText) text += `${spinText} `;
		if (cleared > 4) cleared = 4; // nani
		if (cleared > 0) text += ['NULL', 'SINGLE', 'DOUBLE', 'TRIPLE', 'QUAD'][cleared];
		if (pc) text += '\nPERFECT\nCLEAR!';
		if (b2b > 0 && b2bEligible) text += ' x' + b2b.toString();
		if (text != '') notify(text);
		if (tspin || mini || allspinMini) {
			playSnd('SpinEnd');
		}
		if (cleared > 0) {
			if (pc) {
				playSnd('PerfectClear');
			} else if (tspin || mini) {
				playSnd('ClearSpin');
			} else if (cleared === 4) {
				if (b2bEligible && b2b > 1) {
					playSnd('ClearB2B');
				} else {
					playSnd('ClearQuad');
				}
			} else {
				playSnd('ClearLine');
			}
			if (combo > 0) {
				playSnd('Combo' + Math.min(16, combo));
			}
		}
		if (b2bBefore > 4 && b2b === 0 && cleared > 0) {
			const level =
				b2bBefore >= 24
					? 4
					: b2bBefore >= 12
						? 3
						: b2bBefore >= 8
							? 2
							: 1;
			playSnd('B2BChargeBlast' + level);
		}
		if (comboBefore >= 1 && cleared === 0) {
			playSnd('ComboBreak');
		}
		syncEvalChainInputsFromGame();

        return cleared;

	}

	function drawCell(x, y, piece, type) {
		if (type == 3) {
			// Ghost
			ctx.strokeStyle = '#CCC';
			ctx.strokeRect((x - 1) * cellSize + 1, y * cellSize + 1, cellSize - 2, cellSize - 2);
		} else if (type !== 0) {
			// Current and Heap
			ctx.fillStyle = color[piece];
			ctx.fillRect((x - 1) * cellSize + 1, y * cellSize + 1, cellSize - 2, cellSize - 2);
		}
	}

	function dangerStackHeight() {
		const wells = {
			'4w': { start: 3, width: 4 },
			'4w4res': { start: 3, width: 4 },
			'4w5res': { start: 3, width: 4 },
			'4w6res': { start: 3, width: 4 },
			'3w': { start: 3, width: 3 },
		};
		const currentMode = typeof mode !== 'undefined' ? mode : 'practice';
		const well = wells[currentMode];
		const start = well ? well.start : 0;
		const end = well ? well.start + well.width : boardSize[0];
		for (let y = 0; y < board.length; y++) {
			for (let x = start; x < end; x++) {
				// Only settled blocks count. The active piece (t: 2) and
				// ghost (t: 3) spawn at the top and would otherwise trigger
				// the danger warning on every piece.
				if (board[y][x] && board[y][x].t === 1) {
					return board.length - y;
				}
			}
		}
		return 0;
	}

	function render() {
		checkShift();

		if (!zzPaused && window.ZZSoundPack) {
			const height = dangerStackHeight();
			const dangerLine = boardSize[1] - hiddenRows - 3;
			if (height >= dangerLine) {
				window.ZZSoundPack.playDanger(
					'game',
					height >= dangerLine + 2 ? 'hyper' : 'normal',
					{ volume: audiolevel / 100 }
				);
			}
		}

		if (evalState.enabled) {
			const now = Date.now();
			if (!evalState.inFlight && now - evalState.lastRequestAt > 500) {
				analyzeWithEngine(false);
			}
		}

		ctx.clearRect(0, 0, boardSize[0] * cellSize, boardSize[1] * cellSize);
		ctx.fillStyle = pattern;
		ctx.fillRect(0, 0, boardSize[0] * cellSize, boardSize[1] * cellSize);
		// Route shadows go behind the stack, the next placement on top of it.
		drawEvaluationOverlay('shadows');
		drawFourWOverlay('shadows');

		board.map((y, i) => {
			y.map((x, ii) => {
				if (x.t !== 0) {
					drawCell(ii + 1, i - hiddenRows + 3, x.c, x.t);
				} else if (i <= spawn[1] + 2) {
					// render the top 3 rows as grey
					drawCell(ii + 1, i - hiddenRows + 3, 'A', 1);
				}
			});
		});

		drawEvaluationOverlay('next');
		drawFourWOverlay('next');
		window.requestAnimationFrame(render);
	}
	/*
	setInterval(() => {
		render();
	}, 0);
    */
	window.requestAnimationFrame(render);
}

function updateQueue() {
	temp = false;
	ctxN.clearRect(0, 0, 90, 360);
	ctxH.clearRect(0, 0, 90, 60);
	for (let i = 0; i < 7; i++) {
		if (queue[i] == '|') {
			ctxN.beginPath();
			ctxN.moveTo(0, i * 60);
			ctxN.lineTo(90, i * 60);
			ctxN.stroke();
			temp = true;
		} else {
			j = i;
			if (temp) j--;
			ctxN.drawImage(imgs[queue[i]], 0, j * 60);
		}
	}
	if (holdP) ctxH.drawImage(imgs[holdP], 0, 0);
}

function shuffleQueue() {
	// locate bag separator
	index = 0;
	while (index < queue.length && queue[index] != '|') index++;

	tempQueue = queue.slice(0, index).concat(piece).shuffle().concat('|');
	// the queue before the bag separator (the current bag), plus active piece; shuffle it; add bag separator to end
	piece = tempQueue.shift();
	queue = tempQueue;

	ensureQueueLength(fourWQueueTarget());
	xPOS = spawn[0];
	yPOS = spawn[1];
	rot = 0;
	clearActive();
	checkTopOut();
	updateQueue();
	updateGhost();
	setShape();
	updateHistory();
	window.ZZStats?.onNewPiece(piece);
	window.ZZAutoLock?.onNewPiece();
}

function shuffleQueuePlusHold() {
	if (!holdP) {
		shuffleQueue();
		return;
	}

	index = 0;
	while (index < queue.length && queue[index] != '|') index++;

	tempQueue = queue.slice(0, index).concat(piece, holdP).shuffle().concat('|');
	holdP = tempQueue.shift();
	piece = tempQueue.shift();
	queue = tempQueue;

	ensureQueueLength(fourWQueueTarget());
	xPOS = spawn[0];
	yPOS = spawn[1];
	rot = 0;
	clearActive();
	checkTopOut();
	updateQueue();
	updateGhost();
	setShape();
	updateHistory();
	window.ZZStats?.onNewPiece(piece);
	window.ZZAutoLock?.onNewPiece();
}

function updateKickTable() {
	kicks = kicksets[document.getElementById('kickset').value];
}

function saveCustomPreset() {
	const name = prompt('Enter preset name:');
	if (!name) return;

	const config = {
		beam_width: readNumberInput('evalBeamWidth', 800, 1),
		depth: readNumberInput('evalDepth', 14, 1),
		futility_delta: readNumberInput('evalFutilityDelta', 15.0, 0),
		time_budget_ms: readNumberInput('evalTimeBudgetMs', 50, 1),
		use_tt: !!getEvalElement('evalUseTt')?.checked,
		extend_queue_7bag: !!getEvalElement('evalExtendQueue')?.checked,
		attack_weight: readNumberInput('evalAttackWeight', 0.5, 0),
		chain_weight: readNumberInput('evalChainWeight', 1.0, 0),
		context_weight: readNumberInput('evalContextWeight', 0.25, 0),
		b2b_weight: readNumberInput('evalB2bWeight', 1.0, 0),
		downstack_weight: readNumberInput('evalDownstackWeight', 0.20, 0),
		downstack_avg_height_weight: readNumberInput('evalDownstackAvgHeightWeight', 0.0),
		downstack_min_height_weight: readNumberInput('evalDownstackMinHeightWeight', -5.0),
		path_decay: readNumberInput('evalPathDecay', 1.0, 0),
		pc_mode: !!getEvalElement('evalPcMode')?.checked,
		spin_full_weight: readNumberInput('evalSpinFullWeight', 8.0, 0),
		spin_mini_weight: readNumberInput('evalSpinMiniWeight', 2.0, 0),
		board_weight: readNumberInput('evalBoardWeight', 1.0, 0),
	};

	let custom = {};
	try {
		custom = JSON.parse(localStorage.getItem('zztetris_custom_presets') || '{}');
	} catch (e) {}
	custom[name] = config;
	localStorage.setItem('zztetris_custom_presets', JSON.stringify(custom));
	loadCustomPresets(name);
}

function loadCustomPresets(selectedName = null) {
	const select = getEvalElement('evalPreset');
	if (!select) return;

	// Keep built-in presets
	while (select.options.length > 3) {
		select.remove(3);
	}

	let custom = {};
	try {
		custom = JSON.parse(localStorage.getItem('zztetris_custom_presets') || '{}');
	} catch (e) {}

	for (const name in custom) {
		const opt = document.createElement('option');
		opt.value = 'custom_' + name;
		opt.textContent = name;
		select.appendChild(opt);
		if (selectedName === name) {
			select.value = opt.value;
		}
	}
}

function initPresets() {
	const select = getEvalElement('evalPreset');
	if (!select) return;

	loadCustomPresets();

	select.addEventListener('change', () => {
		const val = select.value;
		if (val === 'default') {
			getEvalElement('evalAttackWeight').value = 0.5;
			getEvalElement('evalChainWeight').value = 1.0;
			getEvalElement('evalB2bWeight').value = 1.0;
			getEvalElement('evalDownstackWeight').value = 0.20;
			getEvalElement('evalDownstackAvgHeightWeight').value = 0.0;
			getEvalElement('evalDownstackMinHeightWeight').value = -5.0;
			getEvalElement('evalPathDecay').value = 1.0;
			getEvalElement('evalPcMode').checked = false;
			getEvalElement('evalBoardWeight').value = 1.0;
		} else if (val === 'downstack') {
			getEvalElement('evalAttackWeight').value = 0;
			getEvalElement('evalChainWeight').value = 0;
			getEvalElement('evalB2bWeight').value = 0;
			getEvalElement('evalDownstackWeight').value = 1.0;
			getEvalElement('evalDownstackAvgHeightWeight').value = 0.0;
			getEvalElement('evalDownstackMinHeightWeight').value = -10.0;
			getEvalElement('evalPathDecay').value = 0.95;
			getEvalElement('evalPcMode').checked = false;
			getEvalElement('evalBoardWeight').value = 0.1;
		}
 else if (val === 'pc') {
			getEvalElement('evalAttackWeight').value = 0;
			getEvalElement('evalChainWeight').value = 0;
			getEvalElement('evalB2bWeight').value = 0;
			getEvalElement('evalDownstackWeight').value = 0;
			getEvalElement('evalPcMode').checked = true;
			getEvalElement('evalPathDecay').value = 1.0;
			getEvalElement('evalBoardWeight').value = 0;
			// The client already passes the concrete post-setup queue; letting
			// the engine extend it again only widens the PC search.
			getEvalElement('evalExtendQueue').checked = false;
			// PC search needs depth to cover the board/queue
			getEvalElement('evalDepth').value = 20;
			// The PC search is an explicit action, so it can afford a larger
			// budget than live evaluation. Some setup boards need several
			// seconds before the DFS proves the line.
			getEvalElement('evalTimeBudgetMs').value = 5000;
			}
 else if (val.startsWith('custom_')) {
			const name = val.replace('custom_', '');
			let custom = {};
			try {
				custom = JSON.parse(localStorage.getItem('zztetris_custom_presets') || '{}');
			} catch (e) {}
			const config = custom[name];
			if (config) {
				for (const key in config) {
					const el = getEvalElement('eval' + key.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(''));
					if (el) {
						if (el.type === 'checkbox') el.checked = config[key];
						else el.value = config[key];
					}
				}
			}
		}

		if (evalState.enabled) analyzeWithEngine(true);
	});
}

function deleteCustomPreset() {
	const select = getEvalElement('evalPreset');
	if (!select) return;
	const val = select.value;
	if (!val.startsWith('custom_')) {
		alert('Cannot delete built-in presets.');
		return;
	}

	const name = val.replace('custom_', '');
	if (!confirm('Are you sure you want to delete the preset "' + name + '"?')) return;

	let custom = {};
	try {
		custom = JSON.parse(localStorage.getItem('zztetris_custom_presets') || '{}');
	} catch (e) {}
	
	delete custom[name];
	localStorage.setItem('zztetris_custom_presets', JSON.stringify(custom));
	
	select.value = 'default';
	loadCustomPresets();
	// Trigger default preset values
	const event = new Event('change');
	select.dispatchEvent(event);
}
