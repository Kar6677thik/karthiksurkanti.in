---
title: Sift
order: 5
featured: true
year: '2026'
kind: Two-stage neural product search
pitch: Product search in two steps, a cheap retriever and an expensive reranker, built to measure which engineering choices matter. Every quality claim carries a paired significance test.
inspiredBy: Airbnb's embedding-based retrieval and LinkedIn's reranker serving engine
github: https://github.com/Kar6677thik/sift
stack: ['Python 3.12', 'PyTorch', 'FAISS', 'BM25', 'ONNX Runtime', 'FastAPI', 'Kubernetes', 'Grafana']
figures:
  - value: '4.17×'
    label: reranker throughput over a naive engine on a T4, with no significant quality change
  - value: '2.77×'
    label: faster by cutting each item to its first 48 words, with no significant loss
  - value: '+0.0221'
    label: NDCG at 10 for hybrid retrieval over dense retrieval alone (0.3582 vs. 0.3361)
  - value: '0.9666'
    label: recall at 10 from the HNSW index at 3,767 queries a second on CPU
conditions: Kaggle sessions with one T4 GPU and 4 vCPUs, on the English subset of Amazon's ESCI dataset (482,105 products, 8,956 test queries for retrieval). The numbers are relative speedups and quality differences on this hardware, not production absolutes.
---

## The problem

Product search has to narrow hundreds of thousands of items to a handful in tens of milliseconds. Production systems split the work into a cheap first stage and an expensive reranker, and most of the engineering goes into making each stage cheap enough. Sift rebuilds that pipeline at small scale and measures which pieces matter, following papers published by Airbnb and LinkedIn.

## The design

- **Two ways to find candidates.** A two-tower embedding model with an approximate nearest-neighbour index, and BM25. Hybrid mode merges the two lists with reciprocal rank fusion.
- **One slow, careful judge.** A cross-encoder reranks the top 50.
- **A deadline for every stage.** If the reranker is late, results come back in first-stage order. If the vector index is down, BM25 answers alone. Each response lists what was skipped.
- **Every optimisation is a switch.** Serving fixes, negative-sampling strategies and index types are pluggable, so each can be measured on its own.
- **Fair comparisons.** Paired differences with bootstrap 95% confidence intervals and Holm-corrected significance, with every number traced to raw data, a commit, a seed and a hardware manifest.

## What I measured

Reranker serving, each optimisation added on top of the last (MiniLM-L6 on a T4):

| Engine | Pairs/s | vs. naive |
| --- | ---: | ---: |
| Naive | 186 | 1.00× |
| + batched forward | 343 | 1.85× |
| + batch tokenisation | 348 | 1.87× |
| + micro-batching across requests | 320 | 1.73× |
| + length buckets | 368 | 1.98× |
| + `gc.freeze` | 369 | 1.99× |
| + fp16 | 774 | 4.17× |

Micro-batching alone cost throughput until length buckets turned it into a gain, and `gc.freeze` did nothing here: the long garbage-collection stalls LinkedIn reported never appeared in these runs.

Shrinking the input beat shrinking the model:

| Reranker | Pairs/s | NDCG at 10 change |
| --- | ---: | ---: |
| MiniLM-L6, full text | 838 | reference |
| MiniLM-L6, first 48 words | 2,325 (2.77×) | −0.0046, not significant |
| MiniLM-L2, a smaller model | 1,012 (1.21×) | −0.0153, significant |

**What didn't work.** Training the retriever on unfiltered BM25 "hard" negatives made it worse than random ones (−0.0101 NDCG at 10). IVF-PQ never passed 0.5655 recall. Summaries written by an untuned LLM lost as much quality as keeping only the title.

**Under load.** The full `/search` path holds a p99 of 568.9 ms at 10 requests a second. Up to 50 a second the deadlines keep all but 2 requests answered by skipping stages; at 100 a second it collapses, because nothing yet limits admission.

## Try it

Demo mode serves a bundled 40-item catalogue and needs no model downloads:

```sh
git clone https://github.com/Kar6677thik/sift && cd sift
make setup
make up
```
