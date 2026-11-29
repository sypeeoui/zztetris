// Shared sound-pack engine for the game and the replay viewer.
//
// No TETR.IO audio is bundled. The default pack is the original Tetroblox
// WAVs; the classic pack is the original WAVs only. Custom packs are folders
// of WAV/OGG/MP3 files named after the sound effect. The optional TETR.IO
// pack is imported from a user-supplied tetrio.opus.rsd file: the source is
// stored in IndexedDB and cues are decoded on demand, so nothing is uploaded
// or redistributed.
(function (root) {
	'use strict';

	const STORAGE_KEY = 'zztetris_sound_pack';
	const DB_NAME = 'zztetris_sound_packs';
	const DB_VERSION = 2;
	const STORE = 'files';
	const TETRIO_STORE = 'tetrio';
	const MAX_CUSTOM_BYTES = 20 * 1024 * 1024;
	const MAX_TETRIO_BYTES = 32 * 1024 * 1024;
	const DEFAULT_PACK = 'practice';

	const TETRIO_CUES = {
		Move: 'move',
		Rotate: 'rotate',
		Hold: 'hold',
		HardDrop: 'harddrop',
		SoftDrop: 'softdrop',
		LockDelay: 'floor',
		ClearLine: 'clearline',
		ClearQuad: 'clearquad',
		ClearSpin: 'clearspin',
		ClearB2B: 'clearbtb',
		PerfectClear: 'allclear',
		Combo1: 'combo_1',
		Combo2: 'combo_2',
		Combo3: 'combo_3',
		Combo4: 'combo_4',
		Combo5: 'combo_5',
		Combo6: 'combo_6',
		Combo7: 'combo_7',
		Combo8: 'combo_8',
		Combo9: 'combo_9',
		Combo10: 'combo_10',
		Combo11: 'combo_11',
		Combo12: 'combo_12',
		Combo13: 'combo_13',
		Combo14: 'combo_14',
		Combo15: 'combo_15',
		Combo16: 'combo_16',
		B2B1: 'btb_1',
		B2B2: 'btb_2',
		B2B3: 'btb_3',
		B2BBreak: 'btb_break',
		GarbageLight: 'damage_small',
		GarbageMed: 'damage_medium',
		GarbageLarge: 'damage_large',
		IncomingLight: 'damage_alert',
		IncomingMed: 'damage_alert',
		IncomingLarge: 'damage_alert',
		Danger: 'warning',
		HyperDanger: 'hyperalert',
		FinesseFault: 'finessefault',
		SlowDown: 'warning',
		TSpin1: 'clearspin',
		TopOut: 'topout',
		Finish: 'finish',
		GameOver: 'gameover',
		ComboBreak: 'combobreak',
		Hit: 'hit',
		Undo: 'undo',
		Redo: 'redo',
		Spin: 'spin',
		SpinEnd: 'spinend',
		B2BChargeStart: 'b2bcharge_start',
		B2BCharge1: 'b2bcharge_1',
		B2BCharge2: 'b2bcharge_2',
		B2BCharge3: 'b2bcharge_3',
		B2BCharge4: 'b2bcharge_4',
		B2BChargeDistance1: 'b2bcharge_distance_1',
		B2BChargeDistance2: 'b2bcharge_distance_2',
		B2BChargeDistance3: 'b2bcharge_distance_3',
		B2BChargeBlast1: 'b2bcharge_blast_1',
		B2BChargeBlast2: 'b2bcharge_blast_2',
		B2BChargeBlast3: 'b2bcharge_blast_3',
		B2BChargeBlast4: 'b2bcharge_blast_4',
		B2BChargeDanger: 'b2bcharge_danger',
		GarbageOutLight: 'garbage_out_small',
		GarbageOutMed: 'garbage_out_medium',
		GarbageOutLarge: 'garbage_out_large',
		GarbageInLight: 'garbage_in_small',
		GarbageInMed: 'garbage_in_medium',
		GarbageInLarge: 'garbage_in_large',
		GarbageWindup1: 'garbagewindup_1',
		GarbageWindup2: 'garbagewindup_2',
		GarbageWindup3: 'garbagewindup_3',
		GarbageWindup4: 'garbagewindup_4',
		GarbageRise: 'garbagerise',
		GarbageSmash: 'garbagesmash',
		Counter: 'counter',
		Impact: 'impact',
		Exchange: 'exchange',
		Offset: 'offset',
		ProtectedSmall: 'protected_small',
		ProtectedMedium: 'protected_medium',
		ProtectedLarge: 'protected_large',
		Death: 'death',
		Victory: 'victory',
		LoseStock: 'losestock',
		LevelUp: 'levelup',
		Level10: 'level10',
		Level100: 'level100',
		Level500: 'level500',
		RatingRaise: 'ratingraise',
		RatingLower: 'ratinglower',
		RankRaise: 'rankraise',
		RankLower: 'ranklower',
		PersonalBest: 'personalbest',
		WorldRecord: 'worldrecord',
		Achievement1: 'achievement_1',
		Achievement2: 'achievement_2',
		Achievement3: 'achievement_3',
		Supporter: 'supporter',
		PurchaseStart: 'purchase_start',
		ShowScore: 'showscore',
		ScoreSlideIn: 'scoreslide_in',
		ScoreSlideOut: 'scoreslide_out',
		MatchIntro: 'matchintro',
		Countdown1: 'countdown1',
		Countdown2: 'countdown2',
		Countdown3: 'countdown3',
		Countdown4: 'countdown4',
		Countdown5: 'countdown5',
		Go: 'go',
		Elim: 'elim',
		Applause: 'applause',
		PartyReady: 'party_ready',
		UserJoin: 'userjoin',
		UserLeave: 'userleave',
	};

	const PRACTICE_FILES = {
		Move: 'assets/sfx/Move.wav?v=7a06b53c',
		Rotate: 'assets/sfx/Rotate.wav?v=abc17339',
		Hold: 'assets/sfx/Hold.wav?v=38c3a6d1',
		HardDrop: 'assets/sfx/HardDrop.wav?v=1952b7d9',
		SoftDrop: 'assets/sfx/SoftDrop.wav?v=d65a283f',
		LockDelay: 'assets/sfx/LockDelay.wav?v=361b2858',
		ClearLine: 'assets/sfx/ClearTetra.wav?v=f48380fa',
		ClearQuad: 'assets/sfx/ClearTetra.wav?v=f48380fa',
		ClearSpin: 'assets/sfx/ClearTetra.wav?v=f48380fa',
		ClearB2B: 'assets/sfx/ClearTetra.wav?v=f48380fa',
		PerfectClear: 'assets/sfx/PerfectClear.wav?v=62fb36cf',
		GarbageLight: 'assets/sfx/GarbageLight.wav?v=c3273188',
		GarbageMed: 'assets/sfx/GarbageMed.wav?v=184bbae6',
		GarbageLarge: 'assets/sfx/GarbageLarge.wav?v=6166f662',
		IncomingLight: 'assets/sfx/IncomingLight.wav?v=33fbdab9',
		IncomingMed: 'assets/sfx/IncomingMed.wav?v=7d82d4ee',
		IncomingLarge: 'assets/sfx/IncomingLarge.wav?v=c2bc21e0',
		FinesseFault: 'assets/sfx/FinesseFault.wav?v=a260b135',
		SlowDown: 'assets/sfx/SlowDown.wav?v=65a72722',
		TSpin1: 'assets/sfx/TSpin1.wav?v=0173cf5f',
		TopOut: 'assets/sfx/TopOut.wav?v=b82c31c6',
		Finish: 'assets/sfx/Finish.wav?v=1b4aa530',
	};

	const CLASSIC_FILES = {
		Move: 'assets/sfx/Move.wav?v=7a06b53c',
		Rotate: 'assets/sfx/Rotate.wav?v=abc17339',
		Hold: 'assets/sfx/Hold.wav?v=38c3a6d1',
		HardDrop: 'assets/sfx/HardDrop.wav?v=1952b7d9',
		SoftDrop: 'assets/sfx/SoftDrop.wav?v=d65a283f',
		LockDelay: 'assets/sfx/LockDelay.wav?v=361b2858',
		ClearLine: 'assets/sfx/ClearTetra.wav?v=f48380fa',
		ClearQuad: 'assets/sfx/ClearTetra.wav?v=f48380fa',
		ClearSpin: 'assets/sfx/ClearTetra.wav?v=f48380fa',
		ClearB2B: 'assets/sfx/ClearTetra.wav?v=f48380fa',
		PerfectClear: 'assets/sfx/PerfectClear.wav?v=62fb36cf',
		GarbageLight: 'assets/sfx/GarbageLight.wav?v=c3273188',
		GarbageMed: 'assets/sfx/GarbageMed.wav?v=184bbae6',
		GarbageLarge: 'assets/sfx/GarbageLarge.wav?v=6166f662',
		IncomingLight: 'assets/sfx/IncomingLight.wav?v=33fbdab9',
		IncomingMed: 'assets/sfx/IncomingMed.wav?v=7d82d4ee',
		IncomingLarge: 'assets/sfx/IncomingLarge.wav?v=c2bc21e0',
		FinesseFault: 'assets/sfx/FinesseFault.wav?v=a260b135',
		SlowDown: 'assets/sfx/SlowDown.wav?v=65a72722',
		TSpin1: 'assets/sfx/TSpin1.wav?v=0173cf5f',
		TopOut: 'assets/sfx/TopOut.wav?v=b82c31c6',
		Finish: 'assets/sfx/Finish.wav?v=1b4aa530',
	};

	const PACKS = {
		tetrio: {
			id: 'tetrio',
			label: 'TETR.IO (imported)',
			files: {},
			cues: true,
			imported: true,
		},
		practice: {
			id: 'practice',
			label: 'Practice (Tetroblox)',
			files: PRACTICE_FILES,
			cues: false,
		},
		classic: {
			id: 'classic',
			label: 'Classic (game sounds only)',
			files: CLASSIC_FILES,
			cues: false,
		},
		custom: {
			id: 'custom',
			label: 'Custom (folder)',
			files: {},
			cues: true,
			custom: true,
		},
	};

	const ALIASES = {
		move: 'Move',
		rotate: 'Rotate',
		hold: 'Hold',
		harddrop: 'HardDrop',
		hard_drop: 'HardDrop',
		softdrop: 'SoftDrop',
		soft_drop: 'SoftDrop',
		lock: 'LockDelay',
		lockdelay: 'LockDelay',
		floor: 'LockDelay',
		clear: 'ClearLine',
		clearline: 'ClearLine',
		lineclear: 'ClearLine',
		clear1: 'ClearLine',
		clear2: 'ClearLine',
		clear3: 'ClearLine',
		clearquad: 'ClearQuad',
		clear4: 'ClearQuad',
		quad: 'ClearQuad',
		clearspin: 'ClearSpin',
		tspin: 'ClearSpin',
		spin: 'Spin',
		spinend: 'SpinEnd',
		clearbtb: 'ClearB2B',
		btb: 'ClearB2B',
		b2b: 'B2B1',
		allclear: 'PerfectClear',
		perfectclear: 'PerfectClear',
		pc: 'PerfectClear',
		combo: 'Combo1',
		combobreak: 'ComboBreak',
		hit: 'Hit',
		btb_break: 'B2BBreak',
		b2bbreak: 'B2BBreak',
		surge: 'B2BChargeBlast1',
		b2bcharge: 'B2BCharge1',
		b2bchargestart: 'B2BChargeStart',
		b2bchargedanger: 'B2BChargeDanger',
		danger: 'Danger',
		warning: 'Danger',
		hyperdanger: 'HyperDanger',
		hyperalert: 'HyperDanger',
		finesse: 'FinesseFault',
		finessefault: 'FinesseFault',
		slowdown: 'SlowDown',
		tspin1: 'TSpin1',
		topout: 'TopOut',
		gameover: 'GameOver',
		finish: 'Finish',
		undo: 'Undo',
		redo: 'Redo',
		garbage: 'GarbageMed',
		garbagelight: 'GarbageLight',
		garbagemed: 'GarbageMed',
		garbagelarge: 'GarbageLarge',
		incoming: 'IncomingMed',
		incominglight: 'IncomingLight',
		incomingmed: 'IncomingMed',
		incominglarge: 'IncomingLarge',
		damage: 'GarbageMed',
		damage_small: 'GarbageLight',
		damage_medium: 'GarbageMed',
		damage_large: 'GarbageLarge',
		damage_alert: 'IncomingMed',
		garbageout: 'GarbageOutMed',
		garbageoutlight: 'GarbageOutLight',
		garbageoutmed: 'GarbageOutMed',
		garbageoutlarge: 'GarbageOutLarge',
		garbagein: 'GarbageInMed',
		garbageinlight: 'GarbageInLight',
		garbageinmed: 'GarbageInMed',
		garbageinlarge: 'GarbageInLarge',
		garbagewindup: 'GarbageWindup1',
		garbagerise: 'GarbageRise',
		garbagesmash: 'GarbageSmash',
		counter: 'Counter',
		impact: 'Impact',
		exchange: 'Exchange',
		offset: 'Offset',
		protected: 'ProtectedMedium',
		protectedsmall: 'ProtectedSmall',
		protectedmedium: 'ProtectedMedium',
		protectedlarge: 'ProtectedLarge',
		death: 'Death',
		victory: 'Victory',
		losestock: 'LoseStock',
		levelup: 'LevelUp',
		level10: 'Level10',
		level100: 'Level100',
		level500: 'Level500',
		ratingraise: 'RatingRaise',
		ratinglower: 'RatingLower',
		rankraise: 'RankRaise',
		ranklower: 'RankLower',
		personalbest: 'PersonalBest',
		worldrecord: 'WorldRecord',
		achievement1: 'Achievement1',
		achievement2: 'Achievement2',
		achievement3: 'Achievement3',
		supporter: 'Supporter',
		purchasestart: 'PurchaseStart',
		showscore: 'ShowScore',
		scoreslidein: 'ScoreSlideIn',
		scoreslideout: 'ScoreSlideOut',
		matchintro: 'MatchIntro',
		countdown1: 'Countdown1',
		countdown2: 'Countdown2',
		countdown3: 'Countdown3',
		countdown4: 'Countdown4',
		countdown5: 'Countdown5',
		go: 'Go',
		elim: 'Elim',
		applause: 'Applause',
		partyready: 'PartyReady',
		userjoin: 'UserJoin',
		userleave: 'UserLeave',
	};

	function resolveAlias(base) {
		const combo = base.match(/^combo[_-]?(\d+)$/);
		if (combo) {
			const index = Math.max(1, Math.min(16, Number(combo[1]) || 1));
			return `Combo${index}`;
		}
		const btb = base.match(/^btb[_-]?(\d+)$/);
		if (btb) {
			const index = Math.max(1, Math.min(3, Number(btb[1]) || 1));
			return `B2B${index}`;
		}
		return ALIASES[base] || null;
	}

	function openDb() {
		return new Promise((resolve, reject) => {
			if (!root.indexedDB) {
				reject(new Error('IndexedDB is unavailable.'));
				return;
			}
			const request = root.indexedDB.open(DB_NAME, DB_VERSION);
			request.onupgradeneeded = () => {
				const db = request.result;
				if (!db.objectStoreNames.contains(STORE)) {
					db.createObjectStore(STORE);
				}
				if (!db.objectStoreNames.contains(TETRIO_STORE)) {
					db.createObjectStore(TETRIO_STORE);
				}
			};
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		});
	}

	function readOne(db, storeName, key) {
		return new Promise((resolve, reject) => {
			const transaction = db.transaction(storeName, 'readonly');
			const request = transaction.objectStore(storeName).get(key);
			request.onsuccess = () => resolve(request.result);
			request.onerror = () => reject(request.error);
		});
	}

	function writeOne(db, storeName, key, value) {
		return new Promise((resolve, reject) => {
			const transaction = db.transaction(storeName, 'readwrite');
			transaction.objectStore(storeName).put(value, key);
			transaction.oncomplete = () => resolve();
			transaction.onerror = () => reject(transaction.error);
		});
	}

	function clearStore(db, storeName) {
		return new Promise((resolve, reject) => {
			const transaction = db.transaction(storeName, 'readwrite');
			transaction.objectStore(storeName).clear();
			transaction.oncomplete = () => resolve();
			transaction.onerror = () => reject(transaction.error);
		});
	}

	function readAll(db) {
		return new Promise((resolve, reject) => {
			const transaction = db.transaction(STORE, 'readonly');
			const store = transaction.objectStore(STORE);
			const request = store.openCursor();
			const result = new Map();
			request.onsuccess = () => {
				const cursor = request.result;
				if (!cursor) {
					resolve(result);
					return;
				}
				result.set(cursor.key, cursor.value);
				cursor.continue();
			};
			request.onerror = () => reject(request.error);
		});
	}

	function writeAll(db, files) {
		return new Promise((resolve, reject) => {
			const transaction = db.transaction(STORE, 'readwrite');
			const store = transaction.objectStore(STORE);
			store.clear();
			for (const [name, file] of files) {
				store.put(file, name);
			}
			transaction.oncomplete = () => resolve();
			transaction.onerror = () => reject(transaction.error);
		});
	}

	function clearAll(db) {
		return new Promise((resolve, reject) => {
			const transaction = db.transaction(STORE, 'readwrite');
			transaction.objectStore(STORE).clear();
			transaction.oncomplete = () => resolve();
			transaction.onerror = () => reject(transaction.error);
		});
	}

	// Parse the official TETR.IO sound pack container. The format is a 16-byte
	// header, an index of (name length, name, float32 end time) entries, a
	// 4-byte audio length, then one continuous Ogg Opus stream. The index gives
	// each cue's end time; its start is the previous cue's end.
	function parseRsd(buffer) {
		const bytes = new Uint8Array(buffer);
		const view = new DataView(buffer);
		if (
			bytes.length < 32 ||
			bytes[0] !== 0x74 ||
			bytes[1] !== 0x52 ||
			bytes[2] !== 0x53 ||
			bytes[3] !== 0x44
		) {
			throw new Error('Not a TETR.IO sound pack (.rsd).');
		}
		const version = view.getUint32(4, true);
		if (version !== 1) {
			throw new Error(`Unsupported TETR.IO sound pack version ${version}.`);
		}
		let oggStart = -1;
		for (let i = 16; i < bytes.length - 4; i++) {
			if (
				bytes[i] === 0x4f &&
				bytes[i + 1] === 0x67 &&
				bytes[i + 2] === 0x67 &&
				bytes[i + 3] === 0x53
			) {
				oggStart = i;
				break;
			}
		}
		if (oggStart < 0) throw new Error('Sound pack has no audio stream.');
		const indexEnd = oggStart - 4;
		const audioLength = view.getUint32(indexEnd, true);
		const entries = [];
		let offset = 16;
		while (offset + 4 <= indexEnd) {
			const nameLength = view.getUint32(offset, true);
			offset += 4;
			if (
				nameLength === 0 ||
				nameLength > 200 ||
				offset + nameLength + 4 > indexEnd
			) {
				break;
			}
			const name = new TextDecoder().decode(
				bytes.subarray(offset, offset + nameLength)
			);
			offset += nameLength;
			const end = view.getFloat32(offset, true);
			offset += 4;
			entries.push({ name, end });
		}
		if (!entries.length) throw new Error('Sound pack index is empty.');
		const pages = [];
		let pageOffset = oggStart;
		while (pageOffset + 27 <= bytes.length) {
			if (
				bytes[pageOffset] !== 0x4f ||
				bytes[pageOffset + 1] !== 0x67 ||
				bytes[pageOffset + 2] !== 0x67 ||
				bytes[pageOffset + 3] !== 0x53
			) {
				break;
			}
			const granule = Number(view.getBigInt64(pageOffset + 6, true));
			const segments = bytes[pageOffset + 26];
			let dataLength = 0;
			for (let i = 0; i < segments; i++) {
				dataLength += bytes[pageOffset + 27 + i];
			}
			const length = 27 + segments + dataLength;
			pages.push({
				offset: pageOffset,
				length,
				granule,
				headerType: bytes[pageOffset + 5],
			});
			pageOffset += length;
		}
		if (pages.length < 3) throw new Error('Sound pack audio is incomplete.');
		return { bytes, entries, pages, oggStart, audioLength };
	}

	function trimAudioBuffer(ctx, buffer, start, end) {
		const sampleRate = buffer.sampleRate;
		const startSample = Math.max(0, Math.floor(start * sampleRate));
		const endSample = Math.min(
			buffer.length,
			Math.max(startSample + 1, Math.ceil(end * sampleRate))
		);
		const length = endSample - startSample;
		const trimmed = ctx.createBuffer(
			buffer.numberOfChannels,
			length,
			sampleRate
		);
		for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
			trimmed.copyToChannel(
				buffer.getChannelData(channel).subarray(startSample, endSample),
				channel
			);
		}
		return trimmed;
	}

	class SoundPack {
		constructor() {
			this.ctx = null;
			this.master = null;
			this.compressor = null;
			this.buffers = new Map();
			this.loading = new Map();
			this.customFiles = new Map();
			this.customBuffers = new Map();
			this.customReady = false;
			this.customLoading = null;
			this.tetrioSource = null;
			this.tetrioParsed = null;
			this.tetrioBuffers = new Map();
			this.tetrioLoading = new Map();
			this.tetrioReady = false;
			this.tetrioLoadingPromise = null;
			this.settings = this.loadSettings();
			this.suppressed = false;
			this.suppressDepth = 0;
			this.voices = 0;
			this.maxVoices = 24;
			this.categories = new Map();
			this.categoryTokens = new Map();
			this.lastPlayed = new Map();
			this.danger = new Map();
			this.preloaded = false;
			this.listeners = new Set();
			this.initPromise = null;
			this.loadCustomFiles();
			this.loadTetrioSource();
			if (root.addEventListener) {
				root.addEventListener('storage', (event) => {
					if (event.key !== STORAGE_KEY) return;
					this.settings = this.loadSettings();
					this.emitChange();
				});
				const resume = () => {
					this.resume();
				};
				root.addEventListener('pointerdown', resume, { once: true });
				root.addEventListener('keydown', resume, { once: true });
			}
		}

		loadSettings() {
			try {
				const raw = root.localStorage.getItem(STORAGE_KEY);
				if (!raw) return { pack: DEFAULT_PACK, cues: true };
				const parsed = JSON.parse(raw);
				return {
					pack: PACKS[parsed.pack] ? parsed.pack : DEFAULT_PACK,
					cues: parsed.cues !== false,
				};
			} catch (error) {
				return { pack: DEFAULT_PACK, cues: true };
			}
		}

		saveSettings() {
			try {
				root.localStorage.setItem(
					STORAGE_KEY,
					JSON.stringify(this.settings)
				);
			} catch (error) {
				// Storage can be unavailable; the in-memory settings still work.
			}
		}

		getSettings() {
			return { ...this.settings };
		}

		getPack() {
			return this.settings.pack;
		}

		setPack(id) {
			if (!PACKS[id]) return;
			this.settings.pack = id;
			this.saveSettings();
			this.preloaded = false;
			this.emitChange();
			this.resume();
		}

		setCues(enabled) {
			this.settings.cues = !!enabled;
			this.saveSettings();
			this.emitChange();
		}

		listPacks() {
			return Object.values(PACKS).map((pack) => ({
				id: pack.id,
				label: pack.label,
				cues: pack.cues,
			}));
		}

		onChange(listener) {
			if (typeof listener !== 'function') return () => {};
			this.listeners.add(listener);
			return () => this.listeners.delete(listener);
		}

		emitChange() {
			for (const listener of this.listeners) {
				try {
					listener(this.getSettings());
				} catch (error) {
					// A broken listener must not stop the others.
				}
			}
		}

		init() {
			if (this.ctx) return;
			const Ctx = root.AudioContext || root.webkitAudioContext;
			if (!Ctx) return;
			this.ctx = new Ctx();
			this.master = this.ctx.createGain();
			this.master.gain.value = 1;
			this.compressor = this.ctx.createDynamicsCompressor();
			this.compressor.threshold.value = -12;
			this.compressor.knee.value = 20;
			this.compressor.ratio.value = 4;
			this.compressor.attack.value = 0.003;
			this.compressor.release.value = 0.25;
			this.master.connect(this.compressor);
			this.compressor.connect(this.ctx.destination);
		}

		async resume() {
			if (!this.ctx) this.init();
			if (!this.ctx) return;
			if (this.ctx.state === 'suspended') {
				try {
					await this.ctx.resume();
				} catch (error) {
					// The browser may still block audio until a later gesture.
				}
			}
			if (!this.preloaded) {
				this.preloaded = true;
				this.preload();
			}
			if (this.settings.pack === 'custom' && this.customFiles.size) {
				this.loadCustomBuffers();
			}
		}

		async preload() {
			if (!this.ctx) return;
			const common = [
				'Move',
				'Rotate',
				'Hold',
				'HardDrop',
				'SoftDrop',
				'LockDelay',
				'ClearLine',
				'ClearQuad',
				'ClearSpin',
				'ClearB2B',
				'PerfectClear',
				'Combo1',
				'B2B1',
				'Danger',
				'HyperDanger',
				'Spin',
				'SpinEnd',
				'B2BChargeBlast1',
				'B2BChargeBlast2',
				'B2BChargeBlast3',
				'B2BChargeBlast4',
				'GarbageOutMed',
				'GarbageInMed',
				'Counter',
				'Impact',
			];
			const packId = this.settings.pack;
			if (packId === 'tetrio') {
				for (const name of common) await this.loadTetrioBuffer(name);
				return;
			}
			if (packId === 'custom') {
				await this.loadCustomBuffers();
				return;
			}
			const pack = PACKS[packId] || PACKS[DEFAULT_PACK];
			const names = Object.keys(pack.files);
			for (const name of common) {
				if (names.includes(name)) await this.loadAsset(name);
			}
		}

		assetPath(name) {
			const pack = PACKS[this.settings.pack] || PACKS[DEFAULT_PACK];
			if (pack.imported || pack.custom) return null;
			return pack.files[name] || null;
		}

		async loadPath(path) {
			if (!this.ctx || !path) return null;
			if (this.buffers.has(path)) return this.buffers.get(path);
			if (this.loading.has(path)) return this.loading.get(path);
			const promise = fetch(path)
				.then((response) => {
					if (!response.ok) throw new Error(`HTTP ${response.status}`);
					return response.arrayBuffer();
				})
				.then((data) => this.ctx.decodeAudioData(data))
				.then((buffer) => {
					this.buffers.set(path, buffer);
					return buffer;
				})
				.catch(() => null)
				.finally(() => this.loading.delete(path));
			this.loading.set(path, promise);
			return promise;
		}

		async loadAsset(name) {
			return this.loadPath(this.assetPath(name));
		}

		async loadCustomFiles() {
			if (this.customLoading) return this.customLoading;
			this.customLoading = (async () => {
				try {
					const db = await openDb();
					const files = await readAll(db);
					db.close();
					this.customFiles = files;
					this.customReady = true;
					this.emitChange();
				} catch (error) {
					this.customReady = true;
				}
			})();
			return this.customLoading;
		}

		async loadCustomBuffers() {
			if (!this.ctx) return;
			for (const [name, file] of this.customFiles) {
				if (this.customBuffers.has(name)) continue;
				try {
					const data = await file.arrayBuffer();
					const buffer = await this.ctx.decodeAudioData(data);
					this.customBuffers.set(name, buffer);
				} catch (error) {
					// Skip files the browser cannot decode.
				}
			}
		}

		async importFiles(fileList) {
			const files = Array.from(fileList || []);
			const matched = new Map();
			const skipped = [];
			let totalBytes = 0;
			for (const file of files) {
				if (!/\.(wav|ogg|mp3|m4a|aac|flac)$/i.test(file.name)) {
					skipped.push(file.name);
					continue;
				}
				const base = file.name.replace(/\.[^.]+$/, '').toLowerCase();
				const name = resolveAlias(base);
				if (!name) {
					skipped.push(file.name);
					continue;
				}
				if (totalBytes + file.size > MAX_CUSTOM_BYTES) {
					throw new Error('Custom pack is too large (max 20 MB).');
				}
				matched.set(name, file);
				totalBytes += file.size;
			}
			if (!matched.size) {
				throw new Error(
					'No matching sound files found. Name files like move.wav, clear.wav, combo_1.wav or danger.wav.'
				);
			}
			const db = await openDb();
			await writeAll(db, matched);
			db.close();
			this.customFiles = matched;
			this.customBuffers.clear();
			await this.resume();
			await this.loadCustomBuffers();
			this.settings.pack = 'custom';
			this.saveSettings();
			this.preloaded = false;
			this.emitChange();
			return { loaded: matched.size, skipped, totalBytes };
		}

		async clearCustom() {
			try {
				const db = await openDb();
				await clearAll(db);
				db.close();
			} catch (error) {
				// Clearing is best-effort.
			}
			this.customFiles.clear();
			this.customBuffers.clear();
			if (this.settings.pack === 'custom') {
				this.settings.pack = DEFAULT_PACK;
				this.saveSettings();
			}
			this.emitChange();
		}

		getCustomStatus() {
			let bytes = 0;
			for (const file of this.customFiles.values()) {
				bytes += file.size || 0;
			}
			return {
				count: this.customFiles.size,
				bytes,
				names: [...this.customFiles.keys()],
			};
		}

		async loadTetrioSource() {
			if (this.tetrioLoadingPromise) return this.tetrioLoadingPromise;
			this.tetrioLoadingPromise = (async () => {
				try {
					const db = await openDb();
					const record = await readOne(db, TETRIO_STORE, 'source');
					db.close();
					if (record?.blob) {
						const buffer = await record.blob.arrayBuffer();
						this.tetrioSource = buffer;
						this.tetrioParsed = parseRsd(buffer);
						this.tetrioReady = true;
					}
				} catch (error) {
					this.tetrioReady = false;
				}
				if (!this.tetrioReady && this.settings.pack === 'tetrio') {
					this.settings.pack = DEFAULT_PACK;
					this.saveSettings();
				}
				if (this.tetrioReady && this.settings.pack === 'tetrio' && this.ctx) {
					this.preloaded = false;
					this.preload();
				}
				this.emitChange();
			})();
			return this.tetrioLoadingPromise;
		}

		async importRsd(file) {
			if (!file) throw new Error('Choose a TETR.IO sound pack file.');
			if (file.size > MAX_TETRIO_BYTES) {
				throw new Error('Sound pack is too large (max 32 MB).');
			}
			const buffer = await file.arrayBuffer();
			const parsed = parseRsd(buffer);
			const db = await openDb();
			await writeOne(db, TETRIO_STORE, 'source', {
				blob: new Blob([buffer], { type: 'application/rsd+xml' }),
				name: file.name,
				size: file.size,
				importedAt: Date.now(),
			});
			db.close();
			this.tetrioSource = buffer;
			this.tetrioParsed = parsed;
			this.tetrioBuffers.clear();
			this.tetrioLoading.clear();
			this.tetrioReady = true;
			this.settings.pack = 'tetrio';
			this.saveSettings();
			this.preloaded = false;
			this.emitChange();
			await this.resume();
			return { cues: parsed.entries.length, bytes: file.size };
		}

		async clearTetrio() {
			try {
				const db = await openDb();
				await clearStore(db, TETRIO_STORE);
				db.close();
			} catch (error) {
				// Clearing is best-effort.
			}
			this.tetrioSource = null;
			this.tetrioParsed = null;
			this.tetrioBuffers.clear();
			this.tetrioLoading.clear();
			this.tetrioReady = false;
			if (this.settings.pack === 'tetrio') {
				this.settings.pack = DEFAULT_PACK;
				this.saveSettings();
			}
			this.emitChange();
		}

		getTetrioStatus() {
			return {
				loaded: this.tetrioReady,
				bytes: this.tetrioSource?.byteLength || 0,
				cues: this.tetrioParsed?.entries.length || 0,
			};
		}

		async loadTetrioBuffer(name) {
			if (!this.tetrioReady || !this.tetrioParsed) return null;
			if (this.tetrioBuffers.has(name)) return this.tetrioBuffers.get(name);
			if (this.tetrioLoading.has(name)) return this.tetrioLoading.get(name);
			const promise = (async () => {
				if (!this.ctx) this.init();
				if (!this.ctx) return null;
				const cue = TETRIO_CUES[name];
				if (!cue) return null;
				const parsed = this.tetrioParsed;
				const index = parsed.entries.findIndex((entry) => entry.name === cue);
				if (index < 0) return null;
				const start = index === 0 ? 0 : parsed.entries[index - 1].end;
				const end = parsed.entries[index].end;
				const audioPages = parsed.pages.slice(2);
				let first = audioPages.findIndex(
					(page) => page.granule > start * 48000
				);
				if (first < 0) first = audioPages.length - 1;
				first = Math.max(0, first - 1);
				while (first > 0 && (audioPages[first].headerType & 1)) first--;
				if (first > 0) first--;
				let last = audioPages.findIndex(
					(page) => page.granule >= end * 48000
				);
				if (last < 0) last = audioPages.length - 1;
				const segmentStart =
					first === 0 ? 0 : audioPages[first - 1].granule / 48000;
				const parts = [
					parsed.bytes.subarray(
						parsed.pages[0].offset,
						parsed.pages[0].offset + parsed.pages[0].length
					),
					parsed.bytes.subarray(
						parsed.pages[1].offset,
						parsed.pages[1].offset + parsed.pages[1].length
					),
				];
				for (let i = first; i <= last; i++) {
					parts.push(
						parsed.bytes.subarray(
							audioPages[i].offset,
							audioPages[i].offset + audioPages[i].length
						)
					);
				}
				const blob = new Blob(parts, { type: 'audio/ogg' });
				let decoded;
				try {
					decoded = await this.ctx.decodeAudioData(await blob.arrayBuffer());
				} catch (error) {
					// Some browsers reject a partial Ogg stream. Fall back to
					// decoding the whole pack once and slicing the cue out.
					const whole = new Blob(
						[parsed.bytes.subarray(parsed.oggStart)],
						{ type: 'audio/ogg' }
					);
					decoded = await this.ctx.decodeAudioData(await whole.arrayBuffer());
					const buffer = trimAudioBuffer(this.ctx, decoded, start, end);
					this.tetrioBuffers.set(name, buffer);
					return buffer;
				}
				const buffer = trimAudioBuffer(
					this.ctx,
					decoded,
					Math.max(0, start - segmentStart),
					Math.max(0, end - segmentStart)
				);
				this.tetrioBuffers.set(name, buffer);
				return buffer;
			})()
				.catch(() => null)
				.finally(() => this.tetrioLoading.delete(name));
			this.tetrioLoading.set(name, promise);
			return promise;
		}

		canPlay() {
			return (
				!!this.ctx &&
				!this.suppressed &&
				this.voices < this.maxVoices
			);
		}

		stopCategory(category) {
			const source = this.categories.get(category);
			if (!source) return;
			this.categories.delete(category);
			try {
				source.stop();
			} catch (error) {
				// The source may already have ended.
			}
		}

		playBuffer(buffer, options = {}) {
			if (!this.canPlay()) return;
			const category = options.category || null;
			if (category) this.stopCategory(category);
			const source = this.ctx.createBufferSource();
			source.buffer = buffer;
			source.playbackRate.value = Math.max(
				0.5,
				Math.min(2, Number(options.rate) || 1)
			);
			const gain = this.ctx.createGain();
			const volume = Math.max(
				0,
				Math.min(2, Number(options.volume ?? 1))
			);
			if (volume <= 0) return;
			gain.gain.value = volume;
			source.connect(gain);
			const panner = this.ctx.createStereoPanner
				? this.ctx.createStereoPanner()
				: null;
			if (panner) {
				panner.pan.value = Math.max(
					-1,
					Math.min(1, Number(options.pan) || 0)
				);
				gain.connect(panner);
				panner.connect(this.master);
			} else {
				gain.connect(this.master);
			}
			const start = this.ctx.currentTime + (Number(options.startDelay) || 0);
			source.start(start);
			this.voices += 1;
			if (category) this.categories.set(category, source);
			source.onended = () => {
				this.voices = Math.max(0, this.voices - 1);
				if (category && this.categories.get(category) === source) {
					this.categories.delete(category);
				}
				try {
					source.disconnect();
					gain.disconnect();
					if (panner) panner.disconnect();
				} catch (error) {
					// Already disconnected.
				}
			};
		}

		play(name, options = {}) {
			if (!this.ctx) {
				this.init();
				if (!this.ctx) return;
			}
			if (this.ctx.state === 'suspended') {
				this.ctx.resume().catch(() => {});
			}
			const now = performance.now();
			const key = `${name}:${options.category || ''}`;
			const last = this.lastPlayed.get(key) || 0;
			if (now - last < 12) return;
			this.lastPlayed.set(key, now);

			const category = options.category || null;
			const token = category
				? (this.categoryTokens.get(category) || 0) + 1
				: 0;
			if (category) this.categoryTokens.set(category, token);

			const playLoaded = (buffer) => {
				if (!buffer) return;
				if (category && this.categoryTokens.get(category) !== token) {
					return;
				}
				this.playBuffer(buffer, options);
			};

			const packId = this.settings.pack;
			if (packId === 'tetrio') {
				const buffer = this.tetrioBuffers.get(name);
				if (buffer) {
					playLoaded(buffer);
					return;
				}
				this.loadTetrioBuffer(name).then((loaded) => {
					if (loaded) {
						playLoaded(loaded);
						return;
					}
					const fallback = PACKS[DEFAULT_PACK].files[name];
					if (fallback) this.loadPath(fallback).then(playLoaded);
				});
				return;
			}
			if (packId === 'custom') {
				const buffer = this.customBuffers.get(name);
				if (buffer) {
					playLoaded(buffer);
					return;
				}
				const fallback = PACKS[DEFAULT_PACK].files[name];
				if (fallback) this.loadPath(fallback).then(playLoaded);
				return;
			}
			const path = this.assetPath(name);
			if (!path) return;
			const buffer = this.buffers.get(path);
			if (buffer) {
				playLoaded(buffer);
				return;
			}
			this.loadPath(path).then(playLoaded);
		}

		playCue(name, options = {}) {
			if (!this.settings.cues) return;
			const pack = PACKS[this.settings.pack] || PACKS[DEFAULT_PACK];
			if (!pack.cues) return;
			this.play(name, {
				...options,
				category: options.category || 'cue',
			});
		}

		playDanger(key, level, options = {}) {
			const now = performance.now();
			const last = this.danger.get(key) || 0;
			if (now - last < 3000) return;
			this.danger.set(key, now);
			this.playCue(level === 'hyper' ? 'HyperDanger' : 'Danger', {
				...options,
				category: 'danger',
			});
		}

		setSuppressed(value) {
			if (value) {
				this.suppressDepth = (this.suppressDepth || 0) + 1;
			} else {
				this.suppressDepth = Math.max(
					0,
					(this.suppressDepth || 0) - 1
				);
			}
			this.suppressed = this.suppressDepth > 0;
			if (this.suppressed) {
				for (const category of [...this.categories.keys()]) {
					this.stopCategory(category);
				}
			}
		}
	}

	root.ZZSoundPack = new SoundPack();
})(typeof globalThis !== 'undefined' ? globalThis : this);
