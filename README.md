# Seatify – Smart Exam Seat Allocation & Datesheet PWA

Production-ready full-stack system for examination seat allocation, datesheet management, and A4 PDF export.

## Stack

- **Frontend** (`/src`) – React 18 + TypeScript + Vite + TailwindCSS + PWA
- **Backend** (`/backend`) – Node.js + TypeScript + Express + MySQL
- **Database** (`/database`) – MySQL schema + sample data

## Features

- 🧮 Smart seat allocation — round-robin + bounded backtracking; same-semester students never sit adjacent (L/R/F/B)
- 📅 Datesheet — auto-sorted, conflict-detection across overlapping slots
- 📄 A4 PDF export — room-wise grids and clean datesheets, college header + HOD signature
- 👨‍🏫 HOD input panel — auto-generates roll numbers (e.g. `01-CSE-2023`)
- 📱 Installable PWA, mobile-first responsive UI

## Run

```bash
# Frontend
npm install && npm run dev          # http://localhost:8080

# Backend
cd backend && cp .env.example .env
npm install && npm run dev          # http://localhost:4000

# Database
mysql -u root -p < database/schema.sql
```

## REST API

| Method | Path                          | Purpose                           |
| ------ | ----------------------------- | --------------------------------- |
| POST   | `/api/generate-rollnos`       | Generate roll numbers             |
| POST   | `/api/allocate-seats`         | Smart seat allocation             |
| POST   | `/api/generate-datesheet`     | Sorted datesheet + conflicts      |
| POST   | `/api/export-pdf/seating`     | A4 seating PDF                    |
| POST   | `/api/export-pdf/datesheet`   | A4 datesheet PDF                  |

The frontend works standalone (in-browser allocation + localStorage). The backend adds MySQL persistence and server-side PDFs.
