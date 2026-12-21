
FROM node:22-bookworm-slim

# Install Chromium and required system libraries
RUN apt-get update && apt-get install -y --no-install-recommends \
    chromium \
    ca-certificates \
    fonts-liberation \
    && rm -rf /var/lib/apt/lists/*

# Tell Lighthouse where Chromium is installed
ENV CHROME_PATH=/usr/bin/chromium

WORKDIR /app

# Install Node dependencies
COPY package*.json ./
RUN npm ci

# Copy application files
COPY . .

# Start the backend
CMD ["node", "server.js"]
