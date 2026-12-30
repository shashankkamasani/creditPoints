# Step 1: run the tests. If the math is wrong, the build stops here.
FROM node:22-alpine AS test
WORKDIR /app
COPY package.json ./
COPY site ./site
COPY tests ./tests
RUN npm test

# Step 2: a small web server with just the site, running without root access.
FROM nginxinc/nginx-unprivileged:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=test /app/site /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=3s CMD wget -q --spider http://127.0.0.1:8080/ || exit 1
