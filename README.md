# AssetFlow - Enterprise Asset Management System

A full-stack enterprise asset and resource management platform built with React, TypeScript, and Express.

## Project Structure

```
assetflow/
├── frontend/           # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── services/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── types.ts
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   └── tsconfig.json
├── backend/            # Express API server
│   ├── src/
│   │   └── server.ts
│   ├── .data/          # JSON database storage
│   ├── package.json
│   └── tsconfig.json
├── package.json        # Root orchestration scripts
├── .env               # Environment variables
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Install all dependencies (root + frontend + backend)
npm run install:all
```

### Development

```bash
# Run both frontend and backend concurrently
npm run dev

# Or run them separately:
npm run dev:backend    # Runs Express server on http://localhost:3000
npm run dev:frontend   # Runs Vite dev server on http://localhost:5173
```

### Production Build

```bash
npm run build
```

## Features

- **Asset Lifecycle Management**: Register, allocate, return, and retire physical assets
- **Conflict Prevention**: Automatic detection of allocation conflicts with transfer request workflow
- **Resource Booking**: Book meeting rooms, vehicles, and equipment with overlap validation
- **Role-Based Access**: Admin, Asset Manager, Department Head, and Employee roles
- **Dashboard Analytics**: Real-time KPIs and overdue return tracking

## Tech Stack

**Frontend:**
- React 19
- TypeScript
- Vite
- Tailwind CSS
- Lucide React Icons

**Backend:**
- Express 5
- TypeScript
- Rate Limiting
- JSON file-based persistence

## Demo Accounts

| Role | Email |
|------|-------|
| Admin | admin@assetflow.com |
| Asset Manager | manager@assetflow.com |
| Dept Head | depthead@assetflow.com |
| Employee | priya@assetflow.com |
| Employee | rajesh@assetflow.com |
