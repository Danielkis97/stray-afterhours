# The shared Undercity server (server/undercity.mjs) for Fly.io. Only the server file and ws go in the image.
FROM node:24-alpine
WORKDIR /app
RUN npm init -y >/dev/null && npm install ws@8.21.0 --omit=dev --no-audit --no-fund
COPY undercity.mjs ./
ENV PORT=8080
EXPOSE 8080
USER node
CMD ["node", "undercity.mjs"]
