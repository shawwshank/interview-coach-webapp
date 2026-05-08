FROM node:20

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN mkdir -p data
RUN npm run build
RUN ls skill-data/CLAUDE.md && echo "skill-data OK"

EXPOSE 8080
ENV PORT=8080
ENV NODE_ENV=production

CMD ["sh", "-c", "rm -f data/coach.db data/coach.db-shm data/coach.db-wal && npm start"]
