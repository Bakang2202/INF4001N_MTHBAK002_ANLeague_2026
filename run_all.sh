#!/bin/bash
# Run on Mac/Linux
set -e

echo "Installing backend dependencies..."
npm install

echo "Creating .env from example (please edit MONGO_URI with your Atlas URI)..."
if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example. Edit .env to add your Atlas credentials and API keys."
fi

echo "Seeding database..."
npm run seed

echo "Starting backend (in background)..."
npm start &

echo "Installing frontend dependencies..."
cd client
npm install

echo "Starting frontend..."
npm run dev
