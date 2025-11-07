\
@echo off
REM Run on Windows (Git Bash recommended)
echo Installing backend dependencies...
npm install

if not exist .env (
  copy .env.example .env
  echo Created .env from .env.example. Edit .env to add your Atlas credentials and API keys.
)

echo Seeding database...
npm run seed

echo Starting backend (in new window)...
start "" cmd /k "npm start"

echo Installing frontend dependencies...
cd client
npm install

echo Starting frontend...
npm run dev
