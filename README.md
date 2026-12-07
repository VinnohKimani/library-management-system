# Athenaeum — Full-Stack Library Management System

A full-stack patron catalog, borrowing, study space booking, book review, and library administration platform built with **NestJS**, **Prisma**, **PostgreSQL**, and **React (Vite)**.

---

## Live Deployed URLs

- **Frontend (Vercel):** https://library-management-system-blue-two.vercel.app
- **Backend API (Render):** https://library-management-api-0wu7.onrender.com
- **GitHub Repository:** https://github.com/VinnohKimani/library-management-system

> **Demo Accounts for Reviewers (Seeded in Production):**

| Role | Email | Password | Access / Features to Test |
| :--- | :--- | :--- | :--- |
| **Librarian (Admin)** | `librarian@plp.dev` | `librarian123` | Unlocks the **`Admin`** tab (`/admin`) to approve/reject/return borrow requests, auto-calculate overdue fines, manage space bookings, and manage books |
| **Patron** | `patron@plp.dev` | `patron123` | Browse catalog, submit 1–5 star reviews, manage reading list, submit borrow requests, and book study spaces |

---

## UN SDG Alignment — SDG 4: Quality Education

This project directly supports **UN Sustainable Development Goal 4 (Quality Education — Ensure inclusive and equitable quality education and promote lifelong learning opportunities for all)**:

- **Equitable Access to Learning Materials:** Provides a clean, searchable digital catalog where patrons can filter by genre, inspect real-time copy availability, and submit borrow requests online without barriers.
- **Accessible Study Environments:** Enables students and lifelong learners to reserve quiet study pods, collaborative group rooms, and digital media labs with server-side conflict prevention.
- **Community Knowledge Sharing:** Empowers readers to publish 1–5 star ratings and book reviews to guide peers toward high-impact educational resources.
- **Transparent Library Operations:** Gives librarians a dedicated dashboard to approve checkouts, calculate overdue fines fairly, and manage shared study spaces efficiently.

---

## Features

### Patron-Facing Experience
- **Editorial Archival UI & Real Book Covers:** Warm paper-and-ink design system pairing **Fraunces** (editorial serif), **DM Sans**, and **JetBrains Mono** with custom SVG iconography (zero emoji clutter), authentic 2:3 book cover photography (`BookCover.jsx` via `coverUrl` / Open Library Covers API with typographic cloth-bound fallback), toast notifications (`ToastContext`), confirmation dialogs (`ConfirmModal`) on destructive actions, and accessible focus rings.
- **Catalog Browsing & Live Search:** Responsive grid of `BookCard` components with debounced live search (by title or author), genre filtering, sorting (title, author, availability), and animated skeleton loading states.
- **Book Detail Pages:** Full metadata view (ISBN, copy counts, genre description, publication date) plus patron reviews.
- **Per-User Reading List Management:** Context + `useReducer` state (`ADD_BOOK`, `REMOVE_BOOK`, `CLEAR_LIST`, `MERGE_LIST`, `SET_LIST`) isolated per authenticated user (`readingList_<userId>`) in `localStorage`, including guest-to-account reading list merging on login and clean reset on sign-out.
- **Authentication (Email/Password + Google OAuth) & Route Protection:** JWT-based registration and login (`/auth/register`, `/auth/login`, `/auth/google` via `google-auth-library` ID token verification) with rate-limited login (`@nestjs/throttler`) and `ProtectedRoute` guards.
- **Study Space Reservations:** Controlled booking form wired to `GET /spaces`, `POST /bookings`, and `GET /bookings` with real-time `409 Conflict` overlap prevention.

### Librarian / Admin Operations
- **Role-Based Access Control (RBAC):** `JwtAuthGuard` + `RolesGuard` restricting catalog mutations, borrow status updates, and admin views to `LIBRARIAN` accounts.
- **Borrow Request Tracking & Fine Calculation:** Tracks lifecycle (`PENDING` → `APPROVED` → `BORROWED` → `RETURNED`) and automatically computes overdue fines (`calculateFine(dueDate, returnDate, ratePerDay)`).
- **Admin Dashboard (`client/src/pages/AdminDashboardPage.jsx`):** Tabbed UI for approving/rejecting/returning borrow requests with fine visibility and managing facility bookings.

### Advanced Feature: Book Reviews & Star Ratings
- **Backend (`api/src/reviews/`):**
  - `GET /books/:bookId/reviews` — Lists reviews with computed `averageRating` and `reviewCount`.
  - `POST /books/:bookId/reviews` — Authenticated patrons submit 1–5 star ratings and comments (`CreateReviewDto`), enforcing one review per patron per book (`409 Conflict`).
  - `DELETE /reviews/:id` — Allows review owners or `LIBRARIAN` users to remove reviews (`403 Forbidden` otherwise).
- **Frontend:** Star rating averages on catalog `BookCard`s and an interactive star-picker review composer + delete controls on `BookDetail`.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, React Router DOM v6, Vite 6, Editorial CSS (Fraunces, DM Sans, JetBrains Mono), Google Identity Services |
| **Backend** | NestJS 11, TypeScript 5, Passport JWT, `google-auth-library`, `class-validator`, `@nestjs/throttler`, `bcrypt` |
| **Database & ORM** | PostgreSQL (Neon), Prisma ORM 6 |
| **Testing** | Jest 30, `ts-jest`, `@nestjs/testing`, Supertest |
| **Deployment** | Vercel (Frontend), Render (Backend), Neon (Managed PostgreSQL) |

---

## Folder Structure

```text
library-management-system/
├── api/                          # NestJS backend
│   ├── prisma/
│   │   ├── migrations/           # Prisma SQL migrations
│   │   ├── schema.prisma         # Database schema (User, Genre, Book, Review, BorrowRequest, Space, Booking)
│   │   └── seed.ts               # Idempotent seed script (users, genres, books, spaces, reviews)
│   ├── src/
│   │   ├── auth/                 # JWT auth, Passport strategy, RolesGuard & unit tests
│   │   ├── bookings/             # Space booking CRUD + overlap conflict check & unit tests
│   │   ├── books/                # Catalog CRUD + search/pagination
│   │   ├── borrow-requests/      # Borrow tracking, fine-calculator.ts & unit tests
│   │   ├── genres/               # Genre CRUD
│   │   ├── prisma/               # PrismaModule & PrismaService
│   │   ├── reviews/              # Reviews & star ratings API & unit tests
│   │   ├── spaces/               # Study spaces API
│   │   ├── users/                # User profile endpoint
│   │   ├── app.module.ts
│   │   └── main.ts               # Global ValidationPipe & CORS configuration
│   └── test/
│       ├── app.e2e-spec.ts       # E2E integration tests (Supertest)
│       └── jest-e2e.json
├── client/                       # React + Vite frontend
│   ├── public/_redirects         # Netlify SPA fallback
│   ├── src/
│   │   ├── components/           # Navbar, BookCard, BookCover, BookGrid, SearchBar, GoogleSignInButton, ConfirmModal, Icons, ProtectedRoute
│   │   ├── context/              # ReadingListContext, ToastContext
│   │   ├── pages/                # HomePage, BookDetail, LoginPage, RegisterPage, ReadingListPage, SpaceBookingPage, AdminDashboardPage
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── vercel.json               # Vercel SPA rewrite rules
├── docs/
│   └── postman_collection.json   # API Postman collection
├── README.md
├── DEPLOYMENT.md
└── CONTRIBUTIONS.md
```

---

## Local Setup Instructions

### Prerequisites
- Node.js 20+ and npm
- PostgreSQL database (local or Neon)

### 1. Clone the Repository
```bash
git clone https://github.com/VinnohKimani/library-management-system.git
cd library-management-system
```

### 2. Backend Setup (`api/`)
```bash
cd api
npm install
cp .env.example .env
# Update .env with your DATABASE_URL, DIRECT_URL, JWT_SECRET, and FRONTEND_URL

npx prisma migrate deploy
npm run prisma:seed
npm run start:dev
```
The API will run at `http://localhost:3000`.

### 3. Frontend Setup (`client/`)
```bash
cd ../client
npm install
cp .env.example .env
# Ensure VITE_API_URL=http://localhost:3000

npm run dev
```
The frontend will run at `http://localhost:5173`.

---

## API Endpoints Overview

- **Auth:** `POST /auth/register`, `POST /auth/login`, `POST /auth/google` (Google ID token verification)
- **Users:** `GET /users/profile` (JWT)
- **Genres:** `GET /genres`, `GET /genres/:id`, `POST /genres`, `PATCH /genres/:id`, `DELETE /genres/:id`
- **Books:** `GET /books` (`genreId`, `search`, `page`, `limit`), `GET /books/:id`, `POST /books` (`LIBRARIAN`), `PATCH /books/:id` (`LIBRARIAN`), `DELETE /books/:id` (`LIBRARIAN`)
- **Reviews:** `GET /books/:bookId/reviews`, `POST /books/:bookId/reviews` (JWT), `DELETE /reviews/:id` (Owner / `LIBRARIAN`)
- **Borrow Requests:** `POST /borrow-requests` (JWT), `GET /borrow-requests` (JWT / `LIBRARIAN`), `PATCH /borrow-requests/:id` (`LIBRARIAN`)
- **Spaces & Bookings:** `GET /spaces`, `POST /spaces` (`LIBRARIAN`), `POST /bookings` (JWT, overlap check), `GET /bookings` (JWT / `LIBRARIAN`), `PATCH /bookings/:id` (JWT)

See [`docs/postman_collection.json`](./docs/postman_collection.json) for sample requests.

---

## Running Tests

```bash
cd api

# Unit tests (6 suites, 27 tests)
npm test

# End-to-End tests (1 suite, 9 integration flows)
npm run test:e2e

# TypeScript compilation check
npx tsc --noEmit
```

---

## Screenshots

### 1. Catalog Home (Editorial UI, Real Book Covers, Search, Genre Filter & Ratings)
![Catalog Home](docs/screenshots/catalog-home.jpg)

### 2. Book Detail & Reader Reviews Composer
![Book Detail](docs/screenshots/book-detail.jpg)

### 3. Reading List & Checkout Summary
![Reading List](docs/screenshots/reading-list.jpg)

### 4. Study Space Reservation Confirmation
![Space Booking](docs/screenshots/space-booking.jpg)

### 5. Librarian Circulation & Facility Desk (`/admin`)
![Admin Dashboard](docs/screenshots/admin-dashboard.jpg)

---

## Schema Decisions

### Normalized Genre Reference vs. Embedding
In `api/prisma/schema.prisma`, the `Book` model references `Genre` via a foreign key (`genreId`) rather than embedding genre strings directly inside each book document:
- **Data Integrity & Normalization:** Prevents inconsistent naming (e.g., `"Sci-Fi"` vs `"Science Fiction"`).
- **Maintainability:** Renaming or updating a genre description only updates one row in the `Genre` table.
- **Relational Queries:** Enables indexed filtering and relational aggregations across books and genres.
