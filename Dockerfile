FROM node:20-alpine
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install --production
COPY . .
# build client if exists
RUN if [ -d client ]; then \
    cd client && npm install && npm run build; \
    cd ..; \
    fi
EXPOSE 3000
CMD ["node", "dist/index.js"]
