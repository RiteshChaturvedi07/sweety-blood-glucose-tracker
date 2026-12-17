# Sweety — Blood Glucose Tracker

**A little care, every day.**

A full-stack blood glucose tracking application developed for the **Kenpath Junior Full Stack Developer — JavaScript & AI Technical Assignment**.

Sweety enables users to securely record, manage, and analyze their daily blood glucose measurements through a responsive interface, structured reading slots, and calendar-based reports.

![Dashboard](docs/screenshots/dashboard-light.jpeg)

## Highlights

- React and TypeScript frontend with an Express REST API.
- PostgreSQL persistence using Prisma ORM.
- Secure, user-isolated authentication and reading management.
- Daily, month-to-date, and previous-month reports.
- Interactive charts based on persisted readings.
- Server-side pagination and filtering.
- Light, dark, and system themes.
- Responsive desktop and mobile layouts.
- 40 passing automated tests, including PostgreSQL integration tests.
- Synthetic demo data for convenient evaluation.

## Features

### Authentication

- User registration with name, email, and password.
- Email normalization and uniqueness.
- bcrypt password hashing with 12 salt rounds.
- JWT authentication using HttpOnly cookies.
- Session verification, logout, rate limiting, and CSRF protection.

### Blood Glucose Management

Users can create, view, edit, and delete readings for four daily slots:

1. Morning fasting
2. After breakfast
3. After lunch
4. After dinner

The application enforces:

- Required glucose values.
- Integer measurements between 40 and 600 mg/dL.
- No future calendar dates.
- One reading per slot per day.
- A maximum of four readings per day.
- Strict isolation between different users' data.

### Reports and Analytics

| Report | Date Range |
|---|---|
| Daily | Selected calendar date |
| Month-to-date | First day of the selected month through the selected date |
| Previous month | Entire preceding calendar month |

Each report includes the highest reading, lowest reading, average rounded to one decimal place, and total reading count.

Empty datasets display appropriate empty states. Charts use actual persisted readings without fabricating missing measurements.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS |
| UI and Visualization | Recharts, Lucide React, Motion |
| Backend | Node.js, Express.js, TypeScript |
| Database | PostgreSQL, Supabase |
| ORM | Prisma 6.19.3 |
| Authentication | JWT, bcrypt |
| Validation | Zod, React Hook Form |
| Testing | Vitest, Supertest, React Testing Library |
| Tooling | npm, Git, optional PostgreSQL Docker Compose |

## Architecture

Sweety uses a layered client-server architecture.

    React SPA
        |
        | HTTP / REST API
        v
    Express Middleware & Routes
        |
        v
    Controllers
        |
        v
    Services & Validation
        |
        v
    Prisma ORM
        |
        v
    PostgreSQL

The frontend communicates with the Express API using cookie-backed authenticated requests. Business logic, validation, and database access are separated into dedicated backend layers.

Database-level constraints provide additional protection against invalid readings and concurrent duplicate submissions.

## Project Structure

    sweety/
    ├── client/
    │   └── src/
    │       ├── components/
    │       ├── context/
    │       ├── hooks/
    │       ├── pages/
    │       ├── services/
    │       ├── tests/
    │       ├── types/
    │       └── utils/
    ├── server/
    │   ├── prisma/
    │   │   ├── migrations/
    │   │   ├── schema.prisma
    │   │   └── seed.ts
    │   └── src/
    │       ├── controllers/
    │       ├── middleware/
    │       ├── routes/
    │       ├── services/
    │       ├── tests/
    │       ├── utils/
    │       └── validators/
    ├── docs/screenshots/
    ├── .env.example
    ├── .gitignore
    ├── docker-compose.yml
    ├── package.json
    ├── package-lock.json
    ├── server.ts
    └── README.md

## Getting Started

### Prerequisites

- Node.js 24 recommended (locally verified on v24.16.0).
- npm.
- PostgreSQL database or a Supabase PostgreSQL project.
- Git.
- Docker is optional.

### 1. Clone the Repository

    git clone https://github.com/RiteshChaturvedi07/sweety-blood-glucose-tracker.git
    cd sweety-blood-glucose-tracker

### 2. Install Dependencies

    npm ci

### 3. Configure Environment Variables

Windows PowerShell:

    Copy-Item .env.example .env

Linux/macOS:

    cp .env.example .env

Configure DATABASE_URL with your PostgreSQL connection string.

Generate a secure JWT secret:

    node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

Copy the generated value into JWT_SECRET in your local .env file.

| Variable | Description |
|---|---|
| DATABASE_URL | PostgreSQL connection string |
| TEST_DATABASE_URL | Separate PostgreSQL test database |
| JWT_SECRET | Persistent secret for signing authentication tokens |
| JWT_EXPIRES_IN | Token lifetime, defaults to 7d |
| APP_TIMEZONE | Calendar timezone, defaults to Asia/Kolkata |
| PORT | Unified application port, defaults to 3000 |
| COOKIE_SECURE | Set to false for local HTTP; use secure cookies for HTTPS deployments |
| COOKIE_SAME_SITE | Cookie same-site policy |
| CLIENT_ORIGIN | Optional allowed origins for split frontend/backend execution |
| VITE_API_BASE_URL | Optional frontend API base URL |

Never commit real credentials or the .env file.

### 4. Database Setup

Create a PostgreSQL database using a local installation or a hosted provider such as Supabase.

Generate the Prisma Client and apply committed migrations:

    npm run prisma:generate
    npm run prisma:migrate:deploy

Verify the migration status:

    npx prisma migrate status --schema=server/prisma/schema.prisma

### 5. Seed Demo Data

    npm run prisma:seed

The idempotent seed script creates a demonstration user and synthetic glucose readings across the current and previous calendar months.

The seed script was locally verified and generated 157 synthetic readings during assignment testing.

**Default demo credentials**

| Field | Value |
|---|---|
| Email | demo@example.com |
| Password | SweetyDemo@123 |

These credentials are intended exclusively for synthetic demonstration data. Do not use them for real patient information or public production deployments.

### 6. Start the Application

    npm run dev

Open http://localhost:3000.

The unified development server serves both the React frontend and Express API.

Health endpoint:

    http://localhost:3000/api/health

## Production Build

Build the frontend:

    npm run build

Start the production server on Windows PowerShell:

    $env:NODE_ENV = "production"
    npm start

Linux/macOS:

    NODE_ENV=production npm start

Open http://localhost:3000.

Production startup and automatic migration execution were successfully verified on Windows using Node.js 24.

For an internet-facing deployment, configure HTTPS, secure cookies, a strong JWT secret, and appropriate database credentials.

## Optional PostgreSQL Docker Setup

The Docker Compose configuration is intended to provide a local PostgreSQL database.

    docker compose up -d postgres

Configure DATABASE_URL to match the local database credentials and apply migrations.

Docker runtime execution was not verified during final testing. Full frontend and backend containerization is not included in the final submission.

## REST API

### Authentication

| Method | Endpoint |
|---|---|
| POST | /api/auth/register |
| POST | /api/auth/login |
| POST | /api/auth/logout |
| GET | /api/auth/session |
| GET | /api/auth/me |

### Readings

| Method | Endpoint |
|---|---|
| GET | /api/readings |
| GET | /api/readings/:id |
| POST | /api/readings |
| PATCH | /api/readings/:id |
| DELETE | /api/readings/:id |

The reading list supports pagination, date filters, date-range filters, and slot filters.

### Reports

| Method | Endpoint |
|---|---|
| GET | /api/reports/daily?date=YYYY-MM-DD |
| GET | /api/reports/month-to-date?date=YYYY-MM-DD |
| GET | /api/reports/monthly?date=YYYY-MM-DD |

### Health

| Method | Endpoint |
|---|---|
| GET | /api/health |

All reading and report endpoints require authentication and enforce user-specific data access.

## Database Design

The application uses User and Reading models with UUID primary keys.

Important database constraints include:

- Unique user email.
- Composite uniqueness on user_id, date, and slot.
- Native PostgreSQL DATE storage.
- ReadingSlot enumeration.
- Glucose value CHECK constraint between 40 and 600.
- Composite index on user_id and date.

The four-value slot enumeration and composite unique constraint prevent more than four distinct readings per user per calendar day.

## Automated Testing

### Frontend Tests

    npm run test:client

### Backend Tests

Configure TEST_DATABASE_URL with a separate PostgreSQL database and apply the committed migrations to that database before running integration tests.

Never point TEST_DATABASE_URL at a database containing real user information.

    npm run test:server

### Complete Test Suite

    npm test

### TypeScript Validation

    npm run lint

### Verified Results

| Test Suite | Passed |
|---|---:|
| Frontend component tests | 10/10 |
| Backend unit tests | 15/15 |
| PostgreSQL integration tests | 15/15 |
| **Total** | **40/40** |

The test suites cover authentication, password hashing, session cookies, user isolation, CRUD operations, validation boundaries, duplicate-slot handling, concurrent requests, database constraints, pagination, CSRF protection, report calculations, leap years, year transitions, and theme switching.

TypeScript validation, frontend production build, Prisma generation, schema validation, migration execution, and production server startup were also successfully verified.

## Screenshots

### Authentication

![Login](docs/screenshots/Login.jpeg)

![Registration](docs/screenshots/register.jpeg)

### Dashboard — Light Mode

![Light dashboard](docs/screenshots/dashboard-light.jpeg)

### Dashboard — Dark Mode

![Dark dashboard](docs/screenshots/dashboard-dark.jpeg)

### Add Reading

![Reading form](docs/screenshots/add-reading.jpeg)

### Reading History

![History](docs/screenshots/history.jpeg)

### Reports and Analytics

![Reports](docs/screenshots/reports.jpeg)

### Mobile Experience

![Mobile dashboard](docs/screenshots/mobile-dashboard.png)

## Security Considerations

- Passwords are hashed using bcrypt.
- Authentication tokens are stored in HttpOnly cookies.
- Authentication endpoints are rate-limited.
- Origin verification and custom request headers mitigate CSRF risks.
- User identity is derived from the verified authentication session.
- Backend validation is authoritative.
- Database constraints provide additional integrity guarantees.
- Secrets are configured through environment variables.

## Assumptions and Trade-offs

- The default application timezone is Asia/Kolkata.
- Glucose readings represent calendar dates rather than timestamped medical events.
- Reports are relative to the selected reference date.
- Empty report statistics are represented by null values rather than misleading zero measurements.
- JWT cookie authentication is used instead of server-side session storage.
- Seeded readings are entirely synthetic.

## Known Limitations

- npm audit reported four high-severity dependency findings originating from Prisma 6.19.3 and its transitive dependencies, deepmerge-ts and effect.
- An automatic npm audit fix was attempted but did not resolve these findings. Major dependency upgrades were deferred to avoid breaking the verified application. Their exploitability within this application has not been established.
- The frontend production build succeeds but reports a large JavaScript bundle warning.
- Docker runtime execution has not been verified.
- Full application containerization, Redis caching, BullMQ workers, and doctor-role functionality are not implemented.

## Future Improvements

- Upgrade affected dependencies to compatible patched versions.
- Route-level code splitting and bundle optimization.
- Full application Docker containerization.
- Password recovery and email verification.
- CSV/PDF report exports.
- Per-user timezone preferences.
- Doctor access with explicit patient consent.
- Continuous integration and deployment workflows.

## AI-Assisted Development

AI-assisted development tools were used during implementation and refinement. Local testing, database integration, debugging, Windows compatibility fixes, and production verification were performed as part of the final assignment preparation.

## Disclaimer

Sweety is a glucose recording and reporting application. It does not provide medical advice, diagnosis, treatment recommendations, or clinical interpretation of glucose measurements.

## Author

**Ritesh Chaturvedi**

Full Stack Developer | Computer Science Engineering

Developed as part of the Kenpath technical hiring assignment.

## Application Demo

[Watch the application walkthrough] https://drive.google.com/file/d/1aZlOUghpWb-1j5L1FlJttmXZWEtPwH8l/view?usp=sharing