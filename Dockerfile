FROM node:22-alpine AS build
WORKDIR /app
# git is needed at build time so vite.config.ts can read the commit history
RUN apk add --no-cache git && git config --global --add safe.directory /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG PUBLIC_MAPBOX_TOKEN=placeholder

RUN DATABASE_URL="mysql://user:pass@localhost:3306/db" \
    UPLOAD_DIR="./uploads" \
    OPENAI_API_KEY="build-placeholder" \
    USE_LOCAL_TEST_PHOTO="false" \
    LOCAL_TEST_PHOTO="none" \
    ORIGIN="http://localhost:3000" \
    BETTER_AUTH_SECRET="build-placeholder-build-placeholder-32" \
    BETTER_AUTH_URL="http://localhost:3000" \
    PUBLIC_MAPBOX_TOKEN="$PUBLIC_MAPBOX_TOKEN" \
    npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOST=0.0.0.0
COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/migrate.js ./
RUN mkdir -p /app/uploads
EXPOSE 3000
CMD ["sh", "-c", "node migrate.js && node build"]