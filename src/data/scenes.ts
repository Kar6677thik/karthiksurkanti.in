// What the dots act out for each project. Every number is quoted from the project's
// README or results files (CLAUDE.md, Rule 3); `unit` says what one dot stands for,
// and `a`/`b` are the resulting dot counts.
export interface Scene {
	kind: 'queue' | 'orbit' | 'crowd' | 'counters' | 'stream' | 'reads' | 'storm';
	say: string;
	/** Where the case-study page and the home page draw this project. */
	field: string;
	ink: string;
	dot: string;
	accent?: string;
	a: number;
	b: number;
	unit: string;
	note: string;
	/** `wide` is the width of the numeral, 62 (narrow) to 125 (wide): bigger number, wider type. */
	before: { name: string; value: string; label: string; wide: number };
	after: { name: string; value: string; label: string; wide: number };
}

export const scenes: Record<string, Scene> = {
	cachet: {
		kind: 'queue',
		say: 'A load balancer for LLMs. It sends each request to the replica most likely to already hold its prompt in cache.',
		field: '#c5d2ff',
		ink: '#14110f',
		dot: '#14110f',
		accent: '#f0401c',
		a: 321, // 3,206 ms at 10 ms a dot
		b: 63, // 631 ms
		unit: 'One dot is 10 ms of waiting. The queue drains in real time.',
		note: 'Real ShareGPT chat at 1.1× saturation, three vLLM replicas on a Kaggle 2× T4. Against least-requests, a stronger baseline, the cut is 27–29%.',
		before: { name: 'Round-robin', value: '3,206 ms', label: 'p95 wait for the first token', wide: 118 },
		after: { name: 'Cachet', value: '631 ms', label: 'p95 wait for the first token', wide: 70 },
	},
	orbit: {
		kind: 'orbit',
		say: 'My own small cloud: a k3s platform, an OAuth 2.1 server, and one gateway that lets an AI use four of my apps behind one sign-in.',
		field: '#0d3b2c',
		ink: '#ffffff',
		dot: '#ffb0cf',
		accent: '#ffffff',
		a: 113,
		b: 41,
		unit: 'One dot is one tool the model has to read about.',
		note: 'The first tool picked was right on 29 of 30 tasks either way, at 39% of the size. One run per task, and the short list was adjusted on those same tasks.',
		before: { name: 'Every tool', value: '113', label: 'tools in the model’s context', wide: 118 },
		after: { name: 'Orbit Hub', value: '41', label: 'tools in the model’s context, the rest on request', wide: 80 },
	},
	threatlock: {
		kind: 'crowd',
		say: 'Spots a stolen session and signs the attacker out within about 200 ms. The hard part is leaving everyone else alone.',
		field: '#ffc61a',
		ink: '#14110f',
		dot: '#14110f',
		accent: '#d92a0f',
		a: 499,
		b: 0,
		unit: 'Black dots are people on a company VPN. Red dots are attackers, and they go either way.',
		note: 'A replay of 500 VPN users and 100 attacks. All 100 attacks are caught both ways; the fix is trusting an organisation’s own networks.',
		before: { name: 'Travel rule alone', value: '499', label: 'of 500 innocent people signed out', wide: 112 },
		after: { name: 'With a trust list', value: '0', label: 'of 500 innocent people signed out', wide: 125 },
	},
	countershift: {
		kind: 'counters',
		say: 'Counts payments for fraud rules without losing any, then moves itself from PostgreSQL to Redis while traffic keeps flowing.',
		field: '#2230d6',
		ink: '#ffffff',
		dot: '#ffffff',
		a: 21, // 1,050 kept at 50 a dot
		b: 1000, // 50,000 kept
		unit: 'One dot is 50 increments. The ones that fall are lost.',
		note: '50 writers, 1,000 increments each. The live migration then served 371,832 requests at 600 a second with 0 failed.',
		before: { name: 'Read, add, write', value: '1,050', label: 'of 50,000 concurrent increments kept', wide: 72 },
		after: { name: 'Atomic upsert', value: '50,000', label: 'of 50,000 concurrent increments kept', wide: 116 },
	},
	sift: {
		kind: 'stream',
		say: 'Search over 482,105 Amazon products in two steps: find a few hundred candidates cheaply, then rerank the top 50 with a slower, better model.',
		field: '#ffb0cf',
		ink: '#4a0524',
		dot: '#8c0f46',
		a: 186,
		b: 774,
		unit: 'One dot is one product being scored, at its real speed.',
		note: 'MiniLM-L6 on one T4 GPU, optimisations added one at a time: 4.17× in all, with no significant change in ranking quality.',
		before: { name: 'Naive engine', value: '186 /s', label: 'query and product pairs reranked', wide: 78 },
		after: { name: 'Full stack', value: '774 /s', label: 'query and product pairs reranked', wide: 118 },
	},
	trigrep: {
		kind: 'reads',
		say: 'Regex search for code agents. An index rules out files that can’t match, and the output stays byte for byte what ripgrep prints.',
		field: '#8fe0bd',
		ink: '#14110f',
		dot: '#14110f',
		a: 662, // 662,296 sectors
		b: 95, // 94,624 sectors
		unit: 'One dot is about 1,000 disk sectors read. Small dots are skipped.',
		note: 'Median of 40 queries on Kubernetes with a cold cache. With a warm cache ripgrep still wins on CPython, by about 3.7 times.',
		before: { name: 'ripgrep', value: '600 ms', label: 'to search Kubernetes', wide: 114 },
		after: { name: 'Trigrep', value: '112 ms', label: 'to search Kubernetes', wide: 74 },
	},
	noisecut: {
		kind: 'storm',
		say: 'Watches a stream of food orders, catches the real incidents, and says each one once.',
		field: '#14110f',
		ink: '#ffffff',
		dot: '#ff5a36',
		a: 1110,
		b: 2,
		unit: 'One dot is one notification.',
		note: 'The same 8 incidents over the same 125 seconds, and both versions caught all 8.',
		before: { name: 'Naive alerts', value: '1,110', label: 'notifications for 8 incidents', wide: 112 },
		after: { name: 'NoiseCut', value: '2', label: 'notifications for 8 incidents', wide: 125 },
	},
};
