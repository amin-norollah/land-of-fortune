FROM node:20.11-alpine3.18

# Create app directory
WORKDIR /usr/src/app

#
COPY --chown=node:node package*.json ./

# Install dependencies
RUN npm ci

# Copy
COPY --chown=node:node . .

# Use the node user from the image (instead of the root user)
USER node

# Build
RUN npm run build

# Expose the port the app runs on
EXPOSE 3000

# Define environment variable
ENV NODE_ENV=production

# Start the server using the production build
CMD [ "node", "dist/main.js" ]
# ENTRYPOINT ["/bin/sh", "-c", "npm run start:dev"]
