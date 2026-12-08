---
title: Cachet
order: 1
featured: true
year: '2026'
kind: KV-cache-aware LLM load balancer
pitch: A load balancer for LLM inference that sends each request to the replica most likely to already hold its prompt prefix in KV cache, and answers 429 instead of timing out when the pool is full.
inspiredBy: Google's GKE Inference Gateway
github: https://github.com/Kar6677thik/cachet
stack: ['Python 3.12', 'FastAPI', 'vLLM', 'Hugging Face tokenizers', 'Optuna', 'Kubernetes', 'Prometheus', 'OpenTelemetry']
figures:
  - value: '56–80%'
    label: lower p95 time to first token than round-robin on real ShareGPT chat, at 0.8–1.1× saturation
  - value: '27–29%'
    label: lower p95 time to first token than least-requests, at every load tested
  - value: '2.5×'
    label: as many requests served at 3× overload with admission control on; 36.3% got a 429 instead of 60.9% timing out
  - value: '49 µs'
    label: p99 routing decision time
conditions: A Kaggle notebook with 2× Tesla T4 GPUs, serving three vLLM replicas of Qwen2.5-1.5B-Instruct, with the router and load generator on the same 4-vCPU VM. Medians of 3 repetitions. Results are relative to round-robin on the same hardware, not production absolutes.
media:
  src: /media/cachet/overview.webp
  poster: /media/cachet/poster.webp
  alt: Frames from Cachet's explainer film. Three replica panels fill with conversation turns; under round-robin each turn lands on a different replica and is computed from scratch, while Cachet keeps a conversation on the replica that already holds its prefix.
  caption: From Cachet's explainer film, rendered from an HTML scene file in the repository. Its token counts are illustrative; the measured numbers are below.
  width: 960
  height: 540
charts:
  - src: /media/cachet/ttft-p95-chat.svg
    alt: Grouped bar chart of p95 time to first token on multi-turn chat for four routing policies at three loads. Round-robin climbs from 684 to 3,206 ms; Cachet's scorer stays lowest at 415, 575 and 631 ms.
    caption: p95 time to first token on multi-turn ShareGPT chat, by routing policy and load. Medians of 3 repetitions, from the session 3 results.
    width: 736
    height: 412
---

## The problem

LLM servers cache the attention key/value state of prompt prefixes. Requests that share a prefix, such as a system prompt, the earlier turns of a conversation or an agent scaffold, are much cheaper on the replica that already holds it. Round-robin and least-connections balancers ignore this and recompute prefixes, which inflates time to first token (TTFT). Pure cache affinity has the opposite problem: it piles traffic onto a few replicas and blows up tail latency.

Cachet reproduces, at small scale, the approach Google describes for GKE Inference Gateway: score replicas on prefix-cache affinity, queue depth and KV-cache usage, and add admission control.

## The design

- **An estimate, not a read.** The router can't see inside vLLM's cache, so it keeps its own estimate of what each replica holds. It renders and tokenizes every prompt with the model's own chat template and tokenizer, so its token counts match the replica's (checked against the replicas' reported counts in every session).
- **Hash-chained blocks.** The prompt is cut into 16-token blocks, and each block's hash covers everything before it, so one hash names a whole prefix. Each replica gets an LRU of block hashes sized to its KV cache.
- **One score per replica:** the share of the prompt's blocks it is estimated to hold, its queue per unit of capacity, and its free KV cache, weighted 3:3:2 by hand. The best score wins.
- **Admission control.** A bounded priority queue sheds batch traffic first and answers 429 with a Retry-After computed from the measured drain rate, instead of letting requests wait out their timeout.
- **A streaming proxy** for the OpenAI-compatible chat and completion endpoints, with one end-to-end deadline and at most one retry, only before the first byte.
- **Five policies behind one interface** (round-robin, random, least-requests, consistent hashing with bounded loads, and the weighted scorer), plus health checks, outlier ejection and fault injection for experiments.
- **A simulator and a tuner.** A trace-driven pool simulator reuses the router's own policies and is searched with Optuna. The tuning found nothing better than the hand-set weights (see below).
- **Deployment:** kustomize manifests smoke-tested on a throwaway kind cluster in CI, with Prometheus metrics, OpenTelemetry traces and a Grafana dashboard.

## What I measured

Three sessions on Kaggle, each on the same pool of three replicas. Load levels are fractions of round-robin saturation, measured by a pilot with a rule fixed in advance. Predictions were committed before sessions 2 and 3, and the ones that turned out wrong are reported as wrong.

Multi-turn ShareGPT chat, p95 time to first token (median of 3 repetitions):

| Load | Round-robin | Least-requests | Cachet scorer | Prompt tokens from cache, scorer vs. round-robin |
| --- | ---: | ---: | ---: | --- |
| 0.5× | 684 ms | 569 ms | 415 ms (−39.3%) | 51.8% vs. 24.9% |
| 0.8× | 1,312 ms | 787 ms | 575 ms (−56.2%) | 50.1% vs. 24.5% |
| 1.1× | 3,206 ms | 893 ms | 631 ms (−80.3%) | 50.2% vs. 22.2% |

Much of the gain over round-robin is load balancing on an unequal pool: least-requests alone cuts p95 by 72% at 1.1×. The scorer's median p95 is a further 27–29% below least-requests at every load. That compares whole policies; these runs don't separate the prefix term's contribution from the queue and KV terms.

Overload at 3× round-robin saturation (7.5 req/s), admission control off and on:

| Admission | p95 TTFT of served requests | Served | Rejected with 429 | Timed out (504) |
| --- | ---: | ---: | ---: | ---: |
| Off | 59,628 ms | 1.82 req/s | 0% | 60.9% |
| On | 8,300 ms | 4.54 req/s | 36.3% | 0% |

Without admission control, requests waited for the 30 s first-byte timeout and most failed. With it, the router turned away 36.3% of requests quickly and served 2.5× as many.

The router's own cost, against a zero-delay stub replica:

| Measurement | Result | Target |
| --- | --- | --- |
| Routing decision p99 | 31.6–49.3 µs | ≤ 200 µs: met |
| TTFT overhead, short prompts | +1.95 ms p50, +4.31 ms p99 | ≤ 1 ms / 2 ms: missed |
| Throughput at 250 req/s offered | 158.7 req/s served | ≥ 200 req/s: missed |
| Peak router memory | 164 MiB | ≤ 256 MiB: met |

Tokenizing in a single Python process is the bottleneck. That is still well above what this GPU pool can serve, so the router never limited a GPU run, but it misses the targets set for it.

**The tuning found nothing.** On the measured workload, 194 of 200 Optuna trials tied with the hand-set 3:3:2 weights. On a harder workload, tuned weights won on the training trace and lost on held-out traces. In simulation, having a load term matters; its exact weight doesn't.

## Limitations

- Kaggle VMs are shared and noisy, the model is small, and three engines, the router and the load generator share 4 vCPUs.
- The chat traces are real ShareGPT conversations, but the assistant turns come from the dataset, not from the served model.
- Admission control was measured at two overload levels with one setting, and replica failure only as a graceful shutdown at low load.

## Try it

The demo needs no GPU: its stub replicas take longer to prefill uncached tokens, so the effect of routing is visible, but their latencies are synthetic.

```sh
git clone https://github.com/Kar6677thik/cachet && cd cachet
make setup
make demo
```
