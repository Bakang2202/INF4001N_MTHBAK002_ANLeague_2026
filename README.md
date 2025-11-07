# INF4001N_MTHBAK002_ANLeague_2026

This repository contains the backend (Node.js + Express + Mongoose) and the frontend (React + Vite + Tailwind) for the African Nations League entrance exam assignment.

## Structure
- backend root: (server files)
- client/: React + Vite frontend

## Important (MongoDB Atlas)
This project is configured to use MongoDB Atlas. Update `.env` (or create one) at the repo root with your Atlas connection string:

MONGO_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/anleague_demo

You must also set:
OPENAI_API_KEY=...
SMTP_HOST=...
SMTP_PORT=...
SMTP_USER=...
SMTP_PASS=...
SMTP_FROM=...

## Quick setup (Windows / Linux / Mac)
1. Install Node.js (v18+)
2. Create a MongoDB Atlas free cluster and a DB user with readWrite on `anleague_demo`
3. Copy the Atlas connection string into `.env` (see .env.example)
4. From repo root:
   npm install
   npm run seed
   npm start

5. Start frontend:
   cd client
   npm install
   npm run dev

Frontend runs on http://localhost:5173 (Vite). Backend runs on http://localhost:3000

## Seeded accounts (for graders)
- Admin: admin@anleague.edu / AdminPass123!
- Representatives: ammarcanani@gmail.com, elsje.scott@uct.ac.za (Password123!)

## Submission
Zip the repo folder and upload as `INF4001N_MTHBAK002_ANLeague_2026.zip`
