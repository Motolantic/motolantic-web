FROM node:24.22.1 AS build

WORKDIR /app

# Build-time placeholder for Prisma/Wasp; the static client does not connect to it.
ENV DATABASE_URL=postgresql://postgres:postgres@localhost:5432/motolantic_build?schema=public

COPY . .

RUN npm install --global @wasp.sh/wasp-cli@0.26.2 \
    && wasp install \
    && npm ci \
    && wasp compile \
    && wasp build \
    && REACT_APP_API_URL=https://api.motolantic.site npx vite build --config vite.config.ts

FROM nginx:alpine

COPY --from=build /app/.wasp/out/web-app/build/ /usr/share/nginx/html/

RUN printf '%s\n' \
    'server {' \
    '  listen 8080;' \
    '  server_name _;' \
    '  root /usr/share/nginx/html;' \
    '  index index.html;' \
    '  location / {' \
    '    try_files $uri $uri/ /index.html;' \
    '  }' \
    '}' > /etc/nginx/conf.d/default.conf

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
