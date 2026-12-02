# Authoring a phase page

Each phase is one file at `src/pages/<phase-id>.html`. It holds **body fragments only**: no `<html>`, `<head>` or `<script>`. `python3 src/build.py` wraps it with the header, contents rail, progress, XP bar and engine, and writes `docs/<phase-id>.html`.

The phase ids and the chapters each one covers are listed in `PHASES` in `src/build.py`. The source text for chapter N is in `.source/pPPcNN.txt` (PP = part, NN = global chapter number).

## Goals

1. **Detailed, not clipped.** Teach everything the chapter teaches: concepts, analogies, worked examples, tool comparisons, production problems and fixes, the senior view, and interview questions. Write it **in your own words**. Restructure it, tighten it, and add clarity. Never paste long passages verbatim. Keep the source's concrete numbers, commands, configs and code where they teach something, and rewrite the prose around them.
2. **Phased and uncluttered.** One `<section>` per chapter. Inside it, use short `<h3>` sub-headings, short paragraphs, tables for comparisons, and callouts for the one thing to remember. No walls of text: if a paragraph runs past about 5 lines, split it or turn it into a list or table.
3. **Interactive enough that it never becomes a bore.** Every chapter must have:
   - **at least 3 quizzes** (`.quiz`), spread through the chapter right after the idea they test, not bunched at the end;
   - **1 flashcard deck** (`.flash`, 4 to 8 cards) for the chapter's key ideas;
   - **at least 1 of**: a branching **scenario** (`.scenario`), an **order** puzzle (`.order`) or a **sort** puzzle (`.sort`). Prefer scenarios for "production problems and fixes" material;
   - **a simulator widget** wherever one of the built-in widgets fits the chapter (list below). Don't force one where it doesn't fit;
   - **interview questions** as `details.q` with full model answers, which the reader self-grades. Include every interview question from the source chapter.

## Page skeleton

```html
<div class="callout key"><span class="lbl">In this phase</span><p>One or two sentences on what the reader will be able to do afterwards.</p></div>

<div class="part-label">Chapter 1 · What Scalability Means</div>
<section id="scalability" data-toc="What scalability means"><h2>What scalability means</h2>
  ... chapter content ...
</section>

<div class="part-label">Chapter 2 · DNS, TCP, HTTP and TLS</div>
<section id="network" data-toc="DNS, TCP, HTTP, TLS"><h2>DNS, TCP, HTTP and TLS</h2>
  ...
</section>
```

Rules:
- Exactly one `<section id="..." data-toc="...">` per chapter, in chapter order. The `<h2>` must come **right after** the opening tag, written exactly as `<section id="x" data-toc="Label"><h2>`. The build depends on that pattern.
- Section ids: short, lowercase, hyphenated and unique within the page. Use `data-toc` for a short (2 to 5 word) contents label.
- Precede each section with a `part-label` naming the chapter.
- Do not nest `<section>`. Don't write `<h1>`.
- Escape `<`, `>` and `&` inside code: `&lt;`, `&gt;`, `&amp;`.

## Suggested shape for each chapter

1. **The idea**: 2 to 4 short paragraphs.
2. **Analogy**: `<div class="callout analogy"><span class="lbl">Analogy</span>...</div>`
3. **How the parts connect**: a mermaid diagram is welcome here (see below).
4. **Core concepts**: `<h3>` per concept, with quizzes slotted in between.
5. **Worked example**: step by step, wrapped in `<details class="try"><summary>Try it yourself first</summary>...</details>` when the reader could attempt it.
6. **Tools compared**: a `.tbl` table.
7. **Production problems and fixes**: a scenario, plus a table or list of symptom → cause → fix.
8. **The senior view**: `<div class="callout senior"><span class="lbl">The senior view</span>...</div>`
9. **Key ideas**: a flashcard deck.
10. **Interview questions**: `details.q` blocks.

## Components

### Callouts
```html
<div class="callout key"><span class="lbl">Key idea</span><p>...</p></div>
<div class="callout tip"><span class="lbl">Tip</span><p>...</p></div>
<div class="callout warn"><span class="lbl">Watch out</span><p>...</p></div>
<div class="callout analogy"><span class="lbl">Analogy</span><p>...</p></div>
<div class="callout senior"><span class="lbl">The senior view</span><p>...</p></div>
```

### Tables, code, side by side
```html
<div class="tbl"><table><thead><tr><th>Option</th><th>Good for</th></tr></thead><tbody><tr><td>..</td><td>..</td></tr></tbody></table></div>
<pre><code>redis-cli --latency</code></pre>
<div class="grid2"><div><h4>Option A</h4><p>..</p></div><div><h4>Option B</h4><p>..</p></div></div>
```

### Diagrams (mermaid, rendered from a CDN)
```html
<pre class="mermaid">
flowchart LR
  C[Client] --> LB[Load balancer] --> A[App 1] & B[App 2]
  A & B --> DB[(Primary DB)]
</pre>
```
Keep diagrams small (at most about 10 nodes). Quote labels that contain punctuation: `A["Redis (cache)"]`. Don't use `<` or `>` inside mermaid labels. Sequence diagrams (`sequenceDiagram`) work well for handshakes and protocols.

### Quiz: multiple choice, +10 XP when right on the first try
```html
<div class="quiz" data-id="cap-1">
  <p class="qq">During a network partition, a CP system will…</p>
  <ol>
    <li>Keep answering with possibly stale data</li>
    <li data-correct>Refuse some requests rather than return inconsistent data</li>
    <li>Drop all writes permanently</li>
  </ol>
  <div class="why"><p>Explain why the right answer is right <em>and</em> why the tempting wrong one is wrong.</p></div>
</div>
```
`data-id` must be unique within the page. Use 3 or 4 options. Wrong options should be plausible misconceptions, not jokes. Vary where the correct option sits.

### Flashcards: tap to flip
```html
<div class="flash">
  <div class="fc"><div>Scale up</div><div>Bigger machine. Simple, but has a ceiling and is one point of failure.</div></div>
  <div class="fc"><div>Scale out</div><div>More machines. Needs stateless services and a load balancer.</div></div>
</div>
```
Each card is `div.fc` with exactly two child `div`s: the front (a term or question, short) and the back (about 1 to 3 sentences).

### Interview questions, self-graded
```html
<details class="q"><summary>How would you make a stateful upload service horizontally scalable?</summary><div class="a">
  <p>Model answer, structured the way a senior engineer would answer: clarify, then the answer, then trade-offs.</p>
</div></details>
```

### Branching scenario: +15 XP for reaching a `good` ending
```html
<div class="scenario" data-id="lb-504" data-title="504s after a deploy">
  <div class="step" data-step="start">
    <p>It's 2 a.m. and the checkout p99 jumps to 8 s, with 504s from the load balancer. A deploy went out 10 minutes ago. What do you do first?</p>
    <button data-go="restart">Restart all the app pods</button>
    <button data-go="rollback">Roll back the deploy, then investigate</button>
    <button data-go="db">Scale up the database</button>
  </div>
  <div class="step" data-step="restart" data-end="bad"><p>Why that hurts, and what happens.</p></div>
  <div class="step" data-step="rollback">
    <p>Latency recovers. What next?</p>
    <button data-go="pm">...</button><button data-go="redeploy">...</button>
  </div>
  <div class="step" data-step="pm" data-end="good"><p>Why this is the best path.</p></div>
  <div class="step" data-step="redeploy" data-end="meh"><p>...</p></div>
</div>
```
- The first `.step` is the start. Choice buttons are direct children of the step: `<button data-go="stepname">`.
- End steps have `data-end="good|meh|bad"` and no buttons. Every end explains **why**.
- Aim for 2 or 3 decision points, 3 options at each, at least one `good` ending, and realistic details (metrics, log lines, commands).

### Order puzzle: write the items in the CORRECT order, and the page shuffles them
```html
<div class="order" data-id="tls-order" data-title="An HTTPS request">
  <p>Put the steps of a first HTTPS request in order.</p>
  <ol><li>DNS lookup</li><li>TCP handshake</li><li>TLS handshake</li><li>HTTP request</li></ol>
  <div class="why"><p>Shown once they get it right: explain the order.</p></div>
</div>
```
Use 4 to 7 items.

### Sort puzzle: assign each item to a bin
```html
<div class="sort" data-id="cp-ap" data-title="CP or AP?" data-bins="CP|AP">
  <p>For each feature, which side would you choose during a partition?</p>
  <ul>
    <li data-bin="CP">Bank account balance<span class="note">Money must never be double-spent.</span></li>
    <li data-bin="AP">Like counter<span class="note">A few seconds stale is harmless.</span></li>
  </ul>
</div>
```
Bins are `|`-separated, 2 to 4 of them. Use 5 to 8 items, each with a `.note` explaining its bin.

### Try-it-first reveal
```html
<details class="try"><summary>Try it yourself first, then reveal the worked answer</summary> ... </details>
```

### Simulator widgets (built in, already coded)
Drop in `<div class="widget" data-widget="NAME" data-title="optional title"><p>Optional 1 to 2 sentence intro telling the reader what to try.</p></div>`.

| NAME | What it does | Fits |
|---|---|---|
| `latency` | Latency numbers ladder, with real time or "if 1 ns were 1 s" | numbers to know, slow APIs |
| `estimator` | DAU → QPS, peak, storage, servers (optional `data-dau` in millions, `data-rpu`, `data-rw`, `data-size` in bytes) | estimation, capacity |
| `nines` | Availability → downtime; serial dependencies; error-rate burn rate | SLOs, availability, DR |
| `lb` | Round robin, random, least connections and power-of-two with a slow server, giving p50/p99 | load balancing |
| `cache` | LRU vs LFU vs FIFO hit ratio, cache size, Zipf skew, scan pollution | caching, Redis eviction |
| `consumers` | Kafka partitions vs consumers in a group, idle consumers, lag growth | Kafka, queue lag |
| `ratelimit` | Token bucket, fixed and sliding window; click to send or burst | rate limiting, traffic spikes |
| `backoff` | Retry storm: immediate, fixed, exponential and jitter against server capacity | retries, thundering herd |
| `breaker` | Circuit breaker state machine with a breakable dependency | resilience, third-party failures |
| `hashring` | Consistent hashing vs mod-N key movement, virtual nodes | consistent hashing, sharding, caches |
| `queueing` | M/M/c: arrival rate, service time, workers → utilisation and latency curve (optional `data-rate`, `data-svc`, `data-workers`) | thread pools, slow APIs, capacity |
| `quorum` | N/R/W quorum calculator | replication, Dynamo/Cassandra |
| `jwt` | JWT decoder with red-flag checks | authentication |
| `canary` | Staged rollout with an error gate and automatic rollback | releases, deploy incidents |
| `dr` | RTO/RPO sliders → DR strategy and cost | disaster recovery |
| `saga` | Run a saga, fail at step k, watch compensations (`data-steps="A\|B\|C"`, `data-comp="undoA\|undoB\|undoC"`) | sagas, workflows |
| `shard` | Range vs hash vs tenant sharding with skew → hot shard | sharding, hot partitions |
| `cap` | Two nodes, cut the network, CP vs AP reads and writes | CAP, consistency |

You can use the same widget in several places with a different intro. If a chapter really needs a widget that doesn't exist, leave `<!-- WIDGET-IDEA: what it would do -->` and use a scenario or puzzle instead.

## Tone

Plain, direct and senior. Short sentences. Explain jargon the first time it appears. Use the source's illustrative numbers and label them as examples. Use concrete tool names, commands and configs. No marketing language and no filler.

## Check your work

```bash
python3 src/build.py
```
It must print your phase with the right chapter count. Then check `docs/<phase-id>.html` for unbalanced tags with:
```bash
python3 -c "import html.parser,sys;p=html.parser.HTMLParser();p.feed(open(sys.argv[1]).read());print('ok')" docs/<phase-id>.html
```
Also grep that every `data-go` target exists as a `data-step` in the same scenario.
