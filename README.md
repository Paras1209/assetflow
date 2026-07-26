# AssetFlow - Enterprise Asset Management System

A full-stack enterprise asset and resource management platform built with React, TypeScript, and Express.

## Project Structure

```
assetflow/
├── frontend/              # React + Vite frontend
│   ├── src/
│   │   ├── components/    # React components
│   │   ├── context/       # React context providers
│   │   ├── lib/           # Firebase config
│   │   ├── services/      # API service layer
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── types.ts
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── .env               # Frontend environment variables
│   └── .env.example
├── backend/               # Express API server
│   ├── src/
│   │   └── server.ts
│   ├── .data/             # JSON database storage
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env               # Backend environment variables
│   └── .env.example
├── package.json           # Root workspace manager
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Install all dependencies (uses npm workspaces)
npm install
```

### Development

```bash
# Run frontend only (default)
npm run dev

# Run backend only
npm run dev:backend

# Run frontend explicitly
npm run dev:frontend

# Build both frontend and backend
npm run build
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
