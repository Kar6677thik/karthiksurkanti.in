---
title: Orbit
order: 2
featured: true
year: '2026'
kind: Self-hosted platform, OAuth and MCP gateway
pitch: A single-node k3s platform for my own apps, with its own OAuth 2.1 server and one MCP gateway that lets Claude reach four apps behind one sign-in.
status: The home server is offline while it is reinstalled, so Orbit isn't running right now.
stack: ['.NET 10', 'ASP.NET Core', 'OpenIddict', 'Angular', 'TypeScript', 'k3s', 'Prometheus']
figures:
  - value: '110+'
    label: MCP tools from 4 apps behind one gateway and one sign-in
  - value: '29 / 30'
    label: tasks where the model's first tool was right with curated toolsets plus discovery, the same as with the full catalog
  - value: '39%'
    label: of the full catalog's tool-list size, for that same accuracy
conditions: A 30-task evaluation on the live gateway, each task run once in headless Claude Code (Sonnet 5.5). The curated toolsets were adjusted after a first run on these same tasks. Token counts are characters ÷ 4, an estimate.
---

## The problem

I run my own apps at home and want two things from that setup. Releases I can read: every app deployed the same reviewed, policy-checked way, with nothing able to change the cluster behind my back. And AI clients that can use the apps: Claude and ChatGPT reach them through MCP, which needs a real OAuth server, and connecting each app separately floods the model's context with tools.

## The design

- **A least-privilege console.** One ASP.NET Core process serves the API and an Angular app that shows what runs in the cluster. Its Kubernetes identity can read, never write.
- **An app catalog.** Each new app is one strict spec; unknown fields are errors, so a spec can't ask for privileges the policy doesn't allow. Orbit renders it into hardened manifests, a ValidatingAdmissionPolicy enforces the same rules inside the cluster, and images are deployed by digest. A release goes from a reviewed commit to the cluster with a short-lived credential scoped to that one app, and success is verified from the cluster's observed state, not assumed.
- **Orbit Identity, my own OAuth 2.1 server**, built on OpenIddict and ASP.NET Core Identity to replace Auth0. MCP clients identify themselves with client ID metadata documents and PKCE, with no dynamic registration. The protocol endpoints are public; the sign-in page is only reachable from my own devices.
- **Orbit Hub, one MCP connector for every app.** The client signs in once and gets a token for the Hub. For each call, the Hub exchanges it at Identity (RFC 8693 token exchange) for a short-lived token for that one app, with the scopes narrowed to what I approved. The apps need no change: the token looks like the ones they already accept, and it records that the Hub acted on my behalf.
- **Fewer tools in the context.** Tools are namespaced by app. Instead of listing all of them, the Hub lists a curated core per app plus two discovery tools that find and enable the rest on demand.

## What I measured

Which tools the client sees was decided by measurement: pick the smallest tool list whose first-tool accuracy is within 5 points of the best. Thirty written tasks across the four apps, 10 of them cross-app, about a third needing a tool outside the cores. Each ran once in headless Claude Code, and app tools were blocked, so no data changed.

Size of the tool list, from the Hub's own log:

| What the client sees | Tools | Characters | ≈ tokens |
| --- | ---: | ---: | ---: |
| Every tool | 113 | 232,396 | 58k |
| Curated cores plus discovery | 41 | 89,859 | 22k |

Accuracy, first app tool right out of 30:

| Run | Right |
| --- | ---: |
| Every tool | 29 (97%) |
| Curated cores plus discovery, cores as first chosen | 27 (90%) |
| Curated cores plus discovery, two tools added to the cores | 29 (97%) |

The first run missed two tasks whose tools were outside the cores, so those two tools were added and the run repeated. That makes the final result tuned on the same 30 tasks, with one run each. The remaining miss happens in every mode, so it's about the task, not the tool list. Curated cores plus discovery stayed the default.

## Where it stands

The home server is being reinstalled, so Orbit and the apps it serves are offline for now. How the cluster is built, deployed and operated is written up in the [handbook](https://book.karthiksurkanti.in/), and the apps themselves are described on [What I run](/run/).
