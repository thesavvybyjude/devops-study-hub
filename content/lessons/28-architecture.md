---
id: architecture
title: Microservices, APIs & Edge
group: Scale
order: 28
level: intermediate → advanced
time: 10h
summary: How to split an app into small services, put one safe front door in front of them (reverse proxy, Ingress, API gateway), and keep traffic between them encrypted and observable.
clear: true
---
## Overview
A **monolith** is one program that does everything: login, catalogue, orders, payments. **Microservices** split that program into small services, each owning one business capability, its own data, and its own release cycle. They talk to each other over **APIs** (usually HTTP/JSON, sometimes queues). Because there are now many moving parts, you need an **edge**: one controlled entry point (reverse proxy, Ingress, API gateway) that terminates TLS, routes by host and path, and shields the private services behind it.

In the DevOps pipeline this lesson sits after containers and CI/CD, and before you scale out. Docker gives you the unit of packaging (one image per service). Compose or Kubernetes runs many of them. The edge decides who may reach what. Observability tells you which service is hurting. Security controls (network isolation, mTLS, API specs scanned by DAST) keep the larger attack surface under control.

After this lesson you will be able to: decide whether microservices are even the right choice; split an app along business seams; run a multi-service app on Docker Compose behind Caddy or Nginx; expose services in Kubernetes with Service, Ingress and Gateway API; explain what an API gateway and a service mesh add; turn on strict mTLS with Istio; scan an API with OWASP ZAP; and take one small app through build, run, route, monitor and load-test.

**You will be able to:**
- Choose between a monolith and microservices and find service boundaries.
- Design APIs, events, discovery, an edge proxy and a Gateway.
- Add resilience: timeouts, retries, circuit breakers, mTLS.
- Observe a multi-service system.

**Before you start:** You know containers and Compose ([Docker](#docker)), basic Kubernetes ([Kubernetes](#kubernetes)) and HTTP ([Networking](#networking)).

## Why it matters
**Before:** one codebase, one database, one deploy. A typo in the invoice code forces a redeploy of the whole shop. Scaling means cloning the entire app even though only checkout is busy. Every team waits for the same release window, and release windows grow because each batch of changes is riskier than the last.

**After:** each service ships alone, scales alone, and fails alone. The team owning "orders" can release five times a day without asking the "profiles" team. The price is real: network calls instead of function calls, many deployments, distributed debugging, and more places to leak data. Microservices trade code complexity for operational complexity, which is exactly why DevOps skills matter here.

**Real-world example:** Netflix moved from a datacentre monolith to hundreds of services on the cloud around 2009 onward. Streaming, recommendations and profiles scale and fail independently, so a recommendations outage does not stop playback. Its orchestration problem is the same one Google solved internally with Borg, which later inspired Kubernetes. If you have three developers and one product, start with a well-structured monolith and split only when pain appears.

## Diagram
```mermaid
flowchart LR
    U[User browser] -->|HTTPS 443| E[Edge: Caddy or Ingress]
    E -->|path /| W[web frontend]
    E -->|path /api/orders| O[orders service]
    E -->|path /api/users| P[users service]
    O -->|internal HTTP| P
    O --> DB1[(orders DB)]
    P --> DB2[(users DB)]
    O -.->|publish event| Q[[message queue]]
    Q -.-> N[notify worker]
    M[Prometheus] -.->|scrape metrics| O
    M -.->|scrape metrics| P
    K[Uptime Kuma] -.->|probe /health| E
```

## Core concepts
### Monolith vs microservices
A monolith is one deployable unit; microservices are many small deployable units, each doing one thing behind an API with its own data store. "Micro" describes scope, not lines of code. Analogy: a food court (each stall cooks one thing, runs on its own) versus one huge kitchen where a fire stops every dish. Choose microservices when independent release speed, independent scaling or team autonomy outweigh the extra operations cost. A pilot is the safest start: one small team takes one service through the full lifecycle several times, then helps other teams copy the pattern.

<!-- simple: A monolith is one big program. Microservices are many small ones. Start simple. -->
<!-- deep: Monolith: one deploy unit, simple ops. Microservices: independent deploys, more network and operational cost. -->

### Finding service boundaries
Cut along business seams, not technical layers. Use domain-driven design: a **bounded context** is an area where words have one meaning ("order" in billing is not "order" in the warehouse). Where the vocabulary changes, you have found a seam. Good first candidates are areas that change very fast, areas that are very stable and reusable, or areas that cause the most pain. Layered architecture slices horizontally (UI / logic / database); microservices slice vertically (each service has its own UI-facing API, logic and store). Never share one database between services, or you have a distributed monolith.

<!-- simple: Cut services along business lines, not technical layers. -->
<!-- deep: Domain-driven design: bounded contexts, each owning its data. -->

### APIs and contracts
An API is a promise: URL, method, request and response shape. REST means stateless HTTP calls (GET read, POST create, PUT replace, DELETE remove) with self-describing messages. Write the promise down in an **OpenAPI** (Swagger) file first. The same file generates docs, mock servers, client code, contract tests and security scans. Put the version in the path (`/v1/orders`) so v1 and v2 can run side by side while clients migrate. Small example: `GET /v1/users/42` returns `{"id":42,"name":"Ada"}`.

<!-- simple: An API is a promise about URLs and message shapes. -->
<!-- deep: REST, status codes, versioning and an OpenAPI contract that clients can rely on. -->

### Synchronous calls vs events
Synchronous HTTP is simple but couples availability: if users is down, orders calls fail. Asynchronous messaging (a queue or event log) decouples them: orders publishes "order placed", a notify worker consumes it later. Queues are 1-to-1 (work distribution); topics and event logs are 1-to-many. Event logs (Kafka, Azure Event Hubs) split data into ordered partitions, and consumer groups read independently. Use a queue for anything slow or retryable (emails, thumbnails, billing) and HTTP for questions that need an answer now.

<!-- simple: A direct call needs the other service up. An event can wait. -->
<!-- deep: Synchronous calls couple availability; events decouple with queues but add eventual consistency. -->

### Service discovery and DNS
Services must find each other without hardcoded IPs. In Docker Compose, on a user-defined network, the service name is a DNS name (`http://users:5000`). Inside a container, `localhost` means that container itself, so the frontend never calls `localhost:5000` for the backend. In Kubernetes a Service gives a stable virtual IP and a DNS name like `users.default.svc`; it finds pods through label selectors, not IPs. Hardcoded URLs are the anti-pattern; config injected by automation is acceptable; a registry or cluster DNS is best.

<!-- simple: Services find each other by name, not by IP. -->
<!-- deep: Compose DNS, Kubernetes Service DNS, and discovery tools. -->

### Reverse proxy and the edge
A **forward proxy** hides clients from the internet (corporate proxy, VPN). A **reverse proxy** hides servers from clients: the internet sees one address, which forwards to private services. It terminates TLS, compresses, routes by host and path, and passes headers like `X-Forwarded-Proto` and `X-Real-IP` so the backend still sees the real client. Caddy does automatic HTTPS (Let's Encrypt issue and renewal) with a three-line config; Nginx is the classic choice with more manual TLS work (certbot). Keep backends off public ports: only the proxy publishes 80 and 443.

<!-- simple: A reverse proxy is the front door for servers. A forward proxy is for clients. -->
<!-- deep: Reverse proxies terminate TLS, route by host and path, and hide backends. -->

### Kubernetes Services and Ingress
Pods are disposable and change IP, so a **Service** gives them one stable name and load-balances. Types: **ClusterIP** (default, inside the cluster), **NodePort** (also on every node's port), **LoadBalancer** (cloud asks for a public LB; stays Pending on local clusters). One LoadBalancer per app gets expensive, so **Ingress** adds one entry point that routes by host and path (layer 7) to many Services. An Ingress object does nothing without an **Ingress controller** (a pod such as ingress-nginx, Traefik, or a cloud ALB controller) that watches the objects and configures itself. Always use `networking.k8s.io/v1` with `pathType` and `ingressClassName`; older `extensions/v1beta1` YAML in books is removed.

<!-- simple: A Service gives changing pods one stable name. Ingress routes outside traffic in. -->
<!-- deep: Service types, selectors, endpoints and Ingress rules by host and path. -->

### Gateway API
Ingress has a thin spec, so vendors bolted features on through annotations that differ per controller. It also mixes platform concerns (which controller) with app concerns (routes) in one object. **Gateway API** fixes this with three roles: **GatewayClass** (which controller, owned by the platform team), **Gateway** (listeners such as port 80, owned by infra), **HTTPRoute** (hosts, paths, rewrites, weights, owned by app teams). Traffic splitting is a first-class field: weights 8 and 2 give a roughly 80/20 split, which is also how you do a canary. Gateway API is the direction of travel; the ingress-nginx project was announced for retirement in 2025, so for new clusters prefer Gateway API or another maintained controller and check current status.

<!-- simple: Gateway API is the newer, cleaner way to describe inbound traffic. -->
<!-- deep: Role-oriented resources (GatewayClass, Gateway, HTTPRoute) with weights and header matches. -->

### API gateway
An API gateway sits in front of APIs and adds the policies a plain proxy lacks: API keys or token validation, rate limits and quotas, request and response transforms, per-caller analytics, versioned routes, and a developer portal. Cloud examples are Azure API Management and AWS API Gateway; open-source ones include Kong and Envoy Gateway. Public and admin APIs of one service are often exposed through different gateway products because their audiences and scale differ. The gateway is not a place for business logic.

<!-- simple: An API gateway adds keys, limits and logging in front of your APIs. -->
<!-- deep: Authentication, rate limiting, transformation and analytics at one place. -->

### Resilience patterns
Networks fail, so every call needs a timeout. Add **retries with backoff** (only for safe, idempotent calls), a **circuit breaker** (stop calling a failing service for a while and fail fast), and **health endpoints** (`/health` for liveness, readiness for "can take traffic"). **Cache-aside** keeps a fast cache beside the database: read cache, on miss read the store and fill the cache; on write update the store and invalidate or refresh the cache, with a TTL per object. Design for failure: kill a service on purpose and watch what happens.

<!-- simple: Assume the network fails: set timeouts, retry sensibly, stop calling a broken service. -->
<!-- deep: Timeouts, retries with backoff for idempotent calls, circuit breakers, bulkheads. -->

### Service mesh and mTLS
In a typical cluster, traffic is HTTPS from the user to the edge, then plain HTTP between pods. One compromised pod can sniff or call the rest, and across availability zones the traffic crosses the network unencrypted. **Mutual TLS (mTLS)** makes both sides present certificates, so each service proves who it is and traffic is encrypted. Writing that, plus retries, metrics and tracing, into every service makes them heavy. A **service mesh** moves it into a **sidecar proxy** (a helper container in each pod, like a side compartment on a motorbike). Istio uses Envoy sidecars as the **data plane** and `istiod` as the **control plane** (discovery, config, certificates). Linkerd and Consul are alternatives. Modes: PERMISSIVE accepts plain and mTLS (for migration), STRICT accepts only mTLS. A pod showing `2/2` ready containers has its sidecar.

<!-- simple: A service mesh encrypts and controls traffic between services without changing the app. -->
<!-- deep: Sidecars or ambient mesh enforcing mTLS, retries and policy. -->

### Observability for many services
With ten services, "is it up" and "why is it slow" are different questions. Uptime Kuma probes from outside (up or down, response time, alerts). Prometheus scrapes numbers (CPU, memory, latency percentiles) and Grafana draws them. Exporters expose them: `node_exporter` for the host, cAdvisor per container, `blackbox_exporter` for outside-in probes. Add logs (Loki) and traces (Tempo or Jaeger) for the three pillars. Load test with k6 to learn latency under many users. Whitebox (inside) and blackbox (outside) checks catch different failures, so run both.

<!-- simple: With many services you need to see across them: uptime, metrics and traces. -->
<!-- deep: Health checks, Prometheus metrics, traces and load tests. -->

## Commands and examples
### Run a multi-service app with Compose
Use Compose v2 (`docker compose`, no `version:` key) to define services, a private network and a volume in one file.
```yaml
# compose.yaml
services:
  web:
    build: ./web                  # uses ./web/Dockerfile
    restart: unless-stopped
    networks: [appnet]
  api:
    build: ./api
    restart: unless-stopped
    environment:
      DB_HOST: db                 # the service name is the DNS name
      DB_PASSWORD_FILE: /run/secrets/db_password
    secrets: [db_password]
    depends_on:
      db:
        condition: service_healthy   # wait until the DB passes its healthcheck
    networks: [appnet]
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD_FILE: /run/secrets/db_password
    secrets: [db_password]
    volumes: [dbdata:/var/lib/postgresql/data]   # data survives container removal
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      retries: 10
    networks: [appnet]
networks:
  appnet:
volumes:
  dbdata:
secrets:
  db_password:
    file: ./secrets/db_password.txt   # keep this file out of Git
```

**Predict first.** What is the goal of this example: Run a multi-service app with Compose? <details><summary>Check your prediction</summary>Use Compose v2 (`docker compose`, no `version:` key) to define services, a private network and a volume in one file. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>build: ./web                  # uses ./web/Dockerfile</code>
2. Read: <code>restart: unless-stopped</code>
3. Read: <code>networks: &#91;appnet&#93;</code>
4. Read: <code>build: ./api</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
DB_HOST: db                 # the service ___ is the DNS name
```
<details><summary>Check the blanks</summary><code>name</code></details>

### Everyday Compose commands
These cover build, run, inspect and clean up.
```bash
docker compose up --build -d      # build images and start detached
docker compose ps                 # state and health of each service
docker compose logs -f api        # follow one service's logs
docker compose exec api sh        # shell inside a running service
docker compose restart caddy      # restart one service (e.g. after a config change)
docker compose down               # stop and remove containers and networks
docker compose down -v            # also delete named volumes (data loss!)
```

**Predict first.** What is the goal of this example: Everyday Compose commands? <details><summary>Check your prediction</summary>These cover build, run, inspect and clean up. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>docker compose up --build -d      # build images and start detached</code>
2. Read: <code>docker compose ps                 # state and health of each service</code>
3. Read: <code>docker compose logs -f api        # follow one service&#x27;s logs</code>
4. Read: <code>docker compose exec api sh        # shell inside a running service</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
docker ___ up --build -d      # build images and start detached
```
<details><summary>Check the blanks</summary><code>compose</code></details>

### Caddy as the edge with automatic HTTPS
Caddy obtains and renews certificates itself. Needs an A record to your server, ports 80 and 443 open, and nothing else bound to them.
```caddyfile
# Caddyfile
app.example.com {
    encode gzip                         # compress responses
    handle /api/* {
        reverse_proxy api:5000          # service name on the shared network
    }
    handle {
        reverse_proxy web:5173          # everything else goes to the frontend
    }
}
status.example.com {
    reverse_proxy uptime-kuma:3001
}
```

**Predict first.** What is the goal of this example: Caddy as the edge with automatic HTTPS? <details><summary>Check your prediction</summary>Caddy obtains and renews certificates itself. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>app.example.com {</code>
2. Read: <code>encode gzip                         # compress responses</code>
3. Read: <code>handle /api/* {</code>
4. Read: <code>reverse_proxy api:5000          # service name on the shared network</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
encode ___                         # compress responses
```
<details><summary>Check the blanks</summary><code>gzip</code></details>

### Add Caddy to Compose
Only Caddy publishes host ports; the backends have no `ports:` at all.
```yaml
  caddy:
    image: caddy:2
    ports: ["80:80", "443:443"]
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data               # stores certificates, keep it persistent
      - caddy_config:/config
    networks: [appnet]
# add under top-level volumes: caddy_data: and caddy_config:
```

**Predict first.** What is the goal of this example: Add Caddy to Compose? <details><summary>Check your prediction</summary>Only Caddy publishes host ports; the backends have no `ports:` at all. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>image: caddy:2</code>
2. Read: <code>ports: &#91;&quot;80:80&quot;, &quot;443:443&quot;&#93;</code>
3. Read: <code>- ./Caddyfile:/etc/caddy/Caddyfile:ro</code>
4. Read: <code>- caddy_data:/data               # stores certificates, keep it per...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- caddy_data:/data               # stores ___, keep it persistent
```
<details><summary>Check the blanks</summary><code>certificates</code></details>

### Nginx reverse proxy
Use when you already run Nginx. Without the headers the backend only sees Nginx's internal IP.
```nginx
events {}
http {
  client_max_body_size 10m;
  server {
    listen 80;
    location / {
      proxy_pass http://web:5173;                    # frontend container
      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;        # real client address
      proxy_set_header X-Forwarded-Proto $scheme;     # http or https
    }
    location /api/ {
      proxy_pass http://api:5000;
      proxy_set_header Host $host;
      proxy_set_header X-Real-IP $remote_addr;
      proxy_read_timeout 60s;
    }
  }
}
```

**Predict first.** What is the goal of this example: Nginx reverse proxy? <details><summary>Check your prediction</summary>Use when you already run Nginx. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>events {}</code>
2. Read: <code>client_max_body_size 10m;</code>
3. Read: <code>listen 80;</code>
4. Read: <code>location / {</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
proxy_pass http://web:5173;                    # ___ container
```
<details><summary>Check the blanks</summary><code>frontend</code></details>

### Check routing with curl
Test the edge without touching DNS by overriding name resolution.
```bash
curl -i https://app.example.com/api/health                     # expect HTTP/2 200
curl -i --resolve app.example.com:80:127.0.0.1 http://app.example.com/   # fake DNS locally
curl -sI -H "Host: app.example.com" http://127.0.0.1/ | head -n 1        # send a Host header
```

**Predict first.** What is the goal of this example: Check routing with curl? <details><summary>Check your prediction</summary>Test the edge without touching DNS by overriding name resolution. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>curl -i https://app.example.com/api/health                     # ex...</code>
2. Read: <code>curl -i --resolve app.example.com:80:127.0.0.1 http://app.example.c...</code>
3. Read: <code>curl -sI -H &quot;Host: app.example.com&quot; http://127.0.0.1/ | head -n 1  ...</code>
4. Compare the result with what the lesson says to expect.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
curl -i https://app.example.com/api/health                     # ___ HTTP/2 200
```
<details><summary>Check the blanks</summary><code>expect</code></details>

### Kubernetes Deployment and Service
The selector must match the pod labels, and `targetPort` must match `containerPort`.
```yaml
apiVersion: apps/v1
kind: Deployment
metadata: { name: orders }
spec:
  replicas: 2
  selector:
    matchLabels: { app: orders }
  template:
    metadata:
      labels: { app: orders }           # the Service finds pods by this label
    spec:
      containers:
        - name: orders
          image: nginx:1.27             # pin a version, never latest
          ports: [{ containerPort: 80 }]
          readinessProbe:
            httpGet: { path: /, port: 80 }
---
apiVersion: v1
kind: Service
metadata: { name: orders }
spec:
  type: ClusterIP                       # internal only; Ingress exposes it
  selector: { app: orders }
  ports:
    - port: 8080                        # what callers use: orders:8080
      targetPort: 80                    # what the container listens on
```

**Predict first.** What is the goal of this example: Kubernetes Deployment and Service? <details><summary>Check your prediction</summary>The selector must match the pod labels, and `targetPort` must match `containerPort`. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>apiVersion: apps/v1</code>
2. Read: <code>kind: Deployment</code>
3. Read: <code>metadata: { name: orders }</code>
4. Read: <code>replicas: 2</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
image: nginx:1.27             # pin a version, ___ latest
```
<details><summary>Check the blanks</summary><code>never</code></details>

### Ingress with host and path routing
Needs an Ingress controller installed (on minikube: `minikube addons enable ingress`).
```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop
spec:
  ingressClassName: nginx               # must match your controller's class
  rules:
    - host: shop.local
      http:
        paths:
          - path: /orders
            pathType: Prefix
            backend:
              service:
                name: orders
                port: { number: 8080 }
          - path: /users
            pathType: Prefix
            backend:
              service:
                name: users
                port: { number: 8080 }
```

**Predict first.** What is the goal of this example: Ingress with host and path routing? <details><summary>Check your prediction</summary>Needs an Ingress controller installed (on minikube: `minikube addons enable ingress`). Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>apiVersion: networking.k8s.io/v1</code>
2. Read: <code>kind: Ingress</code>
3. Read: <code>name: shop</code>
4. Read: <code>ingressClassName: nginx               # must match your controller&#x27;...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
ingressClassName: nginx               # ___ match your controller's class
```
<details><summary>Check the blanks</summary><code>must</code></details>

### Test Ingress locally
Local clusters have no DNS for your fake host, so map it.
```bash
minikube addons enable ingress               # installs ingress-nginx controller
kubectl get pods -n ingress-nginx            # wait for Running
kubectl get ingress                          # ADDRESS filled means it synced
curl --resolve shop.local:80:$(minikube ip) http://shop.local/orders   # no /etc/hosts edit
```

**Predict first.** What is the goal of this example: Test Ingress locally? <details><summary>Check your prediction</summary>Local clusters have no DNS for your fake host, so map it. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>minikube addons enable ingress               # installs ingress-ngi...</code>
2. Read: <code>kubectl get pods -n ingress-nginx            # wait for Running</code>
3. Read: <code>kubectl get ingress                          # ADDRESS filled means...</code>
4. Read: <code>curl --resolve shop.local:80:$(minikube ip) http://shop.local/order...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
minikube ___ enable ingress               # installs ingress-nginx controller
```
<details><summary>Check the blanks</summary><code>addons</code></details>

### Gateway API with a weighted split
Install a Gateway API controller such as Envoy Gateway first (its docs give the Helm command). A weight of 8 and 2 gives about 80/20.
```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata: { name: orders-route }
spec:
  parentRefs:
    - name: eg                          # the Gateway object, owned by the platform team
  hostnames: ["shop.local"]
  rules:
    - matches:
        - path: { type: PathPrefix, value: / }
      backendRefs:
        - { name: orders,    port: 8080, weight: 8 }   # stable version
        - { name: orders-v2, port: 8080, weight: 2 }   # canary version
```

**Predict first.** What is the goal of this example: Gateway API with a weighted split? <details><summary>Check your prediction</summary>Install a Gateway API controller such as Envoy Gateway first (its docs give the Helm command). Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>apiVersion: gateway.networking.k8s.io/v1</code>
2. Read: <code>kind: HTTPRoute</code>
3. Read: <code>metadata: { name: orders-route }</code>
4. Read: <code>- name: eg                          # the Gateway object, owned by ...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- name: eg                          # the Gateway ___, owned by the platform team
```
<details><summary>Check the blanks</summary><code>object</code></details>

### Inspect Kubernetes networking
When traffic does not arrive, walk the chain: Ingress, Service, Endpoints, Pod.
```bash
kubectl get svc,ingress,endpoints            # does the Service have endpoints?
kubectl describe svc orders                  # check selector and ports
kubectl get pods --show-labels               # do labels match the selector?
kubectl port-forward svc/orders 8080:8080    # bypass Ingress, test the Service alone
kubectl run tmp --rm -it --image=busybox:1.36 --restart=Never -- wget -qO- http://orders:8080
```

**Predict first.** What is the goal of this example: Inspect Kubernetes networking? <details><summary>Check your prediction</summary>When traffic does not arrive, walk the chain: Ingress, Service, Endpoints, Pod. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>kubectl get svc,ingress,endpoints            # does the Service hav...</code>
2. Read: <code>kubectl describe svc orders                  # check selector and p...</code>
3. Read: <code>kubectl get pods --show-labels               # do labels match the ...</code>
4. Read: <code>kubectl port-forward svc/orders 8080:8080    # bypass Ingress, test...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl get svc,___,endpoints            # does the Service have endpoints?
```
<details><summary>Check the blanks</summary><code>ingress</code></details>

### Canary with shared labels
Two Deployments with the same pod label put both behind one Service; replica counts set the traffic share.
```bash
kubectl scale deploy orders-canary --replicas=1   # 1 canary pod ...
kubectl scale deploy orders --replicas=3          # ... plus 3 stable = about 25% canary
kubectl rollout status deploy/orders-canary
kubectl scale deploy orders-canary --replicas=0   # instant rollback if errors rise
```

**Predict first.** What is the goal of this example: Canary with shared labels? <details><summary>Check your prediction</summary>Two Deployments with the same pod label put both behind one Service; replica counts set the traffic share. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>kubectl scale deploy orders-canary --replicas=1   # 1 canary pod ...</code>
2. Read: <code>kubectl scale deploy orders --replicas=3          # ... plus 3 stab...</code>
3. Read: <code>kubectl rollout status deploy/orders-canary</code>
4. Read: <code>kubectl scale deploy orders-canary --replicas=0   # instant rollbac...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl ___ deploy orders-canary --replicas=1   # 1 canary pod ...
```
<details><summary>Check the blanks</summary><code>scale</code></details>

### Default-deny NetworkPolicy
Once a policy selects a pod, everything else is denied. Works only if your CNI enforces policies (Calico or Cilium). Kind and minikube default CNIs may not, so check.
```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: default-deny-ingress }
spec:
  podSelector: {}               # empty selector means every pod in the namespace
  policyTypes: [Ingress]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: allow-orders-to-users }
spec:
  podSelector:
    matchLabels: { app: users }
  policyTypes: [Ingress]
  ingress:
    - from:
        - podSelector:
            matchLabels: { app: orders }   # only orders may call users
      ports: [{ port: 8080 }]
```

**Predict first.** What is the goal of this example: Default-deny NetworkPolicy? <details><summary>Check your prediction</summary>Once a policy selects a pod, everything else is denied. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>apiVersion: networking.k8s.io/v1</code>
2. Read: <code>kind: NetworkPolicy</code>
3. Read: <code>metadata: { name: default-deny-ingress }</code>
4. Read: <code>podSelector: {}               # empty selector means every pod in t...</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
apiVersion: ___.k8s.io/v1
```
<details><summary>Check the blanks</summary><code>networking</code></details>

### Pod Security Admission, safely
PodSecurityPolicy was removed in Kubernetes 1.25; use namespace labels. Dry-run first so running pods are not surprised.
```bash
# see what would break, change nothing
kubectl label --dry-run=server --overwrite ns shop pod-security.kubernetes.io/enforce=baseline
# apply for real once there are no warnings
kubectl label --overwrite ns shop pod-security.kubernetes.io/enforce=baseline
# trial the stricter level in warn mode only
kubectl label --overwrite ns shop pod-security.kubernetes.io/warn=restricted
```

**Predict first.** What is the goal of this example: Pod Security Admission, safely? <details><summary>Check your prediction</summary>PodSecurityPolicy was removed in Kubernetes 1.25; use namespace labels. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>kubectl label --dry-run=server --overwrite ns shop pod-security.kub...</code>
2. Read: <code>kubectl label --overwrite ns shop pod-security.kubernetes.io/enforc...</code>
3. Read: <code>kubectl label --overwrite ns shop pod-security.kubernetes.io/warn=r...</code>
4. Compare the result with what the lesson says to expect.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl ___ --dry-run=server --overwrite ns shop pod-security.kubernetes.io/enforce=baseline
```
<details><summary>Check the blanks</summary><code>label</code></details>

### Istio sidecars and strict mTLS
Needs a cluster with Istio installed (`istio-system` namespace). Injection happens at pod creation, so restart workloads after labelling.
```bash
kubectl label namespace default istio-injection=enabled   # auto-inject sidecars
kubectl rollout restart deploy -n default                 # recreate pods so they get one
kubectl get pods                                          # READY 2/2 = app + istio-proxy
```
```yaml
# strict-mtls.yaml: namespace-wide because there is no selector
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: default
  namespace: default
spec:
  mtls:
    mode: STRICT          # PERMISSIVE accepts plain traffic too
```
```bash
kubectl apply -f strict-mtls.yaml
kubectl describe peerauthentication default
```

**Predict first.** What is the goal of this example: Istio sidecars and strict mTLS? <details><summary>Check your prediction</summary>Needs a cluster with Istio installed (`istio-system` namespace). Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>kubectl label namespace default istio-injection=enabled   # auto-in...</code>
2. Read: <code>kubectl rollout restart deploy -n default                 # recreat...</code>
3. Read: <code>kubectl get pods                                          # READY 2...</code>
4. Compare the result with what the lesson says to expect.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
kubectl ___ namespace default istio-injection=enabled   # auto-inject sidecars
```
<details><summary>Check the blanks</summary><code>label</code></details>

### Scan an API with OWASP ZAP in Docker
Import the OpenAPI spec so ZAP knows every endpoint. Scan only systems you own or have written permission to test, and prefer staging. The old `owasp/zap2docker-stable` image is deprecated; use the maintained image.
```bash
mkdir -p zap-reports && chmod 777 zap-reports       # the container user must write here
# fast baseline scan (spider about a minute, passive checks only): fine per commit
docker run --rm -v "$PWD/zap-reports:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
  zap-baseline.py -t http://host.docker.internal:8080 -r baseline.html
# API scan from a definition file or URL: deeper, run on a schedule
docker run --rm -v "$PWD:/zap/wrk:rw" ghcr.io/zaproxy/zaproxy:stable \
  zap-api-scan.py -t openapi.yaml -f openapi -r api-report.html
```

**Predict first.** What is the goal of this example: Scan an API with OWASP ZAP in Docker? <details><summary>Check your prediction</summary>Import the OpenAPI spec so ZAP knows every endpoint. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>mkdir -p zap-reports &amp;&amp; chmod 777 zap-reports       # the container...</code>
2. Read: <code>docker run --rm -v &quot;$PWD/zap-reports:/zap/wrk:rw&quot; ghcr.io/zaproxy/z...</code>
3. Read: <code>zap-baseline.py -t http://host.docker.internal:8080 -r baseline.html</code>
4. Read: <code>docker run --rm -v &quot;$PWD:/zap/wrk:rw&quot; ghcr.io/zaproxy/zaproxy:stable</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
mkdir -p zap-reports && ___ 777 zap-reports       # the container user must write here
```
<details><summary>Check the blanks</summary><code>chmod</code></details>

### Mock an API before the backend exists
Teams can build in parallel against a virtual service, then reuse the same spec as a contract test.
```bash
npx @stoplight/prism-cli mock openapi.yaml      # serves fake responses on http://127.0.0.1:4010
curl -s http://127.0.0.1:4010/v1/users/42       # example response comes from the spec
```

**Predict first.** What is the goal of this example: Mock an API before the backend exists? <details><summary>Check your prediction</summary>Teams can build in parallel against a virtual service, then reuse the same spec as a contract test. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>npx @stoplight/prism-cli mock openapi.yaml      # serves fake respo...</code>
2. Read: <code>curl -s http://127.0.0.1:4010/v1/users/42       # example response ...</code>
3. Compare the result with what the lesson says to expect.
4. Compare the result with what the lesson says to expect.

**Rebuild it.** Fill in the blanks (`___`), then check.
```bash
npx @stoplight/prism-cli mock openapi.yaml      # ___ fake responses on http://127.0.0.1:4010
```
<details><summary>Check the blanks</summary><code>serves</code></details>

### Prometheus scrape config and PromQL
Prometheus pulls `/metrics` from each target every `scrape_interval`.
```yaml
# prometheus.yml
global: { scrape_interval: 15s }
scrape_configs:
  - job_name: prometheus
    static_configs: [{ targets: ['prometheus:9090'] }]
  - job_name: cadvisor                 # per-container CPU and memory
    static_configs: [{ targets: ['cadvisor:8080'] }]
  - job_name: blackbox                 # probe from outside: DNS, proxy, TLS failures
    metrics_path: /probe
    params: { module: [http_2xx] }
    static_configs:
      - targets: ['https://app.example.com/api/health']
    relabel_configs:
      - { source_labels: [__address__], target_label: __param_target }
      - { source_labels: [__param_target], target_label: instance }
      - { target_label: __address__, replacement: blackbox:9115 }
```
```promql
up                                  # 1 means the scrape worked
probe_success                       # 1 means reachable from outside
probe_duration_seconds              # probe latency
100 - avg by(instance)(rate(node_cpu_seconds_total{mode="idle"}[5m])) * 100   # host CPU percent
```

**Predict first.** What is the goal of this example: Prometheus scrape config and PromQL? <details><summary>Check your prediction</summary>Prometheus pulls `/metrics` from each target every `scrape_interval`. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>global: { scrape_interval: 15s }</code>
2. Read: <code>- job_name: prometheus</code>
3. Read: <code>static_configs: &#91;{ targets: &#91;&#x27;prometheus:9090&#x27;&#93; }&#93;</code>
4. Read: <code>- job_name: cadvisor                 # per-container CPU and memory</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
- job_name: cadvisor                 # per-container CPU and ___
```
<details><summary>Check the blanks</summary><code>memory</code></details>

### Load test with k6
Checks latency percentiles and error rate under many virtual users; it does not explain why something is slow.
```javascript
// loadtest.js
import http from 'k6/http';
import { check, sleep } from 'k6';
const BASE = __ENV.BASE_URL || 'http://localhost:8080';   // no trailing slash
export const options = {
  stages: [
    { duration: '15s', target: 5 },    // ramp up to 5 virtual users
    { duration: '30s', target: 15 },   // hold at 15
    { duration: '15s', target: 0 },    // ramp down
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],         // under 1 percent errors
    http_req_duration: ['p(95)<800'],       // 95 percent faster than 800 ms
  },
};
export default function () {
  const r = http.get(`${BASE}/api/health`);
  check(r, { 'status 200': (x) => x.status === 200 });
  sleep(1);
}
```
```bash
docker run --rm -i --network host -e BASE_URL=http://localhost:8080 grafana/k6 run - < loadtest.js
```

**Predict first.** What is the goal of this example: Load test with k6? <details><summary>Check your prediction</summary>Checks latency percentiles and error rate under many virtual users; it does not explain why something is slow. Not run here: needs a live system I do not have here.</details>

**Trace it.**
1. Read: <code>import http from &#x27;k6/http&#x27;;</code>
2. Read: <code>import { check, sleep } from &#x27;k6&#x27;;</code>
3. Read: <code>const BASE = __ENV.BASE_URL || &#x27;http://localhost:8080&#x27;;   // no tra...</code>
4. Read: <code>export const options = {</code>

**Rebuild it.** Fill in the blanks (`___`), then check.
```text
import ___ from 'k6/http';
```
<details><summary>Check the blanks</summary><code>http</code></details>

## Try it
### Lab 1: Two services behind Caddy on localhost
Goal: run a frontend and an API behind one reverse proxy with no public backend ports.
1. Create a folder `shop-lab`. Inside make `compose.yaml` with three services: `api` (image `hashicorp/http-echo:1.0`, command `["-text=api says hi", "-listen=:5000"]`), `web` (same image, `-text=web says hi`, `-listen=:5173`), and `caddy` (image `caddy:2`, ports `8080:80`).
2. Put all three on one network `appnet`. Do not add `ports:` to `api` or `web`.
3. Write a `Caddyfile` with the site address `:80` that sends `/api/*` to `api:5000` and everything else to `web:5173`. Mount it at `/etc/caddy/Caddyfile`.
4. Run `docker compose up -d`.
5. Try to reach the backend directly: `curl -m 3 localhost:5000` (should fail, nothing is published).

**Verify:** `curl localhost:8080/` prints `web says hi` and `curl localhost:8080/api/x` prints `api says hi`; `curl -m 3 localhost:5000` fails with connection refused.

### Lab 2: Kubernetes Service, Ingress and a self-healing test
Goal: expose two services through one Ingress on minikube and watch a Service survive a pod restart.
1. `minikube start` (free, local; needs about 2 CPU and 2 GB RAM), then `minikube addons enable ingress`.
2. Create two Deployments with `kubectl create deploy orders --image=hashicorp/http-echo:1.0 -- /http-echo -text=orders -listen=:5678` and the same for `users` with `-text=users`. Expose each: `kubectl expose deploy orders --port=8080 --target-port=5678` (repeat for users).
3. Apply an Ingress like the one in this lesson with `host: shop.local` and paths `/orders` and `/users`. Add `nginx.ingress.kubernetes.io/rewrite-target: /` as an annotation so the apps see `/`.
4. Delete an orders pod with `kubectl delete pod -l app=orders` and curl again straight away.

**Verify:** `curl --resolve shop.local:80:$(minikube ip) http://shop.local/orders` prints `orders` and the `/users` path prints `users`; `kubectl get ingress` shows an ADDRESS; after deleting the pod the curl still succeeds within a few seconds. If you see 404 from nginx, check `ingressClassName` and the rewrite annotation.

### Lab 3: Default-deny and an explicit allow
Goal: prove a NetworkPolicy blocks calls that were previously allowed.
1. Start a cluster whose CNI enforces policies, for example `minikube start --cni=calico`.
2. Deploy `orders` and `users` as in Lab 2 in namespace `shop`.
3. Test the baseline: `kubectl -n shop run t1 --rm -it --image=busybox:1.36 --restart=Never -- wget -qO- -T 3 http://users:8080` should work.
4. Apply the default-deny policy and run the same test again.
5. Apply an allow policy that admits only pods labelled `app=orders`, then run the test from a pod labelled `app=orders` (`--labels=app=orders`).

**Verify:** after step 4 the wget times out (`wget: download timed out`); with the allow policy and the right label, it prints `users` again while an unlabelled pod still times out.

### Lab 4: Strict mTLS with Istio (stretch)
Goal: see plaintext calls rejected once STRICT mTLS is on.
1. On minikube with at least 4 CPU and 6 GB RAM, install Istio with `istioctl install --set profile=demo -y`.
2. `kubectl label namespace default istio-injection=enabled`, then deploy your two services and restart them.
3. Confirm `kubectl get pods` shows `2/2`.
4. Create a namespace `legacy` without injection and run a curl pod there.
5. Apply the STRICT `PeerAuthentication` from this lesson, then call `users.default.svc:8080` from the `legacy` pod.

**Verify:** before the policy the legacy pod gets `users`; after it the call fails with `Connection reset by peer` or an empty reply, while calls from a sidecar-injected pod in `default` still work.

### Lab 5: Project capstone, status board through the whole edge
Goal: take the running project app (a small three-part status board: web, API, database) through build, edge, monitoring and a scan.
1. Containerise `web` and `api` with Dockerfiles; use Compose from this lesson with Postgres and a secret file for the password.
2. Add Caddy as the only published service (`localhost:8080` locally, or a free DuckDNS name on a VPS for real HTTPS). Route `/api/*` to the API and `/` to web.
3. Add a `/api/health` endpoint to the API, then add Uptime Kuma, Prometheus, cAdvisor and Grafana to the same Compose project, using the config above.
4. Write an `openapi.yaml` for the API and run the ZAP baseline and API scans against your local copy. Read at least three alerts and note which look like false positives.
5. Run the k6 script and watch container CPU in Grafana.
6. Stop the API container with `docker compose stop api`.

**Verify:** `curl -i localhost:8080/api/health` returns `200`; Prometheus `up` and `probe_success` show `1` for every target; ZAP writes `baseline.html` in `zap-reports/`; k6 prints both thresholds with a green check; after stopping the API, `curl -i localhost:8080/api/health` returns `502` and Uptime Kuma (or `probe_success`) goes to red or `0`; `docker compose start api` brings it back.

## Common mistakes
- **Frontend cannot reach the backend, `ECONNREFUSED localhost:5000`** — inside a container, `localhost` is itself → call the service name (`http://api:5000`) or go through the proxy with a relative `/api` URL.
- **Containers cannot resolve each other by name** — they are on the default bridge network, which has no name DNS → use Compose (it creates a user-defined network) or `docker network create` and attach all containers.
- **Ingress created but ADDRESS stays empty and nothing routes** — no Ingress controller installed → install one (`minikube addons enable ingress`, or Helm) and set the matching `ingressClassName`.
- **Ingress returns 404 from nginx** — wrong class name, or the app expects `/` but received `/orders` → fix the class and add the controller's rewrite annotation (annotations differ per controller).
- **Old YAML fails with `no matches for kind "Ingress" in version "extensions/v1beta1"`** — that API was removed → use `networking.k8s.io/v1`, `pathType`, and `backend.service.name` plus `port.number`.
- **Service has no endpoints and gives connection refused** — selector labels do not match pod labels, or `targetPort` differs from `containerPort` → compare `kubectl describe svc` with `kubectl get pods --show-labels`.
- **Service of type LoadBalancer stays Pending on minikube or kind** — no cloud load balancer exists → use `minikube tunnel`, `port-forward`, or an Ingress or Gateway.
- **Pod stops working after labelling a namespace with a stricter Pod Security level** — a non-compliant pod restarted and was denied → run `--dry-run=server` first and start with warn or audit modes.
- **Istio label set but pods still show `1/1`** — injection happens only at pod creation → `kubectl rollout restart` the workloads, then wait a minute or two on slow machines.
- **STRICT mTLS breaks a caller** — that caller has no sidecar, so it sends plaintext → inject it, or keep PERMISSIVE during migration and move over service by service.
- **Caddy cannot get a certificate** — the domain does not point at the server, ports 80 or 443 are blocked, or another web server holds them → fix the A record, open the ports, stop the other server.
- **Backend sees only the proxy's IP in its logs** — forwarding headers are missing → set `X-Real-IP` and `X-Forwarded-For` (Nginx) and make the app trust the proxy.
- **Production data lost after `docker compose down -v`** — `-v` deletes named volumes → omit `-v`, back up volumes, and keep databases off throwaway test stacks.
- **Every release needs all services deployed together** — shared database or tightly coupled APIs, a distributed monolith → give each service its own data and a versioned contract.
- **Full active ZAP scan on production trips alarms or damages data** — active scans send attack-style requests → scan staging, use the baseline scan per commit and the full scan on a schedule.
- **Scanner finds nothing on an API** — spiders cannot discover API endpoints → import the OpenAPI definition.

## Security notes
- Publish only the edge (ports 80 and 443). Keep databases and internal services on private networks with no host ports; a banking-style layout lets only the API reach the database.
- Terminate TLS at the edge and use automatic certificates (Caddy, cert-manager). Redirect HTTP to HTTPS and keep certificate storage on a protected volume.
- Encrypt and authenticate east-west traffic with mTLS (service mesh) and make STRICT the goal after a PERMISSIVE migration. Zero trust means network location alone grants nothing.
- Use NetworkPolicy default-deny, then allow specific pod-to-pod paths. Confirm your CNI enforces it.
- Apply Pod Security Standards per namespace: baseline for ordinary workloads, restricted for sensitive ones; roll out with dry-run, warn and audit before enforce.
- Never expose the Docker socket or an unauthenticated Docker TCP API, and avoid mounting `/var/run/docker.sock` into containers: it is effectively root on the host. Use TLS if remote access is truly needed.
- Keep secrets out of images, Git, and plain `environment:` lines. Use Compose secrets or env files that are git-ignored, Kubernetes Secrets with encryption at rest, or a cloud secret store with managed identities.
- Give each credential the least privilege: send-only keys for producers, listen-only for consumers, read-only short-lived tokens for package delivery.
- Put authentication, rate limits and quotas at the API gateway. Split public (read-only) and admin APIs so the admin surface is smaller and separately protected.
- Do authorization on every request on the server, per user. Global state flags, route-order assumptions and unvalidated file paths are classic broken-access-control and path-traversal bugs; normalise paths and check that the resolved path stays inside the base directory.
- Add DAST (ZAP baseline per commit, deeper scans on a schedule) as a complement to SAST, dependency scanning and manual testing. Scan authorised targets only, preferably staging, and verify findings by hand.
- Hide server version banners and `X-Powered-By`; add security headers such as CSP and `X-Content-Type-Options: nosniff`.
- Do not treat a WAF as your main defence; fix the application, and test any WAF rules because loose regexes can allow everything.
- Pin image versions, scan images, and run containers as non-root with read-only filesystems where possible.
- Keep the Kubernetes API server, etcd and kubelet locked down: they are the critical assets of the control plane.

## Interview questions
**Q:** What is a microservice, and how does it differ from a monolith?
**A:** A small service owning one business capability, its own data and its own deploy cycle, reached through an API. A monolith ships everything as one unit, so any change redeploys and scales the whole thing.

**Q:** When would you not use microservices?
**A:** For a small team or an unproven product, where the extra network calls, deployments and monitoring cost more than they save. Start with a modular monolith and split along seams when real pain appears.

**Q:** How do you decide service boundaries?
**A:** Use domain-driven design bounded contexts: split where the business vocabulary changes, and prefer areas that change fast or hurt most. Each service owns its data, and you migrate gradually with the strangler approach.

**Q:** Why should microservices not share a database?
**A:** Shared tables couple schema changes and releases, creating a distributed monolith. Each service owns its store and exposes data only through its API or events.

**Q:** What is the difference between a forward proxy and a reverse proxy?
**A:** A forward proxy sits in front of clients and hides them from the internet. A reverse proxy sits in front of servers: it gives one public entry point, terminates TLS and routes to private services.

**Q:** Why do you need a Dockerfile if you use Compose?
**A:** The Dockerfile defines how to build an image; Compose only describes and runs multiple containers. Its `build:` key points at a Dockerfile.

**Q:** Why can a frontend container not call `localhost:5000` to reach the API container?
**A:** Each container has its own network namespace, so `localhost` is the frontend itself. Use the service name on a shared user-defined network, or route through the reverse proxy.

**Q:** Compare ClusterIP, NodePort and LoadBalancer.
**A:** ClusterIP is internal only; NodePort also opens a port on every node; LoadBalancer asks the cloud for a public load balancer. Use ClusterIP behind an Ingress for most apps.

**Q:** Why do we need a Service when a Deployment already exists?
**A:** Pod IPs change whenever pods are replaced. A Service gives a stable name and IP, load balancing, and discovery via label selectors.

**Q:** What is the difference between an Ingress and an Ingress controller?
**A:** The Ingress is a YAML object holding routing rules; the controller is the running proxy that watches those objects and implements them. Without a controller the Ingress does nothing.

**Q:** Why was Gateway API created, and how does it differ from Ingress?
**A:** Ingress had a thin spec, annotation sprawl that is not portable, and no role separation. Gateway API splits GatewayClass, Gateway and HTTPRoute across platform, infra and app teams, and makes weights and rewrites first-class fields.

**Q:** What does an API gateway do that a reverse proxy does not?
**A:** It adds API-level policy: keys or token checks, rate limits and quotas, request transforms, per-caller analytics, versioned products and a developer portal.

**Q:** What problem does a service mesh solve?
**A:** It moves mTLS, retries, metrics and tracing out of application code into sidecar proxies controlled centrally. Istio uses Envoy as the data plane and istiod as the control plane.

**Q:** TLS versus mTLS, and PERMISSIVE versus STRICT?
**A:** TLS authenticates only the server; mTLS makes the client present a certificate too. PERMISSIVE accepts both plain and mTLS traffic for gradual migration; STRICT accepts only mTLS.

**Q:** You labelled a namespace for Istio injection but pods show `1/1`. Why?
**A:** Sidecars are injected at pod creation, so existing pods are untouched. Restart the workloads (`kubectl rollout restart`) and look for `2/2`.

**Q:** Users report 502s after a deploy. How do you debug?
**A:** Walk the chain outward-in: edge logs, Ingress or proxy config, Service endpoints, pod readiness and labels, then app logs. `kubectl get endpoints` and `describe` usually reveal a selector or port mismatch.

**Q:** How do you roll out a risky new version of one service?
**A:** Use a canary: send a small weighted share of traffic (HTTPRoute weights or shared labels) to the new version, watch error rate and latency, then increase or roll back. Blue/green instead swaps a full parallel copy at the cost of double resources.

**Q:** Why add Prometheus when Uptime Kuma already tells you if the site is up?
**A:** Kuma answers up or down from outside; Prometheus gives numbers over time (CPU, memory, latency percentiles) that explain why it is slow. Blackbox probes see outside-in failures, exporters see inside.

**Q:** Where does DAST fit, and why scan an API from its OpenAPI file?
**A:** DAST tests a running app from outside, around the test stage, complementing SAST and manual testing. APIs cannot be crawled, so the spec tells the scanner every endpoint and parameter.

**Q:** Why is exposing the Docker socket dangerous?
**A:** Whoever can talk to the Docker API can start containers with host mounts, which is effectively root on the host. Never publish it unauthenticated; mounting `docker.sock` into a container grants the same power.

## Quiz
### In Docker Compose, how does the `web` service reach the `api` service on the same user-defined network?
- [ ] By calling `http://localhost:5000`
- [x] By using the service name, such as `http://api:5000`
- [ ] By hardcoding the container's current IP address
- [ ] By publishing the API on the host and calling the host's public IP
> Compose networks provide DNS for service names, while `localhost` inside a container points to that container itself.

### What is the main job of a reverse proxy at the edge?
- [ ] To hide the client's identity from websites
- [ ] To build Docker images faster
- [x] To give one public entry point that terminates TLS and routes requests to private services
- [ ] To store the application's database
> A reverse proxy sits in front of servers and forwards requests, which keeps the backends off public ports.

### An Ingress object exists but its ADDRESS is empty and nothing routes. Most likely cause?
- [ ] The Deployment has too many replicas
- [ ] The namespace is named default
- [x] No Ingress controller is installed or the ingress class does not match
- [ ] The Service is ClusterIP
> Ingress is only a set of rules; a controller must watch it and configure a load balancer.

### Which statement about Service types is correct?
- [ ] LoadBalancer works out of the box on minikube with no extra steps
- [ ] ClusterIP is reachable from the internet by default
- [x] ClusterIP is internal only, and LoadBalancer asks the cloud provider for a public load balancer
- [ ] NodePort and ClusterIP are identical
> ClusterIP stays inside the cluster, NodePort adds a node port, and LoadBalancer needs a cloud controller.

### What does Gateway API improve over Ingress?
- [ ] It removes the need for any controller
- [x] It splits roles (GatewayClass, Gateway, HTTPRoute) and makes weights and rewrites first-class fields instead of annotations
- [ ] It only works with AWS
- [ ] It replaces Services and pods
> Gateway API standardises features that Ingress left to controller-specific annotations and separates platform from app ownership.

### A Service routes to nothing. The Deployment is healthy. What do you check first?
- [ ] The cluster's DNS suffix
- [ ] The Docker Hub rate limit
- [x] That the Service selector matches the pod labels and `targetPort` matches the container port
- [ ] The number of nodes
> A Service finds pods only through label selectors, so a mismatch leaves it with no endpoints.

### What problem does mTLS solve inside a cluster?
- [ ] It makes pods start faster
- [ ] It replaces the need for namespaces
- [x] It encrypts service-to-service traffic and makes both sides prove identity
- [ ] It caches database queries
> With mTLS both client and server present certificates, so a compromised pod cannot trivially sniff or impersonate others.

### In Istio, which component is the control plane?
- [ ] The Envoy sidecar
- [x] istiod
- [ ] kube-proxy
- [ ] The Ingress object
> Envoy sidecars carry traffic (data plane), while istiod manages discovery, configuration and certificates.

### Why run the ZAP baseline scan per commit but the full scan on a schedule?
- [ ] The baseline scan finds more bugs
- [ ] The full scan only works on Mondays
- [x] The baseline is fast and passive so it will not slow delivery, while full active scans are slow and intrusive
- [ ] Full scans cannot run in Docker
> Match scan depth to the stage so the pipeline stays quick while deeper testing still happens regularly and on staging.

### Why import an OpenAPI file when scanning an API with DAST?
- [x] APIs cannot be spidered, so the spec tells the scanner every endpoint and parameter
- [ ] It makes the API faster
- [ ] It disables authentication
- [ ] It replaces the need for HTTPS
> Endpoints in an API do not link to each other, so a machine-readable definition is the way to enumerate them.

### What do you gain by also adding Prometheus to a stack that already has Uptime Kuma?
- [ ] A second copy of the up or down check
- [x] Numeric metrics over time, such as CPU, memory and latency percentiles, that explain why something is slow
- [ ] Automatic HTTPS certificates
- [ ] A replacement for Docker volumes
> Kuma tells you if it is alive from outside; Prometheus shows resource trends and latency behind the symptom.

### Recall (Docker): how do Compose services reach each other?
- [ ] By guessing IPs
- [ ] By email
- [x] By service name on a shared network
- [ ] By SSH only
> Compose gives service-name DNS.

### Recall (Kubernetes): what gives pods one stable address?
- [x] A Service
- [ ] A ConfigMap
- [ ] A Namespace
- [ ] A Node
> A Service fronts changing pods.

### Recall (Observability): which pillar follows one request across services?
- [ ] Counters
- [ ] Gauges
- [x] Traces
- [ ] Dashboards
> Traces follow requests.

## Cheat sheet
| Command / term | What it does |
|---|---|
| Monolith | One deployable unit containing all features |
| Microservice | Small service owning one capability, its data and its deploy |
| Bounded context | DDD area where terms have one meaning; a natural service boundary |
| OpenAPI | Machine-readable API contract for docs, mocks, tests and scans |
| `docker compose up --build -d` | Build images and start all services detached |
| `docker compose down -v` | Remove containers, networks and named volumes (data loss) |
| `docker compose logs -f <svc>` | Follow logs for one service |
| User-defined bridge network | Gives containers name-based DNS and isolation |
| Reverse proxy | One public entry point routing to private services |
| Caddy | Reverse proxy with automatic HTTPS |
| `X-Real-IP` / `X-Forwarded-Proto` | Headers that pass the real client IP and scheme to the backend |
| Service (K8s) | Stable name and IP with load balancing for a set of pods |
| ClusterIP / NodePort / LoadBalancer | Internal only / node port / cloud public load balancer |
| Ingress | L7 host and path routing rules to Services |
| Ingress controller | The proxy pod that implements Ingress rules |
| Gateway API | Role-based successor to Ingress: GatewayClass, Gateway, HTTPRoute |
| HTTPRoute weight | Splits traffic by percentage between backends (canary) |
| API gateway | Adds keys, rate limits, quotas, transforms and analytics at the API edge |
| `kubectl get endpoints` | Shows which pod IPs a Service actually selects |
| `kubectl port-forward svc/x 8080:80` | Test a Service directly, bypassing Ingress |
| `curl --resolve host:80:IP url` | Test host-based routing without DNS or hosts edits |
| NetworkPolicy | Pod-level firewall; default-deny plus explicit allows |
| Pod Security Admission | Namespace labels enforcing baseline or restricted standards |
| `--dry-run=server` | Previews a change against the live cluster without applying |
| Sidecar | Helper proxy container in each pod |
| Service mesh | Layer for mTLS, retries and telemetry via sidecars (Istio, Linkerd) |
| PeerAuthentication STRICT | Istio policy that accepts only mTLS traffic |
| Circuit breaker | Stops calling a failing service to fail fast |
| Cache-aside | Read cache then store; on write update store and refresh cache |
| Prometheus / Grafana | Metrics database and scrape engine / dashboards on top |
| Blackbox exporter | Probes endpoints from outside for reachability and latency |
| k6 | Scriptable load test with virtual users and pass/fail thresholds |
| ZAP baseline / API scan | Fast passive scan per commit / spec-driven API scan |

## Go deeper
- Microservices, IoT, and Azure (Bob Familiar, Apress) — microservice properties, boundaries, discovery, public vs admin APIs, API management
- DevOps with Kubernetes — Services, Ingress, NetworkPolicy, canary and blue/green strategies, observability
- DevOps from APIs to z Systems (IBM, For Dummies) — APIs as the bridge between systems of record and engagement, interface testing with virtual services
- Securing DevOps and DevOps from the Trenches — security around the edge, WAF caveats, network segmentation incident lessons
- TryHackMe Microservices Architecture (video walkthrough) — Pod Security Admission, mTLS and Istio sidecar labs
- TryHackMe DAST (video walkthrough) — OWASP ZAP spidering, authenticated scans, API scans and pipeline integration
- Intro to Kubernetes and Kubernetes Services/Ingress/Gateway API videos (course series, KCNA course) — architecture, Service types, Ingress, Gateway API
- Docker, Compose, Caddy and monitoring course material in the DevOps field guide — Compose, volumes, networks, Caddy, Prometheus, Grafana, k6
- https://docs.docker.com/compose/ — Compose file reference
- https://kubernetes.io/docs/concepts/services-networking/ — Service, Ingress, Gateway API, NetworkPolicy
- https://gateway-api.sigs.k8s.io/ — Gateway API concepts and guides
- https://caddyserver.com/docs/ — Caddyfile and automatic HTTPS
- https://istio.io/latest/docs/ — sidecars, PeerAuthentication, mTLS
- https://www.zaproxy.org/docs/ — ZAP scans and Docker usage
