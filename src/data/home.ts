// Words for the home page and /run.
//
// Personal details follow CLAUDE.md, Rule 2: only what the owner has approved
// appears here. Phone number, email address, LinkedIn profile, college name and
// grades stay off the site. The internship is under NDA: its bullets are the
// resume's, word for word, and nothing is added to them. Home-server details
// stay at the level Rule 1 allows.

export const home = {
	intro: {
		lede: 'Backend, platform and AI-infrastructure engineer, looking for SDE roles. Final-year B.Tech in Computer Science and Engineering (AI & ML) in Hyderabad, graduating April 2027.',
		about:
			'Most projects start from a system a real company wrote about. I rebuild it at a scale I can run on a laptop or a free Kaggle GPU, measure where the simple version fails, then measure the fix, with the conditions written down. Where a number missed its target, the case study says so.',
	},

	experience: [
		{
			org: 'ABB GISPL, AI Centre',
			role: 'AI Developer Intern',
			period: 'Jul 2026 – Oct 2026',
			bullets: [
				'Owned the critical path of a greenfield Alarm Intelligence platform in a cross-functional team, from development and component integration to deployment, helping industrial operators triage and prioritize alarms per alarm-management standards.',
				"Built the data pipeline that brings live data from Azure Data Explorer (ADX) into the backend, and implemented the platform's backend API endpoints and their business logic in C#/.NET with unit and integration tests.",
				'Integrated the pipeline, backend services and Angular front end into one working system; containerized it with Docker and deployed it to Kubernetes on Microsoft Azure through Azure Pipelines and kubectl over Bastion (details under NDA).',
			],
		},
	],

	achievements: [
		{
			title: 'Winner, ABB Accelerator Student Hackathon 2026',
			detail: '1st of 1,600+ teams and 14,000+ registrants, with ConfidenceOS (team of 3).',
			links: [{ text: "ABB's announcement", href: 'https://www.linkedin.com/feed/update/urn:li:activity:7485876873726521344/' }],
		},
		{
			title: 'Runner-up, TechSprint Hackathon 2026',
			detail: 'Organised by GDG and TensorFlow User Group, with Veritas, a multi-agent paper-audit pipeline.',
			links: [],
		},
		{
			title: 'Open-source pull requests, under review',
			detail: 'Apache Airflow: a Spark-on-Kubernetes XCom fix. Manim: Text and Table fixes.',
			links: [
				{ text: 'Airflow #78345', href: 'https://github.com/apache/airflow/pull/78345' },
				{ text: 'Manim #5209', href: 'https://github.com/ManimCommunity/manim/pull/5209' },
				{ text: 'Manim #5210', href: 'https://github.com/ManimCommunity/manim/pull/5210' },
			],
		},
	],

	// Smaller projects. Ones with a case study link to it; the rest to their repository.
	other: [
		{
			name: 'NoiseCut',
			what: 'Real-time alerting on a Kafka-compatible stream: 1,110 notifications down to 2 for the same 8 incidents.',
			href: '/work/noisecut/',
		},
		{
			name: 'Flux',
			what: "A multi-tenant API gateway whose rate limits hold across instances, and which keeps taking payments when Redis is down.",
			href: '/work/flux/',
		},
		{
			name: 'Faultline',
			what: "Tests whether a backend's business rules survive retries, faults and restarts, judged by the database's real state.",
			href: '/work/faultline/',
		},
		{
			name: 'Kiln',
			what: 'A pre-fork job server in Python, built from scratch; each milestone recreates and fixes a real production incident.',
			href: 'https://github.com/Kar6677thik/Kiln',
		},
		{
			name: 'Sift',
			what: 'Two-stage neural product search: a two-tower retriever and a reranker serving engine. Work in progress, no results yet.',
			href: 'https://github.com/Kar6677thik/sift',
		},
		{
			name: 'Hey Ann',
			what: 'A personal Kanban board that Claude and ChatGPT run through MCP: brain dumps become cards, and the day gets planned.',
			href: 'https://github.com/Kar6677thik/Hey_Ann',
		},
	],

	// The comparison on the home page: p95 time to first token on multi-turn ShareGPT chat,
	// medians of 3 repetitions, quoted from Cachet's README (session 3 table).
	compare: {
		loads: ['0.5×', '0.8×', '1.1×'],
		baselines: {
			'round-robin': { name: 'Round-robin', ms: ['684', '1,312', '3,206'] },
			'least-requests': { name: 'Least-requests', ms: ['569', '787', '893'] },
		},
		cachet: ['415', '575', '631'],
		vsRoundRobin: ['−39.3%', '−56.2%', '−80.3%'],
	},

	footer: {
		note: 'Looking for backend, platform and AI-infrastructure SDE roles. Graduating April 2027.',
	},

	links: [
		{ name: 'GitHub', href: 'https://github.com/Kar6677thik', note: 'all the public code' },
		{ name: 'Handbook', href: 'https://book.karthiksurkanti.in/', note: 'how the home server is run' },
		{ name: 'What I run', href: '/run/', note: 'the apps on it' },
	],

	// /run. The server is being reinstalled, so these are described, not claimed live.
	running: [
		{
			id: 'orbit',
			name: 'Orbit',
			short: 'cluster console',
			what: 'A private console for the home cluster, and the app catalog that turns a reviewed spec into a hardened deployment. It can read the cluster but never change it; releases happen from my laptop with short-lived, single-app credentials.',
			stack: 'ASP.NET Core, Angular',
			reach: 'private',
		},
		{
			id: 'identity',
			name: 'Identity',
			short: 'OAuth for my MCPs',
			what: 'My own OAuth 2.1 server, built to replace Auth0. It signs Claude and ChatGPT in to my MCP servers. The protocol endpoints are public; the sign-in page only exists on my private network, so nobody else can sign in even with my password.',
			stack: '.NET, OpenIddict',
			reach: 'public protocol, private sign-in',
		},
		{
			id: 'slate',
			name: 'Slate',
			short: 'Markdown library',
			what: 'A personal Markdown library: files are the source of truth, with Git history and sync, full-text search, Windows and Android clients, and an MCP server so Claude can read and write my notes.',
			stack: '.NET, MAUI, Lucene',
			reach: 'web and MCP public, API private',
		},
		{
			id: 'sprawl',
			name: 'Sprawl',
			short: 'infinite canvas',
			what: 'One infinite canvas per topic that keeps growing over time. Claude adds most of the content through MCP, and every change goes into a log I can revert.',
			stack: '.NET, React Flow, SQLite',
			reach: 'MCP public, canvas private',
		},
		{
			id: 'socrates',
			name: 'Socrates',
			short: 'spaced-repetition quiz',
			what: 'A quiz platform with spaced repetition (FSRS) where Claude or ChatGPT writes questions, grades my answers and targets my weak spots. Agent-written questions start as drafts I approve, and agent changes can be undone.',
			stack: 'TypeScript, Hono, SQLite',
			reach: 'MCP public, app private',
		},
		{
			id: 'hey-ann',
			name: 'Hey Ann',
			short: 'Kanban run by Claude',
			what: 'A personal Kanban board that Claude and ChatGPT run for me: "Hey Ann, …" turns a brain dump into cards, plans the day and writes summaries. Finishing cards earns screen time on my phone.',
			stack: 'TypeScript, React, Android',
			reach: 'MCP public, board private',
		},
	],
};
