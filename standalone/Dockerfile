FROM oven/bun:1 AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build:standalone

FROM oven/bun:1 AS runtime
WORKDIR /app
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json /app/tsconfig.json ./
COPY --from=build /app/standalone ./standalone
COPY --from=build /app/src ./src
COPY --from=build /app/dist/standalone ./dist/standalone
RUN mkdir -p /home/bun/.verdict-english && chown bun:bun /home/bun/.verdict-english
USER bun
ENV HOST=0.0.0.0 PORT=4310 VERDICT_DATA_DIR=/home/bun/.verdict-english
EXPOSE 4310
CMD ["bun", "standalone/server.ts"]
