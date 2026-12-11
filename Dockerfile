FROM node:22-alpine AS build
ARG PUBLIC_MAPBOX_TOKEN
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run db:generate
RUN DATABASE_URL="mysql://user:pass@localhost:3306/db" \
    ORIGIN="http://localhost:3000" \
    BETTER_AUTH_SECRET="build-only-placeholder-0123456789abcdef" \
    BETTER_AUTH_URL="http://localhost:3000" \
    PUBLIC_MAPBOX_TOKEN="$PUBLIC_MAPBOX_TOKEN" \
    OPENAI_API_KEY="build-only-placeholder-0123456789abcdef" \
    UPLOAD_DIR="/app/uploads" \
    USE_LOCAL_TEST_PHOTO="false" \
    LOCAL_TEST_PHOTO="" \
    npm run build
RUN npm prune --omit=dev

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY package.json .
RUN mkdir -p /app/uploads && chown -R node:node /app/uploads
USER node
EXPOSE 3000
CMD ["node", "build"]