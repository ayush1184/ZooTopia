# Cloudflare Tunnel (API only)

This project uses Vercel for the frontend and a Docker Compose backend running on your Mac mini.
To keep MySQL private, expose **only** the API (`server/index.js`) publicly via Cloudflare Tunnel.

## Preconditions

- Docker Compose is running with an API service bound to `127.0.0.1:3001` (see `docker-compose.yml`).
- You have created (or own) the DNS records for:
  - `api.zoo.ayushkrsingh.work`

## Steps

1. Install and authenticate Cloudflare Tunnel client:

```bash
cloudflared tunnel login
```

2. Create a new tunnel:

```bash
cloudflared tunnel create zoo-api
```

3. Configure routing for the public hostname to the local API.

First, create the DNS record so `api.zoo.ayushkrsingh.work` points to your tunnel:

```bash
cloudflared tunnel route dns zoo-api api.zoo.ayushkrsingh.work
```

Then, in the Cloudflare dashboard for tunnel `zoo-api`, configure a *Published application*:
- Public hostname: `api.zoo.ayushkrsingh.work`
- Service (local): `http://127.0.0.1:3001`

Important: the DNS record and the published application are separate steps; traffic is only proxied once the published application mapping exists and the tunnel is running. (See Cloudflare Tunnel routing + DNS records docs.)

4. Run the tunnel (for local testing):

```bash
cloudflared tunnel run zoo-api
```

## Security notes

- Do **not** publish the MySQL container port to the internet. Your Compose file should not have a `ports:` mapping on the `mysql` service.
- The API endpoints rely on cookie sessions and now include basic rate limiting.
- Prefer leaving `api.zoo...` publicly reachable but consider adding Cloudflare Access later if you want login-gated admin access.

## Verify

Open:
- `https://api.zoo.ayushkrsingh.work/api/animals`

Then try signing in from:
- `https://zoo.ayushkrsingh.work/`

