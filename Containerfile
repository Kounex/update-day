FROM node:24.23.0-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f AS base

# openssl: needed by the Prisma schema engine (migrate deploy at startup).
RUN apt-get update \
    && apt-get install --no-install-recommends -y \
    tini \
    openssl \
    ca-certificates \
    && apt-get autoclean \
    && apt-get autoremove \
    && rm -rf /var/lib/apt/lists/*

# Yarn 1, installed explicitly: Node 25+ images no longer bundle yarn or corepack, so
# the build must not rely on the copy that node:24 still ships (same version, overwritten).
RUN npm install -g --force yarn@1.22.22 && yarn --version

# Puppeteer's own postinstall script downloads a Chrome build for every `yarn install`
# it's part of. We don't need that in the dependencies/builder stages (their filesystem
# is discarded - only dist and the prod node_modules get copied into the runner stage),
# so skip it here and download for real, once, in the runner stage below.
ENV PUPPETEER_SKIP_DOWNLOAD=true

# Install dependencies
FROM base AS dependencies

WORKDIR /usr/app

COPY package.json .
COPY yarn.lock .

RUN yarn install --prod --frozen-lockfile
RUN cp -R node_modules /usr/app/prod_node_modules

RUN yarn install --frozen-lockfile

FROM dependencies AS builder

COPY . .

RUN yarn prisma generate
RUN yarn build

# Only keep what's necessary to run
FROM base AS runner

WORKDIR /usr/app

# The unprivileged user everything (including Chrome) runs as. Created first and with a
# fixed uid/gid, so no package installed below can take 997 - existing installs keep their
# data dir owned by 997:997 on the host, and a different uid would lock the bot out of it.
RUN groupadd -r -g 997 pptruser && useradd -r -u 997 -g pptruser -G audio,video pptruser \
    && mkdir -p /home/pptruser/Downloads \
    && chown -R pptruser:pptruser /home/pptruser

COPY --from=builder /usr/app/dist ./dist
COPY --from=dependencies /usr/app/prod_node_modules node_modules

COPY . .

ARG COMMIT_HASH=unknown
ARG BUILD_DATE

ENV DATA_DIR=/data
ENV NODE_ENV=production
ENV COMMIT_HASH=$COMMIT_HASH
ENV BUILD_DATE=$BUILD_DATE
# Shared location (not root's home), readable by pptruser at runtime.
ENV PUPPETEER_CACHE_DIR=/usr/app/.cache/puppeteer

# Fonts for major non-Latin scripts (Chinese, Japanese, Arabic, Hebrew, Thai, ...), so
# pages using them render their text - and screenshots don't show boxes. Plus unzip, which
# Puppeteer unpacks the Chrome download with.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
    fonts-ipafont-gothic fonts-wqy-zenhei fonts-thai-tlwg fonts-kacst fonts-freefont-ttf \
    unzip \
    && rm -rf /var/lib/apt/lists/*

# Download the Chrome build Puppeteer launches, plus exactly the system libraries it needs
# (--install-deps), at build time - instead of on every container start, and instead of
# installing a whole second browser (google-chrome-stable) just for its dependencies.
ENV PUPPETEER_SKIP_DOWNLOAD=false
RUN apt-get update \
    && npx puppeteer browsers install chrome --install-deps \
    && rm -rf /var/lib/apt/lists/* \
    && chown -R pptruser:pptruser ./node_modules ./package.json /usr/app/.cache

# Run everything after as non-privileged user.
USER pptruser

# The scheduler writes a timestamp every 15 s while it runs and Discord is connected.
HEALTHCHECK --interval=60s --timeout=10s --start-period=3m --retries=3 \
    CMD ["node", "-e", "const t = Number(require('fs').readFileSync(process.env.HEARTBEAT_FILE || '/tmp/update-day-heartbeat', 'utf8')); process.exit(Date.now() - t < 180000 ? 0 : 1)"]

ENTRYPOINT ["/usr/bin/tini", "--"]
CMD ["node", "--enable-source-maps", "dist/scripts/migrate-and-start.js"]
