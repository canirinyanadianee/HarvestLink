FROM node:24-slim

ENV NODE_ENV=production \
    PORT=8080

RUN groupadd --system --gid 10001 fieldrelay \
    && useradd --system --uid 10001 --gid fieldrelay \
       --home-dir /nonexistent --shell /usr/sbin/nologin fieldrelay \
    && install -d --owner=10001 --group=10001 --mode=0550 /app/src

WORKDIR /app
COPY --chown=10001:10001 src/server.js ./src/server.js
RUN chmod 0440 /app/src/server.js

USER 10001:10001
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=2s --start-period=2s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:8080/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
