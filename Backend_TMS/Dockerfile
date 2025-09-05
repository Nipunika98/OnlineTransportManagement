# Use correct platform
FROM --platform=linux/amd64 node:20-alpine

# Set working directory
WORKDIR /app

# Copy dependencies
COPY package*.json ./

# Install only production dependencies
RUN npm install --omit=dev

# Copy the rest of your app
COPY . .

# Expose your backend port
EXPOSE 8000

# Start the app
CMD ["node", "app.js"]
