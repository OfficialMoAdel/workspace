# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Next.js 15 TypeScript project with Tailwind CSS and shadcn/ui components, configured as a production-ready web application scaffold. The codebase is optimized for AI-powered development with Z.ai.

## Key Commands

### Development
- `npm run dev` - Start development server with nodemon and file watching
- `npm run build` - Build for production
- `npm start` - Start production server
- `npm run lint` - Run ESLint

### Database (Prisma)
- `npm run db:push` - Push schema to database
- `npm run db:generate` - Generate Prisma client
- `npm run db:migrate` - Create and run migrations
- `npm run db:reset` - Reset database

## Code Architecture

### Directory Structure
```
src/
├── app/          # Next.js App Router pages and API routes
├── components/   # Reusable React components (shadcn/ui based)
│   └── ui/      # shadcn/ui primitives
├── hooks/        # Custom React hooks
└── lib/         # Utility functions and configurations
```

### Key Technologies
- **Next.js 15** with App Router
- **TypeScript 5** for full type safety
- **Tailwind CSS 4** for styling
- **shadcn/ui** components built on Radix UI
- **Prisma** ORM for database operations
- **NextAuth.js** for authentication
- **TanStack Query** for data fetching
- **Zustand** for state management
- **Zod** for schema validation

### Notable Features
- Google Sheets analytics dashboard with auto-refresh
- Comprehensive component library with 50+ shadcn/ui components
- Drag-and-drop functionality with DND Kit
- Data tables with TanStack Table
- Charts with Recharts
- Internationalization with Next Intl
- Dark mode support with next-themes

## Development Workflow

### Component Development
Components follow shadcn/ui patterns using Radix UI primitives with custom styling. New components should be added to `src/components/ui/` and reference existing patterns.

### API Routes
Located in `src/app/api/` using Next.js App Router. The Google Sheets API integration shows the pattern for external data fetching.

### Database
Prisma schema is configured with full TypeScript support. Models and migrations should follow the existing patterns in the `prisma/` directory.

### Styling
- Use Tailwind CSS utility classes
- Component variants defined with `cva` (class-variance-authority)
- Dark mode classes use `dark:` prefix
- Animation classes from `tw-animate-css`

### State Management
- Zustand stores for global state
- React Query for server state
- Local component state with useState

## File Conventions
- TypeScript files use `.ts` or `.tsx` extensions
- Components use PascalCase naming
- Hooks use `use` prefix
- Utility functions in `src/lib/`
- Environment variables in `.env.local`