FROM oven/bun:1.3.11

WORKDIR /app

# Install dependencies first for better Docker layer caching
COPY package.json ./
COPY bun.lock ./

RUN bun install --frozen-lockfile

# Copy only what the backend needs
COPY server ./server

EXPOSE 3001

ENV NODE_ENV=production

# package.json uses `node server/index.js`, but `bun` is fine to run the script
CMD ["bun", "run", "server"]

