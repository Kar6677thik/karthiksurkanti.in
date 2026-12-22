// The dots. One canvas, 1,110 dots (the notification count from NoiseCut's alert
// storm), carried down the page. Each [data-scene] says how they stand in its
// "a" state (the simple version) and its "b" state (the fix). Counts come from
// src/data/scenes.ts; this file only decides where the dots go.

const N = 1110;
const TAU = Math.PI * 2;

type Side = 'a' | 'b';
type Point = { x: number; y: number; r: number; c?: 0 | 1; out?: boolean };
type Box = { x: number; y: number; w: number; h: number };
type Scene = {
	el: HTMLElement;
	pin: HTMLElement;
	arena: HTMLElement;
	kind: string;
	a: number;
	b: number;
	side: Side;
	auto: Side;
	colors: [number[], number[]];
	box: Box;
	cache: Partial<Record<Side, Point[]>>;
};

const canvas = document.querySelector<HTMLCanvasElement>('#dots');
const ctx = canvas?.getContext('2d');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
// A fixed pseudo-random value per dot, so layouts never shuffle between frames.
const rand = (i: number, salt = 0) => {
	const s = Math.sin((i + 1) * 127.1 + salt * 311.7) * 43758.5453;
	return s - Math.floor(s);
};

// ---- Layouts (coordinates are relative to the arena) ----------------------

function grid(n: number, w: number, h: number, fill = 0.4): Point[] {
	let s = Math.sqrt((w * h) / n);
	while (Math.floor(w / s) * Math.floor(h / s) < n) s *= 0.985;
	const cols = Math.floor(w / s);
	const rows = Math.ceil(n / cols);
	const ox = (w - cols * s) / 2;
	const oy = (h - rows * s) / 2;
	return Array.from({ length: n }, (_, i) => ({
		x: ox + ((i % cols) + 0.5) * s,
		y: oy + (Math.floor(i / cols) + 0.5) * s,
		r: s * fill,
	}));
}

/** The same grid, walked back and forth so neighbours in the list touch: a queue. */
function snake(n: number, w: number, h: number): Point[] {
	const g = grid(n, w, h, 0.42);
	const cols = g.findIndex((p) => p.y !== g[0].y);
	if (cols < 1) return g;
	return g.map((p, i) => {
		const row = Math.floor(i / cols);
		if (row % 2 === 0) return p;
		return { ...p, x: g[cols - 1 - (i % cols)].x };
	});
}

/** The name as dots: letters are drawn off screen and sampled on a grid. */
function letters(lines: string[], w: number, h: number): Point[] {
	const c = document.createElement('canvas');
	c.width = Math.ceil(w);
	c.height = Math.ceil(h);
	const g = c.getContext('2d', { willReadFrequently: true })!;
	const gap = 0.05;
	let lineH = h / (lines.length + gap * (lines.length - 1));
	// Letters may be squeezed to fit, but never past a poster's condensed face.
	g.font = '900 100px "Archivo", sans-serif';
	const longest = Math.max(...lines.map((l) => g.measureText(l).width / 100));
	lineH = Math.min(lineH, (w / (longest * 0.42)) * 0.7);
	const top = h - lineH * (lines.length + gap * (lines.length - 1));
	const size = lineH / 0.7;
	g.textBaseline = 'alphabetic';
	lines.forEach((line, i) => {
		g.save();
		g.font = `900 ${size}px "Archivo", sans-serif`;
		const m = g.measureText(line);
		const width = m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
		g.translate(0, top + lineH * (i + 1) + lineH * gap * i);
		g.scale(w / width, 1);
		g.fillText(line, m.actualBoundingBoxLeft, 0);
		g.restore();
	});
	const data = g.getImageData(0, 0, c.width, c.height).data;
	const sample = (s: number) => {
		const pts: Point[] = [];
		const cols = Math.floor(w / s);
		const ox = (w - (cols - 1) * s) / 2;
		for (let y = s / 2; y < h; y += s) {
			for (let k = 0; k < cols; k++) {
				const x = ox + k * s;
				if (data[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3] > 110) pts.push({ x, y, r: s * 0.46 });
			}
		}
		return pts;
	};
	let lo = 1.5;
	let hi = Math.max(8, w / 20);
	for (let i = 0; i < 18; i++) {
		const mid = (lo + hi) / 2;
		if (sample(mid).length > N) lo = mid;
		else hi = mid;
	}
	return sample(hi);
}

/** Where the letters land when they give way: straight down, then spilling sideways. */
function heap(from: Point[], w: number, h: number): Point[] {
	const r = from[0]?.r ?? 4;
	const d = r * 2.02;
	const cols = Math.max(4, Math.floor(w / d));
	const height = new Array<number>(cols).fill(0);
	const order = from.map((_, i) => i).sort((i, j) => from[j].y - from[i].y);
	const pts: Point[] = new Array(from.length);
	for (const i of order) {
		let k = Math.min(cols - 1, Math.max(0, Math.floor((from[i].x / w) * cols)));
		for (let step = 0; step < 60; step++) {
			const left = k > 0 ? height[k - 1] : Infinity;
			const right = k < cols - 1 ? height[k + 1] : Infinity;
			if (Math.min(left, right) < height[k] - 1) k += left < right || (left === right && rand(i) < 0.5) ? -1 : 1;
			else break;
		}
		pts[i] = { x: (k + 0.5) * (w / cols) + (rand(i, 2) - 0.5) * r * 0.5, y: h - r - height[k] * d * 0.94, r };
		height[k]++;
	}
	return pts;
}

/** A spread-out subset: which of `n` dots are among the `keep` that stay. */
function stays(n: number, keep: number): boolean[] {
	const order = Array.from({ length: n }, (_, i) => i).sort((i, j) => rand(i, 7) - rand(j, 7));
	const s = new Array<boolean>(n).fill(false);
	for (let i = 0; i < keep; i++) s[order[i]] = true;
	return s;
}

const RINGS = [9, 9, 10, 10]; // everyday tools per app: Slate, Socrates, Sprawl, Hey Ann

function layout(s: Scene, side: Side): Point[] {
	const { w, h } = s.box;
	const n = side === 'a' ? s.a : s.b;
	switch (s.kind) {
		case 'name': {
			const word = s.cache.b ?? letters((s.el.dataset.lines ?? '').split('|'), w, h);
			return side === 'b' ? word : heap(word, w, h).map((p) => ({ ...p, fall: true }) as Point);
		}
		case 'queue':
			return snake(s.a, w, h).slice(0, n);
		case 'orbit': {
			if (side === 'a') {
				const step = Math.min(w, h) / 2 / Math.sqrt(s.a + 2);
				return Array.from({ length: n }, (_, i) => {
					const d = step * Math.sqrt(i + 0.6);
					return { x: w / 2 + d * Math.cos(i * 2.39996), y: h / 2 + d * Math.sin(i * 2.39996), r: step * 0.86 };
				});
			}
			const max = Math.min(w, h) / 2;
			const r = max * 0.066;
			const pts: Point[] = [];
			for (let i = 0; i < n - 38; i++) {
				const t = (i / (n - 38)) * TAU;
				pts.push({ x: w / 2 + Math.cos(t) * r * 1.3, y: h / 2 + Math.sin(t) * r * 1.3, r, c: 1 });
			}
			RINGS.forEach((count, ring) => {
				const d = max * (0.36 + ring * 0.19);
				for (let i = 0; i < count; i++) {
					const t = (i / count) * TAU + ring * 0.7;
					pts.push({ x: w / 2 + Math.cos(t) * d, y: h / 2 + Math.sin(t) * d, r });
				}
			});
			return pts;
		}
		case 'crowd': {
			// 500 people and 100 attackers in one grid; every sixth dot is an attacker.
			const signedOut = n;
			let person = 0;
			return grid(600, w, h).map((p, i) => {
				if (i % 6 === 3) return { ...p, c: 1, out: true };
				return { ...p, out: person++ < signedOut };
			});
		}
		case 'counters': {
			const keep = stays(1000, n);
			return grid(1000, w, h).map((p, i) => ({ ...p, out: !keep[i] }));
		}
		case 'stream':
			return grid(n, w, h, 0.36);
		case 'reads': {
			const keep = stays(s.a, n);
			return grid(s.a, w, h, 0.42).map((p, i) => (keep[i] ? p : { ...p, r: p.r * 0.2 }));
		}
		case 'storm': {
			if (side === 'a') return grid(n, w, h, 0.44);
			const wide = w > h;
			const r = wide ? Math.min(w / 4.2, h / 2.05) : Math.min(w / 2.05, h / 4.2);
			return Array.from({ length: N }, (_, i) => {
				const k = i % 2 ? 1 : -1;
				return { x: w / 2 + (wide ? k * r * 1.04 : 0), y: h / 2 + (wide ? 0 : k * r * 1.04), r: i < 2 ? r : 0 };
			});
		}
	}
	return [];
}

// ---- The simulation --------------------------------------------------------

if (canvas && ctx) {
	const x = new Float32Array(N);
	const y = new Float32Array(N);
	const vx = new Float32Array(N);
	const vy = new Float32Array(N);
	const r = new Float32Array(N);
	const tint = new Float32Array(N); // 0 main, 1 accent
	const falling = new Uint8Array(N);

	let vw = 0;
	let vh = 0;
	let active: Scene | null = null;
	let since = 0; // when the active scene or its side last changed
	let entered = 0; // when the active scene was entered
	let lastPin = 0;
	let raf = 0;
	let stepped = 0; // when the simulation last moved
	let paused = false;
	let main = [20, 17, 15];
	let accent = [20, 17, 15];
	const mouse = { x: -9999, y: -9999 };

	const scenes: Scene[] = [...document.querySelectorAll<HTMLElement>('[data-scene]')].map((el) => ({
		el,
		pin: el.querySelector<HTMLElement>('[data-pin]') ?? el,
		arena: el.querySelector<HTMLElement>('[data-arena]')!,
		kind: el.dataset.scene!,
		a: Number(el.dataset.a ?? 0),
		b: Number(el.dataset.b ?? 0),
		side: (el.dataset.side as Side) ?? 'a',
		auto: 'a',
		colors: [rgb(el.dataset.dot ?? '#14110f'), rgb(el.dataset.accent ?? el.dataset.dot ?? '#14110f')],
		box: { x: 0, y: 0, w: 1, h: 1 },
		cache: {},
	}));

	const measure = () => {
		vw = document.documentElement.clientWidth;
		vh = window.innerHeight;
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		canvas.width = Math.round(vw * dpr);
		canvas.height = Math.round(canvas.clientHeight * dpr);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		for (const s of scenes) {
			const p = s.pin.getBoundingClientRect();
			const a = s.arena.getBoundingClientRect();
			s.box = { x: a.left, y: a.top - p.top, w: a.width, h: a.height };
			s.cache = {};
		}
	};

	const points = (s: Scene, side: Side) => (s.cache[side] ??= layout(s, side));

	const setSide = (s: Scene, side: Side) => {
		if (s.side === side) return;
		s.side = side;
		s.el.dataset.side = side;
		const input = s.el.querySelector<HTMLInputElement>(`input[value="${side}"]`);
		if (input) input.checked = true;
		if (s === active) since = performance.now();
		wake();
	};

	const choose = () => {
		let next: Scene | null = null;
		for (const s of scenes) {
			const box = s.el.getBoundingClientRect();
			if (box.top < vh * 0.55 && box.bottom > vh * 0.2) next = s;
			// Pinned scenes flip once on the way through; a click on the switch holds until the next crossing.
			if (s.pin !== s.el && box.height > vh * 1.2) {
				const auto: Side = -box.top > (box.height - vh) * 0.42 ? 'b' : 'a';
				if (auto !== s.auto) {
					s.auto = auto;
					setSide(s, auto);
				}
			}
		}
		if (next !== active) {
			active = next;
			since = entered = performance.now();
			if (next) lastPin = next.pin.getBoundingClientRect().top;
		}
	};

	const frame = (now: number) => {
		raf = 0;
		// Motion follows the clock, not the screen: 60 steps a second on any display,
		// catching up by at most five steps when a slow device drops frames.
		const gap = now - stepped;
		if (gap < 15) return wake();
		const steps = Math.min(5, Math.max(1, Math.round(gap / 16.67)));
		stepped = now;
		choose();
		const still = calm.matches;
		const s = active;
		let busy = false;

		if (s) {
			for (let k = 0; k < 3; k++) {
				main[k] += (s.colors[0][k] - main[k]) * (still ? 1 : 0.16);
				accent[k] += (s.colors[1][k] - accent[k]) * (still ? 1 : 0.16);
			}
		}

		const pinTop = s ? s.pin.getBoundingClientRect().top : 0;
		const scrolled = s ? pinTop - lastPin : 0;
		lastPin = pinTop;
		const ox = s ? s.box.x : 0;
		const oy = s ? s.box.y + pinTop : 0;
		const age = now - since;
		// Things that are about to be lost are shown whole first.
		const intro = !still && s && s.side === 'a' && now - entered < 950 && (s.kind === 'crowd' || s.kind === 'counters');
		const pts = s ? points(s, s.side) : [];
		const loops = !still && !paused && s;

		// A queue drains in real time: one dot is 10 ms of waiting.
		let drained = 0;
		let landed = 0;
		if (loops && s.kind === 'queue') {
			const wait = pts.length * 10;
			const t = (age - 900) % (wait + 2100);
			if (age > 900) {
				drained = Math.min(pts.length, t / 10);
				landed = t > wait ? Math.min(1, (t - wait) / 160) : 0;
				if (t > wait + 1500) {
					drained = pts.length * (1 - Math.min(1, (t - wait - 1500) / 450));
					landed = Math.max(0, 1 - (t - wait - 1500) / 200);
				}
			}
			busy = true;
		}
		const streaming = loops && s.kind === 'stream';
		const spin = loops && s.kind === 'orbit' && s.side === 'b' ? age / 1000 : 0;
		const shake = loops && s.kind === 'storm' && s.side === 'a';
		if (streaming || spin || shake) busy = true;

		for (let n = 0; n < N * steps; n++) {
			const i = n % N;
			const p = pts[i];
			let tx = x[i];
			let ty = y[i];
			let tr = 0;
			let c = 0;
			let fall = false;

			if (s && streaming) {
				// Real speed: `a` or `b` dots cross per second, each taking 1.4 s.
				const count = Math.round((s.side === 'a' ? s.a : s.b) * 1.4);
				if (i < count) {
					const phase = (((now / 1400 + i / count) % 1) + 1) % 1;
					// A lattice that closes on itself, so the stream has no seam.
					const lane = ((i * (Math.round(count * 0.309) * 2 + 1)) % count) / count;
					const size = Math.sqrt((s.box.w * s.box.h) / 1084) * 0.34;
					const nx = ox + phase * s.box.w;
					const ny = oy + size + lane * (s.box.h - size * 2);
					const mix = Math.min(1, age / 700);
					const edge = Math.min(1, phase * 12, (1 - phase) * 12);
					x[i] += (nx - x[i]) * (mix >= 1 ? 1 : mix * mix);
					y[i] += (ny - y[i]) * (mix >= 1 ? 1 : mix * 0.3);
					r[i] += (size * edge - r[i]) * (mix >= 1 ? 1 : 0.2);
				} else {
					r[i] *= 0.85;
				}
				tint[i] *= 0.8;
				vx[i] = vy[i] = 0;
				falling[i] = 0;
				continue;
			}

			if (p) {
				tx = ox + p.x;
				ty = oy + p.y;
				tr = p.r;
				c = p.c ?? 0;
				if (p.out && !intro) {
					ty = vh + 80 + rand(i) * 200;
					fall = true;
				}
				if ((p as Point & { fall?: boolean }).fall) fall = true;
				if (s!.kind === 'queue') {
					if (i > pts.length - drained) tr = 0;
					if (i === 0 && landed) {
						const grow = p.r * landed * 1.9;
						tr = p.r + grow;
						tx += grow;
						ty += grow;
						c = 1;
					}
				}
				if (spin && i >= s!.b - 38) {
					let ring = 0;
					let k = i - (s!.b - 38);
					while (k >= RINGS[ring]) k -= RINGS[ring++];
					const t = spin * (0.34 - ring * 0.06) * (ring % 2 ? -1 : 1);
					const dx = p.x - s!.box.w / 2;
					const dy = p.y - s!.box.h / 2;
					tx = ox + s!.box.w / 2 + dx * Math.cos(t) - dy * Math.sin(t);
					ty = oy + s!.box.h / 2 + dx * Math.sin(t) + dy * Math.cos(t);
				}
				if (shake) {
					tx += Math.sin(now / 45 + i * 12.9) * p.r * 0.5;
					ty += Math.cos(now / 38 + i * 78.2) * p.r * 0.5;
				}
			}

			if (still || paused) {
				x[i] = tx;
				y[i] = ty;
				r[i] = tr;
				tint[i] = c;
				vx[i] = vy[i] = 0;
				continue;
			}

			// Stay with the page while it scrolls, so the dots read as printed on it.
			if (n < N && Math.abs(scrolled) < vh) y[i] += scrolled * 0.9;

			if (fall) {
				if (age > rand(i, 3) * 420) {
					if (!falling[i]) {
						falling[i] = 1;
						vx[i] = (rand(i, 4) - 0.5) * 3;
						vy[i] = -rand(i, 5) * 3;
					}
					if (y[i] < ty - 0.5 || vy[i] < 0) {
						vy[i] += 1.15;
						y[i] += vy[i];
						if (y[i] >= ty) {
							y[i] = ty;
							vy[i] = Math.abs(vy[i]) > 5 ? -vy[i] * (0.18 + rand(i, 6) * 0.16) : 0;
						}
						busy = true;
					} else {
						y[i] = ty;
						vy[i] = 0;
					}
					x[i] += (tx - x[i]) * 0.09;
				} else busy = true;
			} else {
				falling[i] = 0;
				const k = 0.028 + rand(i, 1) * 0.034;
				let ax = (tx - x[i]) * k;
				let ay = (ty - y[i]) * k;
				const mx = x[i] - mouse.x;
				const my = y[i] - mouse.y;
				const d2 = mx * mx + my * my;
				if (d2 < 8100 && p) {
					const d = Math.sqrt(d2) + 0.01;
					const push = ((90 - d) / 90) * 5;
					ax += (mx / d) * push;
					ay += (my / d) * push;
				}
				vx[i] = (vx[i] + ax) * 0.76;
				vy[i] = (vy[i] + ay) * 0.76;
				x[i] += vx[i];
				y[i] += vy[i];
				if (Math.abs(vx[i]) + Math.abs(vy[i]) > 0.04) busy = true;
			}
			const dr = tr - r[i];
			r[i] += dr * (s?.kind === 'queue' && age > 900 ? 0.45 : 0.13);
			tint[i] += (c - tint[i]) * 0.14;
			if (Math.abs(dr) > 0.05) busy = true;
		}

		ctx.clearRect(0, 0, vw, canvas.clientHeight);
		// Whatever is missing leaves a mark where it stood, so a loss can be seen.
		if (s && (s.kind === 'crowd' || s.kind === 'counters' || s.kind === 'queue')) {
			const marks = s.kind === 'queue' ? points(s, 'a') : pts;
			for (const which of [0, 1]) {
				ctx.fillStyle = `rgb(${(which ? accent : main).map(Math.round).join()})`;
				ctx.beginPath();
				for (const p of marks) {
					if ((p.c ?? 0) !== which || (s.kind !== 'queue' && !p.out)) continue;
					const m = Math.max(1, p.r * 0.17);
					ctx.moveTo(ox + p.x + m, oy + p.y);
					ctx.arc(ox + p.x, oy + p.y, m, 0, TAU);
				}
				ctx.fill();
			}
		}
		for (const which of [0, 1]) {
			const col = which ? accent : main;
			ctx.fillStyle = `rgb(${col.map(Math.round).join()})`;
			ctx.beginPath();
			for (let i = N - 1; i >= 0; i--) {
				if (r[i] < 0.25 || tint[i] > 0.5 !== !!which || y[i] < -400 || y[i] > vh + 400) continue;
				ctx.moveTo(x[i] + r[i], y[i]);
				ctx.arc(x[i], y[i], r[i], 0, TAU);
			}
			ctx.fill();
		}
		if (busy && !still && !paused) wake();
	};

	const wake = () => {
		if (!raf) raf = requestAnimationFrame(frame);
	};

	const start = () => {
		document.documentElement.classList.add('dots-on'); // first: it shows the switches, which moves the arenas
		measure();
		choose();
		// The first scene starts in place, a little above its marks, and settles.
		const s = active ?? scenes[0];
		const pts = s ? points(s, s.side) : [];
		const top = s ? s.pin.getBoundingClientRect().top + s.box.y : 0;
		for (let i = 0; i < N; i++) {
			const p = pts[i];
			x[i] = p ? s.box.x + p.x : rand(i) * vw;
			y[i] = p ? top + p.y - (calm.matches ? 0 : 30 + rand(i, 8) * 190) : vh * 1.2;
			r[i] = p ? p.r : 0;
			tint[i] = p?.c ?? 0;
		}
		if (s) {
			main = [...s.colors[0]];
			accent = [...s.colors[1]];
		}
		wake();
	};

	document.addEventListener('change', (e) => {
		const input = e.target as HTMLInputElement;
		const s = scenes.find((q) => q.el.contains(input));
		if (s && (input.value === 'a' || input.value === 'b')) {
			s.el.dataset.touched = '';
			setSide(s, input.value);
		}
	});

	const pauses = document.querySelectorAll<HTMLButtonElement>('[data-pause]');
	for (const button of pauses) {
		button.addEventListener('click', () => {
			paused = !paused;
			for (const b of pauses) b.textContent = paused ? 'Play motion' : 'Pause motion';
			since = performance.now();
			wake();
		});
	}

	window.addEventListener('scroll', wake, { passive: true });
	let width = window.innerWidth;
	window.addEventListener('resize', () => {
		// Phones resize the window when the address bar hides; only a new width relays everything.
		if (window.innerWidth === width && Math.abs(window.innerHeight - vh) < 120) return;
		width = window.innerWidth;
		measure();
		wake();
	});
	window.addEventListener(
		'pointermove',
		(e) => {
			if (e.pointerType !== 'mouse') return;
			mouse.x = e.clientX;
			mouse.y = e.clientY;
			wake();
		},
		{ passive: true },
	);
	calm.addEventListener('change', wake);

	document.fonts.load('900 100px "Archivo"').then(start, start);

	// On a case page the scene is not pinned, so it shows the fix by itself once.
	for (const s of scenes) {
		if (s.el.hasAttribute('data-once') && !calm.matches) {
			setTimeout(() => {
				if (!('touched' in s.el.dataset)) setSide(s, 'b');
			}, 3600);
		}
	}
}

export {};
