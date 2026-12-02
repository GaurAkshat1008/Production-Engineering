"""Build the Production Engineering Handbook: src/pages/<id>.html + shared CSS/JS -> docs/*.html (GitHub Pages)."""
import re, html, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent
DOCS = ROOT.parent / "docs"
CSS = (ROOT / "shared.css").read_text()
JS = (ROOT / "shared.js").read_text()
SITE = "Production Engineering Handbook"

# Tracks (one per source Part) and the phases inside them. Each phase is one page.
TRACKS = [
    ("01", "Foundations", "How systems grow: capacity, the network stack, estimation, state, load balancing, consistency and architecture styles."),
    ("02", "Caching and Messaging", "Making reads cheap and work asynchronous: caches, Redis, CDNs, queues, Kafka, RabbitMQ and event-driven design."),
    ("03", "Data at Scale", "Choosing and running databases: SQL internals, NoSQL, replication, sharding, analytics, search, object storage and stream processing."),
    ("04", "APIs and Resilience", "Contracts between services and how they survive failure: API styles, idempotency, rate limits, retries, consensus and IDs."),
    ("05", "Design Patterns", "Problem-first patterns for distributed systems: consistency, sagas, CQRS, messaging, resilience, structure and anti-patterns."),
    ("06", "Security", "Thinking like an attacker: threat models, auth, multi-tenancy, OWASP, zero trust, secrets, supply chain and compliance."),
    ("07", "Observability", "Seeing inside production: logs, metrics, traces, SLOs, error budgets, alerting and on-call."),
    ("08", "DevOps and Cloud", "Shipping and running software: Linux, containers, Kubernetes, CI/CD, safe releases, Terraform and cloud building blocks."),
    ("09", "Disaster Recovery", "When whole things fail: famous outages, backups, RPO/RTO, multi-region, chaos engineering and incident response."),
    ("10", "Production Incidents", "Hands-on incident drills: what to check, in what order, for every common way production breaks."),
]

PHASES = [
    # id, track, title, chapters (global numbers), lede, time
    ("01a-scaling-and-networks", "01", "Scaling, Networks and Estimation", [1, 2, 3, 4], "What scalability really means, what happens on the wire for every request, the numbers you estimate with, and the three axes of the scale cube.", "3 to 4 h"),
    ("01b-state-lb-cap-architecture", "01", "State, Load Balancing, CAP and Architecture", [5, 6, 7, 8], "Where state lives so servers can be cattle, how traffic is spread, what consistency you can buy, and when to choose a monolith, microservices or serverless.", "3 to 4 h"),
    ("02a-caching", "02", "Caching, Redis and CDNs", [9, 10, 11], "Cache strategies and their failure modes, Redis data structures and persistence, Memcached, and caching at the edge.", "3 h"),
    ("02b-messaging", "02", "Queues, Kafka and Event-Driven Design", [12, 13, 14, 15, 16], "Queues versus logs, RabbitMQ routing, Kafka partitions and consumer groups, job-queue libraries, and the basics of event-driven architecture.", "4 h"),
    ("03a-databases", "03", "Databases, Indexes and Replication", [17, 18, 19, 20], "How to choose a database, what indexes, MVCC and isolation levels actually do, the big NoSQL stores, and replication with failover.", "4 h"),
    ("03b-data-at-scale", "03", "Sharding, Analytics, Search and Streams", [21, 22, 23, 24, 25], "Partitioning data, column stores for analytics, search engines, object storage, and batch and stream processing.", "4 to 5 h"),
    ("04a-apis", "04", "API Styles, Idempotency and Rate Limiting", [26, 27, 28], "REST, gRPC, GraphQL and WebSockets; idempotency keys, pagination and versioning; and rate-limiting algorithms.", "3 h"),
    ("04b-resilience-coordination", "04", "Resilience, Consensus and IDs", [29, 30, 31], "Timeouts, retries, circuit breakers and bulkheads; locks, leader election and Raft; consistent hashing and unique IDs.", "3 to 4 h"),
    ("05a-patterns-consistency", "05", "Choosing Patterns, Consistency, Sagas and CQRS", [32, 33, 34, 35], "Picking patterns from the problem, escaping dual writes with outbox and CDC, sagas in depth, and event sourcing with CQRS.", "4 to 5 h"),
    ("05b-patterns-messaging-resilience", "05", "Messaging, Caching, Resilience and Structure Patterns", [36, 37, 38, 39], "The messaging, caching and resilience pattern catalogues, and how services are structured: gateways, BFF, sidecars, strangler fig.", "4 to 5 h"),
    ("05c-patterns-distribution-internals", "05", "Data Distribution, Internals, Workflows and Anti-Patterns", [40, 41, 42, 43], "Partitioning and replication patterns, the internals of distributed systems, workflow and batch patterns, and the anti-patterns to escape.", "4 to 5 h"),
    ("06a-security-identity", "06", "Threat Modeling, Identity and OWASP", [44, 45, 46, 47], "Threat modeling with STRIDE, authentication with sessions, JWT, OAuth and OIDC, authorization and multi-tenancy, and the OWASP Top 10.", "4 h"),
    ("06b-security-infrastructure", "06", "Zero Trust, Secrets, Supply Chain and Compliance", [48, 49, 50, 51], "TLS and mTLS, zero trust, WAF and DDoS defence; secrets, encryption and KMS; supply chain security; SOC 2, GDPR and PCI DSS.", "4 h"),
    ("07a-logs-metrics", "07", "Monitoring, Logs and Metrics", [52, 53, 54], "Monitoring versus observability, structured logging pipelines, and Prometheus metrics with the RED and USE methods.", "3 h"),
    ("07b-tracing-slos-oncall", "07", "Tracing, SLOs and On-Call", [55, 56, 57], "Distributed tracing with OpenTelemetry, SLIs, SLOs and error budgets, and alerting and on-call that humans can live with.", "3 h"),
    ("08a-linux-containers-k8s-cicd", "08", "Linux, Containers, Kubernetes and CI/CD", [58, 59, 60, 61], "The Linux and networking you need on call, Docker images, Kubernetes objects and scheduling, and CI/CD pipelines.", "4 h"),
    ("08b-releases-iac-cloud", "08", "Safe Releases, Terraform and the Cloud", [62, 63, 64], "Rolling, blue-green and canary releases with feature flags, infrastructure as code with Terraform, and cloud building blocks and costs.", "3 h"),
    ("09a-outages-backups-dr", "09", "Outages, Backups and DR Strategies", [65, 66, 67], "What famous public outages teach, backups that actually restore, and RPO, RTO and the four DR strategies.", "3 h"),
    ("09b-multiregion-chaos-response", "09", "Multi-Region, Chaos Engineering and Incident Response", [68, 69, 70], "Active-passive and active-active regions, chaos experiments and game days, and incident command with blameless postmortems.", "3 h"),
    ("10a-incidents-core", "10", "Incident Drills I: Down, Database, Slow API, Slow Queries", [71, 72, 73, 74, 75], "The incident mindset and the first five minutes, then drills for a service that's down, a database that's down, an API that's slow, and slow queries.", "4 to 5 h"),
    ("10b-incidents-data-paths", "10", "Incident Drills II: Cache, Queues, Patterns, Infrastructure", [76, 77, 78, 79], "Cache stampedes and hot keys, queue lag and poison messages, broken outboxes, sagas and CDC, and infrastructure and network failures.", "4 to 5 h"),
    ("10c-incidents-edges", "10", "Incident Drills III: Third Parties, Traffic, Data, Security", [80, 81, 82, 83, 84], "Third-party outages, traffic spikes and DDoS, wrong or duplicated data, leaked secrets and breaches, and the debugging playbook from alert to root cause.", "5 h"),
]

FONTS = ('<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;1,400&family=Space+Grotesk:wght@500;600;700&display=swap">')

MERMAID = """<script src="https://cdn.jsdelivr.net/npm/mermaid@10.9.1/dist/mermaid.min.js"></script>
<script>mermaid.initialize({ startOnLoad: true, theme: window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "neutral", securityLevel: "strict" });</script>"""

TRACK_NAME = {t[0]: t[1] for t in TRACKS}


def shell(title, page_id, body, mermaid=False):
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(title)}</title>
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>⚙️</text></svg>">
{FONTS}
<style>{CSS}</style>
</head>
<body data-page="{page_id}">
<div class="topbar"><a href="index.html">← {SITE}</a><div class="xp" id="xpbar"></div></div>
{body}
<script>{JS}</script>
{MERMAID if mermaid else ''}
</body>
</html>
"""


def build_phase(i, ph):
    pid, track, title, chapters, lede, time = ph
    src = (ROOT / "pages" / f"{pid}.html").read_text()
    toc, n, out = [], 0, []
    tokens = re.split(r'(<div class="part-label">.*?</div>|<section id="[^"]+" data-toc="[^"]+">\s*<h2>)', src, flags=re.S)
    for t in tokens:
        m = re.match(r'<div class="part-label">(.*?)</div>', t, re.S)
        s = re.match(r'<section id="([^"]+)" data-toc="([^"]+)">\s*<h2>', t, re.S)
        if m:
            toc.append(f'<li class="grp">{m.group(1)}</li>'); out.append(t)
        elif s:
            n += 1
            sid, label = s.group(1), s.group(2)
            toc.append(f'<li><a href="#{sid}" data-sec="{sid}"><span class="n">{n:02d}</span><span>{label}</span></a></li>')
            out.append(f'<section id="{sid}" data-toc="{label}"><h2><span class="num">Chapter {chapters[n-1] if n <= len(chapters) else n} · §{n:02d}</span>')
        else:
            out.append(t)
    body = "".join(out)
    body = re.sub(r'(<section id="([^"]+)"[^>]*><h2>.*?</h2>)',
                  lambda m: m.group(1) + f'\n<label class="done-mark"><input type="checkbox" data-sec="{m.group(2)}"> Mark this chapter as understood</label>',
                  body, flags=re.S)
    counts = {k: len(re.findall(p, src)) for k, p in [
        ("quiz", r'class="quiz"'), ("scen", r'class="scenario"'), ("widget", r'class="widget"'),
        ("puzzle", r'class="(?:order|sort)"'), ("cards", r'class="fc"'), ("iq", r'class="q"')]}
    prev_ = PHASES[i - 1] if i > 0 else None
    next_ = PHASES[i + 1] if i + 1 < len(PHASES) else None
    pager = '<nav class="pager">'
    if prev_: pager += f'<a href="{prev_[0]}.html"><small>← Previous phase</small>{html.escape(prev_[2])}</a>'
    if next_: pager += f'<a class="nx" href="{next_[0]}.html"><small>Next phase →</small>{html.escape(next_[2])}</a>'
    pager += '</nav>'
    inter = f'{counts["quiz"]} quizzes · {counts["widget"]} simulators · {counts["scen"]} scenarios · {counts["puzzle"]} puzzles'
    page = f"""<header class="masthead">
  <div class="crumbs"><span>Track {track} · {TRACK_NAME[track]}</span><span class="lvl">Phase {i+1} of {len(PHASES)}</span><span>Chapters {chapters[0]}–{chapters[-1]}</span></div>
  <h1>{html.escape(title)}</h1>
  <p class="lede">{lede}</p>
  <dl class="meta-row"><div><dt>Time</dt><dd>{time}</dd></div><div><dt>Chapters</dt><dd>{n}</dd></div><div><dt>Interactive</dt><dd>{inter}</dd></div></dl>
  <div class="progress"><div class="bar"><i id="pbar"></i></div><span id="ptext">0 of {n} chapters understood</span></div>
</header>
<div class="layout">
  <nav class="toc" aria-label="Contents"><details open id="toc-details"><summary>Contents</summary><ol>{''.join(toc)}</ol></details></nav>
  <article>
{body}
{pager}
  </article>
</div>
<footer class="foot">{SITE} · Phase {i+1}: {html.escape(title)} · Progress and XP are saved in this browser only.</footer>"""
    doc = shell(f"{title} · {SITE}", pid, page, mermaid='class="mermaid"' in src)
    (DOCS / f"{pid}.html").write_text(doc)
    return n, counts


def build_index(stats):
    cards = []
    for num, name, desc in TRACKS:
        cards.append(f'<h2 class="track-h"><span class="tn">Track {num}</span>{html.escape(name)}</h2><p class="track-sub">{html.escape(desc)}</p><div class="hub">')
        for i, ph in enumerate(PHASES):
            if ph[1] != num: continue
            n, c = stats.get(ph[0], (len(ph[3]), {}))
            chips = "".join(f'<span class="chip">{v} {k}</span>' for k, v in [("quizzes", c.get("quiz", 0)), ("sims", c.get("widget", 0)), ("scenarios", c.get("scen", 0))] if v)
            cards.append(f'''<a class="lvcard" href="{ph[0]}.html" data-pid="{ph[0]}" data-n="{n}">
  <div class="lvtop"><span class="lvnum">Phase {i+1:02d}</span><span>Ch {ph[3][0]}–{ph[3][-1]} · {ph[5]}</span></div>
  <h3>{html.escape(ph[2])}</h3><p>{ph[4]}</p><div class="skills">{chips}</div>
  <div class="mini" title="chapters understood"><i></i></div></a>''')
        cards.append('</div>')
    total_q = sum(s[1].get("quiz", 0) for s in stats.values())
    total_w = sum(s[1].get("widget", 0) for s in stats.values())
    total_s = sum(s[1].get("scen", 0) for s in stats.values())
    body = f"""<header class="masthead">
  <div class="crumbs"><span>Start here</span><span class="lvl">10 tracks · {len(PHASES)} phases · 84 chapters</span></div>
  <h1>{SITE}</h1>
  <p class="lede">Scaling, design patterns, security, observability, DevOps, disaster recovery and real incident drills, aimed at engineers moving to senior level. Each phase is one page you can finish in an evening, with quizzes, simulators and on-call scenarios.</p>
  <dl class="meta-row"><div><dt>Quizzes</dt><dd>{total_q}</dd></div><div><dt>Simulators</dt><dd>{total_w}</dd></div><div><dt>Scenarios</dt><dd>{total_s}</dd></div><div><dt>Your rank</dt><dd id="myrank">Intern</dd></div><div><dt>Chapters done</dt><dd id="mydone">0 / 84</dd></div></dl>
</header>
<div class="layout" style="grid-template-columns:minmax(0,1fr)">
<article style="max-width:72rem">
<div class="callout key"><span class="lbl">How this works</span>
<ul>
<li><strong>Go phase by phase.</strong> Tracks 01 to 04 are the base. 05 to 09 can be read in any order. Save Track 10, the incident drills, for last: it uses everything before it.</li>
<li><strong>Earn XP.</strong> Quizzes right first time +10, solved scenarios +15, puzzles +10, chapters marked understood +20, plus a daily streak. Ranks run from Intern up to Principal Engineer.</li>
<li><strong>Self-grade interview questions.</strong> Anything you mark "Review later" shows up in your review queue below.</li>
</ul></div>
<div id="review"></div>
{''.join(cards)}
</article>
</div>
<footer class="foot">{SITE} · Progress, XP and your review queue are stored in this browser's localStorage. <button class="btn" type="button" id="resetall" style="margin-left:.5rem">Reset all progress</button></footer>
<script>
window.PEH_INDEX = function () {{
  var S = window.PEH.state, total = 0;
  document.querySelectorAll(".lvcard[data-pid]").forEach(function (c) {{
    var d = S.done[c.dataset.pid] || {{}}, n = +c.dataset.n, k = Object.keys(d).filter(function (x) {{ return d[x]; }}).length;
    total += k; c.querySelector(".mini i").style.width = Math.round(k / n * 100) + "%";
  }});
  document.getElementById("mydone").textContent = total + " / 84";
  document.getElementById("myrank").textContent = window.PEH.rank(S.xp).name;
  var items = Object.keys(S.grade).map(function (k) {{ return S.grade[k]; }}).filter(function (g) {{ return g.v === 0; }});
  var box = document.getElementById("review");
  if (items.length) {{
    var html = '<h2 class="track-h"><span class="tn">Review queue</span>' + items.length + ' question' + (items.length > 1 ? 's' : '') + ' to revisit</h2><ul class="review-list">';
    items.sort(function (a, b) {{ return a.t - b.t; }}).slice(0, 15).forEach(function (g) {{
      html += '<li><a href="' + g.page + '.html">' + g.q.replace(/</g, "&lt;") + '</a><small>' + g.title.split(" · ")[0].replace(/</g, "&lt;") + '</small></li>';
    }});
    box.innerHTML = html + '</ul>';
  }}
  document.getElementById("resetall").onclick = function () {{ if (confirm("Erase all XP, progress and quiz answers in this browser?")) {{ localStorage.removeItem("peh:v1"); location.reload(); }} }};
}};
</script>"""
    (DOCS / "index.html").write_text(shell(SITE, "index", body))


if __name__ == "__main__":
    DOCS.mkdir(exist_ok=True)
    (DOCS / ".nojekyll").write_text("")
    stats = {}
    for i, ph in enumerate(PHASES):
        if (ROOT / "pages" / f"{ph[0]}.html").exists():
            stats[ph[0]] = build_phase(i, ph)
            n, c = stats[ph[0]]
            print(f"{ph[0]}: {n} chapters, {c}")
        else:
            print(f"{ph[0]}: (missing)")
    build_index(stats)
    print("index.html")
