# Winner Walkin - Daily Top 10 Tracker

## Overview

Winner Walkin is a productivity application that helps users track their daily top 10 priorities. The app features a todo-style task management system with date navigation, task reordering, rollover functionality, and a subscription-based access model. Users authenticate via Replit Auth and can subscribe to a Pro plan through Stripe for full feature access ($2.99/month).

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state, local React state for UI
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style variant)
- **Animations**: Framer Motion for smooth transitions and interactions
- **Build Tool**: Vite with custom plugins for Replit integration

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ESM modules
- **API Pattern**: RESTful endpoints defined in shared/routes.ts with Zod validation
- **Build**: esbuild for production bundling with selective dependency bundling for cold start optimization

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: shared/schema.ts (shared between frontend and backend)
- **Tables**: 
  - `todos` - User tasks with date, rank, and completion status
  - `subscriptions` - User subscription status and Stripe IDs
  - `users` - User profiles (Replit Auth managed)
  - `sessions` - Session storage for authentication

### Authentication
- **Provider**: Replit Auth via OpenID Connect
- **Session Storage**: PostgreSQL-backed sessions using connect-pg-simple
- **Implementation**: Passport.js with custom OIDC strategy in server/replit_integrations/auth/

### Payments Integration
- **Provider**: Stripe via Replit Connectors
- **Features**: Subscription management, webhook processing, checkout sessions
- **Sync Library**: stripe-replit-sync for automated webhook and product sync

## External Dependencies

### Third-Party Services
- **Stripe**: Payment processing and subscription management (accessed via Replit Connectors)
- **Replit Auth**: User authentication via OIDC
- **PostgreSQL**: Database (provisioned via Replit)

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `@tanstack/react-query`: Server state management
- `stripe` / `stripe-replit-sync`: Payment integration
- `express-session` / `connect-pg-simple`: Session management
- `passport` / `openid-client`: Authentication
- `framer-motion`: Animations
- `date-fns`: Date manipulation
- `zod`: Schema validation

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Session encryption key
- `REPLIT_DOMAINS`: Deployment domains for webhook URLs
- Stripe credentials are fetched dynamically via Replit Connectors