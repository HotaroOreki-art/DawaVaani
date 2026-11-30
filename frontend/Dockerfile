FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
ENV PORT=3000
ENV BACKEND_UPSTREAM=http://backend:8000
ENV BACKEND_HOST_HEADER=\$host
ENV NGINX_ENVSUBST_FILTER=PORT|BACKEND_UPSTREAM|BACKEND_HOST_HEADER
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 3000
