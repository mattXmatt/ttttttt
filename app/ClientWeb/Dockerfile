FROM node:24-alpine

WORKDIR /app

COPY package.json ./

COPY public ./public

RUN npm install

COPY . .

RUN npm run build

EXPOSE 8080

CMD ["npm", "run", "preview"]