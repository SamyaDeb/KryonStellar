---
title: Hosting
sidebar_position: 7
---

# Hosting

```text
browser -> Cloudflare -> tunnel -> VM
                                   web app (Next.js)
                                   WebSocket server
                                   services (PM2)
                                   PostgreSQL (local only)
```

Nothing on the VM listens publicly; the Cloudflare Tunnel dials out. The docs are built into `client/public/docs` and served at `/docs`. Pushes to `main` deploy through `.github/workflows/deploy-production.yml`, which previews the new build on the VM, swaps it in, and restores the previous one if the site is unhealthy. Host setup lives in `kryon-protocol/infra/a1flex/`.
