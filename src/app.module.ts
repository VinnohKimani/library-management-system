import { Module } from "@nestjs/common";
import { ThrottlerModule } from "@nestjs/throttler";
import { PrismaModule } from "./prisma/prisma.module";
import { GenresModule } from "./genres/genres.module";
import { BooksModule } from "./books/books.module";
import { AuthModule } from "./auth/auth.module";
import { UsersModule } from "./users/users.module";
import { BorrowRequestsModule } from "./borrow-requests/borrow-requests.module";
import { BookingsModule } from "./bookings/bookings.module";
import { SpacesModule } from "./spaces/spaces.module";
import { ReviewsModule } from "./reviews/reviews.module";

@Module({
  imports: [
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 10,
      },
    ]),
    PrismaModule,
    GenresModule,
    BooksModule,
    AuthModule,
    UsersModule,
    BorrowRequestsModule,
    SpacesModule,
    BookingsModule,
    ReviewsModule,
  ],
})
export class AppModule {}
