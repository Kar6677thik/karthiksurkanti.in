---
title: Trigrep
order: 6
featured: true
year: '2026'
kind: Indexed regex search for code agents
pitch: Exact regex search over a pinned git snapshot. The index only narrows the set of files; ripgrep reads what is left, so the output is ripgrep's output, byte for byte.
inspiredBy: Cursor's post on fast regex search for agent tools
github: https://github.com/Kar6677thik/trigrep
stack: ['Python', 'ripgrep', 'Trigram and sparse n-gram indexes', 'Git', 'uv']
figures:
  - value: '0'
    label: mismatches with ripgrep across 16 byte-for-byte gates, on both codebases and both index types
  - value: '600 → 112 ms'
    label: median search of Kubernetes (236 MB) with a cold page cache, ripgrep vs. Trigrep
  - value: '3.7×'
    label: how much faster ripgrep still is on CPython (104 MB) with a warm cache
  - value: '15.0%'
    label: size of the trigram index relative to the text of Kubernetes
conditions: Cold runs on a shared 4-vCPU cloud VM, one repetition of 40 queries, so they are descriptive. Warm runs on dedicated Kaggle CPU sessions. The queries are synthetic, drawn evenly from 8 shapes, not a real query log.
---

## The problem

Coding agents run regex searches constantly. ripgrep reads every file on every query, which is fine on a small repository and slow on a large monorepo. An index can shrink the set of files that must be read, but only if it never hides a real match.

Cursor described this design in a post in March 2026 without publishing index sizes, build times or latency. Measuring those honestly is the point of this project.

## The design

- **The index can only rule files out.** A regex becomes a set of trigrams that any match must contain. Files without them are skipped, and the pinned ripgrep reads the rest, so correctness never rests on the index.
- **When it can't help, it steps aside.** Patterns the planner can't narrow run as a full ripgrep scan.
- **Two indexes to compare:** plain trigrams, and sparse n-grams with a covering query.
- **A sealed snapshot.** The search runs over a verified, read-only export of one commit, checked against a record kept outside the index.
- **Standard library only** on the search path, because every query starts a Python process and import time counts.

## What I measured

With a cold page cache, the index pays off (median of 40 queries):

| Codebase | ripgrep | Trigrep, trigram | Disk sectors read, ripgrep vs. Trigrep |
| --- | ---: | ---: | ---: |
| CPython | 144 ms | 93 ms | 231,296 vs. 19,176 |
| Kubernetes | 600 ms | 112 ms | 662,296 vs. 94,624 |

With a warm cache, **ripgrep wins on CPython on all 240 queries**, by a median of 3.70 times. On Kubernetes the two are roughly even: Trigrep wins selective queries and loses broad ones. The reason is a fixed cost of about 175 ms a query to start Python and launch ripgrep. With file access matched, the index alone makes Kubernetes searches 2.6 times faster.

**Sparse n-grams weren't worth it.** They read about a third of the posting data, but cost 7 to 13 times the index size and 5 to 7 times the build time, for 0 to 8% on a warm query.

**A measurement error, found and fixed.** The first full pass timed each launch with a wait that polls in sleeps of up to 50 ms, which rounded every sample up. I fixed it, measured everything again, and kept the bad runs with a note.

## Try it

```sh
git clone https://github.com/Kar6677thik/trigrep && cd trigrep
make setup
make corpora
make index CORPUS=cpython
uv run trigrep search --index indexes/cpython -F 'PyErr_SetString'
```
