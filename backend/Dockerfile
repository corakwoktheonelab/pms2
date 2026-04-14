FROM node:20-alpine

WORKDIR /app

# Install OpenSSL for Prisma engine
RUN apk add --no-cache openssl

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install

# Copy source code
COPY . .

# Generate Prisma client
RUN npx prisma generate

# Build the application
RUN npm run build

# Expose port
EXPOSE 31001

# Set environment
ENV NODE_ENV=production
ENV PORT=31001

# Start the application
CMD ["npm", "run", "start:prod"]
