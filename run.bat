@echo off

echo Starting Ameer Tech Store...

cd backend
start cmd /k "npm install && node server.js"

cd ../frontend
start cmd /k "npm install && npm run dev"

echo Done! Open browser: http://localhost:5173
pause
