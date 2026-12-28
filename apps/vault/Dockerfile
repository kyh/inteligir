# The vault server, built from the repository's root:
#   docker build -f apps/vault/Dockerfile .
# Obsidian's client is theirs and not licensed to pass on, so never push this image anywhere public.
FROM node:26-slim AS build
RUN npm install --global pnpm@12.30.1
WORKDIR /repo
COPY .pnpmfile.mjs package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY patches patches
COPY apps/vault apps/vault
RUN pnpm install --frozen-lockfile --prod --filter @repo/vault

FROM node:26-slim
RUN apt-get update \
  && apt-get install --yes --no-install-recommends ca-certificates git \
  && rm -rf /var/lib/apt/lists/*
COPY --from=build /repo /repo
WORKDIR /repo/apps/vault
ENV NODE_ENV=production DATA_DIR=/data PORT=8080
EXPOSE 8080
# Root, because the disk a host mounts at /data belongs to root.
CMD ["node", "src/main.ts"]
