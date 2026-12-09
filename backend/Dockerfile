FROM node:20.11-alpine3.18

# Create app directory
WORKDIR /usr/pr_backend

#
COPY package*.json ./

# Install dependencies
RUN npm install -g @nestjs/cli
RUN npm ci

# Copy
COPY . .

# Copy the .env file and set permissions
COPY .nofoz.env /usr/pr_backend/.nofoz.env
RUN chown node:node /usr/pr_backend/.nofoz.env
RUN chown node:node /usr/pr_backend/prisma
RUN chown node:node /usr/pr_backend/src

# Build
RUN npm run prisma:generate
RUN npm run build

# Use the node user from the image (instead of the root user)
USER node

EXPOSE 3000

ENV NODE_ENV=production

CMD [ "node", "dist/src/main.js" ]