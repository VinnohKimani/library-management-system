import { describe, it, expect, beforeAll, afterAll, beforeEach, jest } from '@jest/globals';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { BookingStatus, BorrowStatus, Role } from '@prisma/client';
import request = require('supertest');

jest.mock('bcrypt', () => ({
  hash: async (plain: string) => `hashed:${plain}`,
  compare: async (plain: string, hashed: string) => hashed === `hashed:${plain}`,
}));

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * In-memory Prisma mock backing our E2E suite so all NestJS guards, DTO pipes,
 * controllers, and services are exercised over real HTTP without requiring an
 * external PostgreSQL daemon during CI/local test runs.
 */
function createInMemoryPrisma() {
  const genres = [{ id: 'genre-1', name: 'Science Fiction', description: 'Sci-Fi' }];
  const users = [
    { id: 'patron-1', email: 'patron@plp.dev', name: 'John Patron', role: Role.PATRON },
    { id: 'patron-2', email: 'patron2@plp.dev', name: 'Jane Patron', role: Role.PATRON },
    { id: 'librarian-1', email: 'librarian@plp.dev', name: 'Chief Librarian', role: Role.LIBRARIAN },
  ];
  const books: any[] = [
    {
      id: 'book-1',
      title: 'Dune',
      author: 'Frank Herbert',
      isbn: '978-0441172719',
      totalCopies: 5,
      availableCopies: 5,
      genreId: 'genre-1',
      genre: genres[0],
      reviews: [],
      createdAt: new Date(),
    },
  ];
  const spaces = [
    { id: 'space-1', name: 'Quiet Study Pod A', capacity: 1, location: '1st Floor' },
  ];
  const borrowRequests: any[] = [];
  const bookings: any[] = [];
  const reviews: any[] = [];

  return {
    reset() {
      users.splice(3);
      books.splice(1);
      borrowRequests.length = 0;
      bookings.length = 0;
      reviews.length = 0;
    },
    user: {
      findUnique: async ({ where }: any) =>
        users.find((u) => (where.email ? u.email === where.email : u.id === where.id)) || null,
      findFirst: async ({ where }: any) => {
        if (where?.OR) {
          return (
            users.find((u: any) =>
              where.OR.some(
                (cond: any) =>
                  (cond.googleId && u.googleId === cond.googleId) ||
                  (cond.email && u.email === cond.email),
              ),
            ) || null
          );
        }
        return null;
      },
      create: async ({ data }: any) => {
        const created = {
          id: `user-${users.length + 1}`,
          ...data,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        users.push(created);
        return created;
      },
      update: async ({ where, data }: any) => {
        const idx = users.findIndex((u) => u.id === where.id);
        users[idx] = { ...users[idx], ...data };
        return users[idx];
      },
    },
    book: {
      findMany: async () => books,
      findUnique: async ({ where }: any) => books.find((b) => b.id === where.id) || null,
      create: async ({ data }: any) => {
        const created = {
          id: `book-${books.length + 1}`,
          ...data,
          genre: genres[0],
          reviews: [],
          createdAt: new Date(),
        };
        books.push(created);
        return created;
      },
    },
    space: {
      findMany: async () => spaces,
      findUnique: async ({ where }: any) => spaces.find((s) => s.id === where.id) || null,
    },
    borrowRequest: {
      create: async ({ data }: any) => {
        const created = {
          id: `br-${borrowRequests.length + 1}`,
          ...data,
          fineAmount: 0,
          borrowDate: null,
          returnDate: null,
          createdAt: new Date(),
        };
        borrowRequests.push(created);
        return created;
      },
      findUnique: async ({ where }: any) =>
        borrowRequests.find((r) => r.id === where.id) || null,
      findMany: async ({ where }: any = {}) => {
        if (!where) return borrowRequests;
        return borrowRequests.filter((r) =>
          Object.entries(where).every(([k, v]) => (r as any)[k] === v),
        );
      },
      update: async ({ where, data }: any) => {
        const idx = borrowRequests.findIndex((r) => r.id === where.id);
        borrowRequests[idx] = { ...borrowRequests[idx], ...data };
        return borrowRequests[idx];
      },
    },
    booking: {
      findFirst: async ({ where }: any) => {
        return (
          bookings.find((b) => {
            if (b.spaceId !== where.spaceId) return false;
            if (where.status?.not && b.status === where.status.not) return false;
            const ltEnd = where.startTime?.lt ? b.startTime < where.startTime.lt : true;
            const gtStart = where.endTime?.gt ? b.endTime > where.endTime.gt : true;
            return ltEnd && gtStart;
          }) || null
        );
      },
      create: async ({ data }: any) => {
        const created = {
          id: `bk-${bookings.length + 1}`,
          ...data,
          space: spaces.find((s) => s.id === data.spaceId),
          user: users.find((u) => u.id === data.userId),
          createdAt: new Date(),
        };
        bookings.push(created);
        return created;
      },
      findMany: async ({ where }: any = {}) => {
        if (!where?.userId) return bookings;
        return bookings.filter((b) => b.userId === where.userId);
      },
      findUnique: async ({ where }: any) => bookings.find((b) => b.id === where.id) || null,
      update: async ({ where, data }: any) => {
        const idx = bookings.findIndex((b) => b.id === where.id);
        bookings[idx] = { ...bookings[idx], ...data };
        return bookings[idx];
      },
    },
    review: {
      findMany: async ({ where }: any) => reviews.filter((r) => r.bookId === where.bookId),
      findFirst: async ({ where }: any) =>
        reviews.find((r) => r.bookId === where.bookId && r.userId === where.userId) || null,
      findUnique: async ({ where }: any) => reviews.find((r) => r.id === where.id) || null,
      create: async ({ data }: any) => {
        const created = {
          id: `rev-${reviews.length + 1}`,
          ...data,
          user: users.find((u) => u.id === data.userId),
          createdAt: new Date(),
        };
        reviews.push(created);
        return created;
      },
      delete: async ({ where }: any) => {
        const idx = reviews.findIndex((r) => r.id === where.id);
        const [removed] = reviews.splice(idx, 1);
        return removed;
      },
    },
  };
}

describe('Library Management System API (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let prismaMock: ReturnType<typeof createInMemoryPrisma>;
  let patronToken: string;
  let patron2Token: string;
  let librarianToken: string;

  beforeAll(async () => {
    prismaMock = createInMemoryPrisma();

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();

    jwtService = moduleFixture.get<JwtService>(JwtService);

    patronToken = jwtService.sign({
      sub: 'patron-1',
      email: 'patron@plp.dev',
      role: Role.PATRON,
    });
    patron2Token = jwtService.sign({
      sub: 'patron-2',
      email: 'patron2@plp.dev',
      role: Role.PATRON,
    });
    librarianToken = jwtService.sign({
      sub: 'librarian-1',
      email: 'librarian@plp.dev',
      role: Role.LIBRARIAN,
    });
  });

  beforeEach(() => {
    prismaMock.reset();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Auth Flow (/auth/register & /auth/login)', () => {
    it('registers a new patron, rejects duplicate email (409), and logs in with JWT', async () => {
      const regRes = await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'New Patron',
          email: 'newpatron@plp.dev',
          password: 'password123',
        })
        .expect(201);

      expect(regRes.body.access_token).toBeDefined();
      expect(regRes.body.user.email).toBe('newpatron@plp.dev');

      await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          name: 'Duplicate Patron',
          email: 'newpatron@plp.dev',
          password: 'password123',
        })
        .expect(409);

      const loginRes = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'newpatron@plp.dev',
          password: 'password123',
        })
        .expect(200);

      expect(loginRes.body.access_token).toBeDefined();

      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'newpatron@plp.dev',
          password: 'wrongpassword',
        })
        .expect(401);
    });

    it('POST /auth/google rejects missing credential with 400 Bad Request', async () => {
      await request(app.getHttpServer())
        .post('/auth/google')
        .send({})
        .expect(400);
    });
  });

  describe('Catalog & RBAC Role Checks (/books)', () => {
    it('GET /books returns catalog books publicly', async () => {
      const res = await request(app.getHttpServer()).get('/books').expect(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body[0].title).toBe('Dune');
    });

    it('POST /books rejects unauthenticated requests with 401', async () => {
      await request(app.getHttpServer())
        .post('/books')
        .send({ title: 'Unauthorized Book', author: 'Test', isbn: '123', genreId: 'genre-1' })
        .expect(401);
    });

    it('POST /books rejects PATRON role with 403 Forbidden', async () => {
      await request(app.getHttpServer())
        .post('/books')
        .set('Authorization', `Bearer ${patronToken}`)
        .send({
          title: 'Forbidden Book',
          author: 'Test Author',
          isbn: '978-0000000001',
          totalCopies: 2,
          genreId: 'genre-1',
        })
        .expect(403);
    });

    it('POST /books allows LIBRARIAN to create a book', async () => {
      const res = await request(app.getHttpServer())
        .post('/books')
        .set('Authorization', `Bearer ${librarianToken}`)
        .send({
          title: 'Hyperion',
          author: 'Dan Simmons',
          isbn: '978-0553283686',
          totalCopies: 3,
          genreId: 'genre-1',
        })
        .expect(201);

      expect(res.body.title).toBe('Hyperion');
      expect(res.body.availableCopies).toBe(3);
    });
  });

  describe('Borrow Requests & Overdue Fine Calculation (/borrow-requests)', () => {
    it('allows a patron to create a borrow request, blocks patron PATCH (403), and calculates overdue fines on librarian RETURNED', async () => {
      // 1. Patron creates borrow request with explicit dueDate
      const createRes = await request(app.getHttpServer())
        .post('/borrow-requests')
        .set('Authorization', `Bearer ${patronToken}`)
        .send({
          bookId: 'book-1',
          dueDate: '2026-12-01T12:00:00.000Z',
        })
        .expect(201);

      const requestId = createRes.body.id;
      expect(createRes.body.status).toBe(BorrowStatus.PENDING);

      // 2. Patron cannot approve/update borrow status (403 Forbidden)
      await request(app.getHttpServer())
        .patch(`/borrow-requests/${requestId}`)
        .set('Authorization', `Bearer ${patronToken}`)
        .send({ status: BorrowStatus.APPROVED })
        .expect(403);

      // 3. Librarian marks book as returned 3 days late -> fineAmount = 3
      const returnRes = await request(app.getHttpServer())
        .patch(`/borrow-requests/${requestId}`)
        .set('Authorization', `Bearer ${librarianToken}`)
        .send({
          status: BorrowStatus.RETURNED,
          returnDate: '2026-12-04T12:00:00.000Z',
        })
        .expect(200);

      expect(returnRes.body.status).toBe(BorrowStatus.RETURNED);
      expect(returnRes.body.fineAmount).toBe(3);
    });
  });

  describe('Space Bookings & Overlap Conflict Detection (/bookings)', () => {
    it('creates a booking and rejects overlapping reservations with 409 Conflict', async () => {
      // 1. Initial booking 10:00 - 12:00 succeeds
      const firstRes = await request(app.getHttpServer())
        .post('/bookings')
        .set('Authorization', `Bearer ${patronToken}`)
        .send({
          spaceId: 'space-1',
          startTime: '2026-12-15T10:00:00.000Z',
          endTime: '2026-12-15T12:00:00.000Z',
          purpose: 'Group study',
        })
        .expect(201);

      expect(firstRes.body.status).toBe(BookingStatus.CONFIRMED);

      // 2. Overlapping booking 11:00 - 13:00 fails with 409 Conflict
      await request(app.getHttpServer())
        .post('/bookings')
        .set('Authorization', `Bearer ${patron2Token}`)
        .send({
          spaceId: 'space-1',
          startTime: '2026-12-15T11:00:00.000Z',
          endTime: '2026-12-15T13:00:00.000Z',
        })
        .expect(409);

      // 3. Non-overlapping adjacent booking 12:00 - 14:00 succeeds
      await request(app.getHttpServer())
        .post('/bookings')
        .set('Authorization', `Bearer ${patron2Token}`)
        .send({
          spaceId: 'space-1',
          startTime: '2026-12-15T12:00:00.000Z',
          endTime: '2026-12-15T14:00:00.000Z',
        })
        .expect(201);
    });
  });

  describe('Book Reviews & Star Ratings (/books/:bookId/reviews)', () => {
    it('validates ratings, prevents duplicate reviews, computes average, and enforces delete ownership', async () => {
      // Invalid rating (> 5) rejected by ValidationPipe
      await request(app.getHttpServer())
        .post('/books/book-1/reviews')
        .set('Authorization', `Bearer ${patronToken}`)
        .send({ rating: 6, comment: 'Too high' })
        .expect(400);

      // Valid review creation
      const createRes = await request(app.getHttpServer())
        .post('/books/book-1/reviews')
        .set('Authorization', `Bearer ${patronToken}`)
        .send({ rating: 5, comment: 'Fantastic sci-fi classic!' })
        .expect(201);

      const reviewId = createRes.body.id;

      // Duplicate review by same user -> 409 Conflict
      await request(app.getHttpServer())
        .post('/books/book-1/reviews')
        .set('Authorization', `Bearer ${patronToken}`)
        .send({ rating: 4, comment: 'Second try' })
        .expect(409);

      // Second patron posts a 3-star review -> average becomes 4.0
      await request(app.getHttpServer())
        .post('/books/book-1/reviews')
        .set('Authorization', `Bearer ${patron2Token}`)
        .send({ rating: 3, comment: 'Good but dense' })
        .expect(201);

      const listRes = await request(app.getHttpServer())
        .get('/books/book-1/reviews')
        .expect(200);

      expect(listRes.body.reviewCount).toBe(2);
      expect(listRes.body.averageRating).toBe(4);

      // Another patron cannot delete patron-1's review -> 403 Forbidden
      await request(app.getHttpServer())
        .delete(`/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${patron2Token}`)
        .expect(403);

      // Review owner can delete their own review -> 200 OK
      await request(app.getHttpServer())
        .delete(`/reviews/${reviewId}`)
        .set('Authorization', `Bearer ${patronToken}`)
        .expect(200);
    });
  });
});
