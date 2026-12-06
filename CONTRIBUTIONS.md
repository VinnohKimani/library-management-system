# Individual Contributions Log

**Project:** Athenaeum — Library Management System (PLP Full-Stack Capstone)  
**Repository:** https://github.com/VinnohKimani/library-management-system  
**Team Structure:** Solo Implementation (covering Team Lead / PM, Backend Lead, Frontend Lead, and QA & Deployment Lead)

---

## Contributor: Vincent Kimani (`@VinnohKimani`)

**Roles Covered:** Project Lead, Backend Developer, Frontend Developer, QA & Deployment Engineer

### Summary of Work Personally Built

1. **Backend Architecture, Database & Auth (`api/`)**
   - Designed the relational PostgreSQL schema in `api/prisma/schema.prisma` (`User`, `Genre`, `Book`, `Review`, `BorrowRequest`, `Space`, `Booking`, plus `Role`, `BorrowStatus`, and `BookingStatus` enums) and created Prisma migrations + idempotent seed data (`api/prisma/seed.ts`).
   - Built NestJS modules for `AuthModule` (JWT authentication, `bcrypt` password hashing, `@nestjs/throttler` login rate limiting, `JwtAuthGuard`, `RolesGuard`), `UsersModule`, `GenresModule`, and `BooksModule` (search, genre filtering, pagination, and librarian RBAC).
   - Implemented `BorrowRequestsModule` with lifecycle status updates and a pure, typed `calculateFine(dueDate, returnDate, ratePerDay)` calculator (`api/src/borrow-requests/fine-calculator.ts`).
   - Implemented `SpacesModule` and `BookingsModule` with server-side overlap conflict detection via Prisma `findFirst`, throwing `409 ConflictException` on overlapping reservations.
   - Built the Capstone Advanced Feature — **Book Reviews & Star Ratings** (`api/src/reviews/`) with `GET /books/:bookId/reviews` (average rating + count), `POST /books/:bookId/reviews` (duplicate guard + DTO validation), and `DELETE /reviews/:id` (owner or librarian authorization).

2. **Frontend Catalog, State Management & Admin UI (`client/`)**
   - Built the React + Vite patron portal (`HomePage.jsx`, `BookGrid.jsx`, `BookCard.jsx`, `SearchBar.jsx` with debounced search, `BookDetail.jsx` with skeleton loading states).
   - Implemented `ReadingListContext.jsx` using `useReducer` (`ADD_BOOK`, `REMOVE_BOOK`, `CLEAR_LIST`, `MERGE_LIST`) with `localStorage` persistence and guest-to-account merging on login (`LoginPage.jsx`, `RegisterPage.jsx`).
   - Built `ProtectedRoute.jsx`, `Navbar.jsx` (live reading list counter badge and role-aware Admin link), `ReadingListPage.jsx` (connected to `POST /borrow-requests`), and `SpaceBookingPage.jsx` (connected to `GET /spaces`, `POST /bookings`, and `GET /bookings` with conflict error handling).
   - Built `AdminDashboardPage.jsx` allowing librarians to approve, check out, and mark books returned (displaying auto-calculated fines) and manage facility bookings.
   - Integrated interactive 1–5 star rating picker, average star rating badges, and review deletion into `BookCard.jsx` and `BookDetail.jsx`.

3. **Testing, Git Workflow & Production Deployment**
   - Organized capstone integration and feature delivery using feature branches and GitHub Pull Requests merged into `main`:
     - **PR #1 (`feat/wire-apis-and-production-config`):** Wired live spaces/bookings APIs, hardened reading list requests, updated seed data, and added production CORS/build/SPA configs.
     - **PR #2 (`feat/book-reviews-and-ratings`):** Delivered Book Reviews & Star Ratings end-to-end across NestJS and React.
     - **PR #3 (`test/unit-and-e2e-suite`):** Added mocked-Prisma unit tests (`roles.guard.spec.ts`, `bookings.service.spec.ts`, `borrow-requests.service.spec.ts`, `reviews.service.spec.ts`, `fine-calculator.spec.ts` — 5 suites, 23 tests) and Supertest E2E tests (`api/test/app.e2e-spec.ts` — 8 integration flows).
     - **PR #4 (`docs/capstone-documentation`):** Authored `README.md`, `DEPLOYMENT.md`, and `CONTRIBUTIONS.md`.
   - Provisioned Neon PostgreSQL, ran production migrations and seeding, and deployed the frontend to Vercel and backend to Render.
