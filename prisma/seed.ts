import { PrismaClient, Role } from "@prisma/client";
import * as bcrypt from "bcrypt";

const prisma = new PrismaClient();

const coverFor = (isbn: string) =>
  `https://covers.openlibrary.org/b/isbn/${isbn.replace(/[^0-9X]/gi, "")}-L.jpg?default=false`;

async function main() {
  console.log("Resetting tables...");
  await prisma.booking.deleteMany();
  await prisma.borrowRequest.deleteMany();
  await prisma.review.deleteMany();
  await prisma.space.deleteMany();
  await prisma.book.deleteMany();
  await prisma.genre.deleteMany();
  await prisma.user.deleteMany();

  console.log("Seeding users...");
  const librarianPassword = await bcrypt.hash("librarian123", 10);
  const patronPassword = await bcrypt.hash("patron123", 10);

  const librarian = await prisma.user.create({
    data: {
      email: "librarian@plp.dev",
      name: "Chief Librarian",
      password: librarianPassword,
      role: Role.LIBRARIAN,
    },
  });

  const patron = await prisma.user.create({
    data: {
      email: "patron@plp.dev",
      name: "John Patron",
      password: patronPassword,
      role: Role.PATRON,
    },
  });

  console.log("Seeding genres...");
  const sciFi = await prisma.genre.create({
    data: {
      name: "Science Fiction",
      description: "Futuristic and technological tales",
    },
  });
  const fantasy = await prisma.genre.create({
    data: {
      name: "Fantasy",
      description: "Magic, worlds, and mythical creatures",
    },
  });
  const mystery = await prisma.genre.create({
    data: {
      name: "Mystery",
      description: "Crime, puzzles, and thriller plots",
    },
  });
  const nonFiction = await prisma.genre.create({
    data: {
      name: "Non-Fiction",
      description: "Real-world science and history",
    },
  });

  console.log("Seeding books...");
  await prisma.book.createMany({
    data: [
      {
        title: "Dune",
        author: "Frank Herbert",
        isbn: "978-0441172719",
        coverUrl: coverFor("9780441172719"),
        totalCopies: 5,
        availableCopies: 5,
        genreId: sciFi.id,
      },
      {
        title: "Neuromancer",
        author: "William Gibson",
        isbn: "978-0441569595",
        coverUrl: coverFor("9780441569595"),
        totalCopies: 3,
        availableCopies: 3,
        genreId: sciFi.id,
      },
      {
        title: "Foundation",
        author: "Isaac Asimov",
        isbn: "978-0553293357",
        coverUrl: coverFor("9780553293357"),
        totalCopies: 4,
        availableCopies: 4,
        genreId: sciFi.id,
      },
      {
        title: "Snow Crash",
        author: "Neal Stephenson",
        isbn: "978-0553380958",
        coverUrl: coverFor("9780553380958"),
        totalCopies: 2,
        availableCopies: 2,
        genreId: sciFi.id,
      },
      {
        title: "The Hobbit",
        author: "J.R.R. Tolkien",
        isbn: "978-0547928227",
        coverUrl: coverFor("9780547928227"),
        totalCopies: 6,
        availableCopies: 6,
        genreId: fantasy.id,
      },
      {
        title: "A Game of Thrones",
        author: "George R.R. Martin",
        isbn: "978-0553593716",
        coverUrl: coverFor("9780553593716"),
        totalCopies: 4,
        availableCopies: 4,
        genreId: fantasy.id,
      },
      {
        title: "The Name of the Wind",
        author: "Patrick Rothfuss",
        isbn: "978-0756404741",
        coverUrl: coverFor("9780756404741"),
        totalCopies: 3,
        availableCopies: 3,
        genreId: fantasy.id,
      },
      {
        title: "The Way of Kings",
        author: "Brandon Sanderson",
        isbn: "978-0765365279",
        coverUrl: coverFor("9780765365279"),
        totalCopies: 3,
        availableCopies: 3,
        genreId: fantasy.id,
      },
      {
        title: "The Da Vinci Code",
        author: "Dan Brown",
        isbn: "978-0307474278",
        coverUrl: coverFor("9780307474278"),
        totalCopies: 5,
        availableCopies: 5,
        genreId: mystery.id,
      },
      {
        title: "Gone Girl",
        author: "Gillian Flynn",
        isbn: "978-0307588371",
        coverUrl: coverFor("9780307588371"),
        totalCopies: 4,
        availableCopies: 4,
        genreId: mystery.id,
      },
      {
        title: "The Girl with the Dragon Tattoo",
        author: "Stieg Larsson",
        isbn: "978-0307949486",
        coverUrl: coverFor("9780307454546"),
        totalCopies: 3,
        availableCopies: 3,
        genreId: mystery.id,
      },
      {
        title: "And Then There Were None",
        author: "Agatha Christie",
        isbn: "978-0062073488",
        coverUrl: coverFor("9780062073488"),
        totalCopies: 5,
        availableCopies: 5,
        genreId: mystery.id,
      },
      {
        title: "Sapiens",
        author: "Yuval Noah Harari",
        isbn: "978-0062316097",
        coverUrl: coverFor("9780062316097"),
        totalCopies: 6,
        availableCopies: 6,
        genreId: nonFiction.id,
      },
      {
        title: "Atomic Habits",
        author: "James Clear",
        isbn: "978-0735211292",
        coverUrl: coverFor("9780735211292"),
        totalCopies: 8,
        availableCopies: 8,
        genreId: nonFiction.id,
      },
      {
        title: "Educated",
        author: "Tara Westover",
        isbn: "978-0399590504",
        coverUrl: coverFor("9780399590504"),
        totalCopies: 4,
        availableCopies: 4,
        genreId: nonFiction.id,
      },
      {
        title: "Thinking, Fast and Slow",
        author: "Daniel Kahneman",
        isbn: "978-0374533557",
        coverUrl: coverFor("9780374533557"),
        totalCopies: 4,
        availableCopies: 4,
        genreId: nonFiction.id,
      },
    ],
  });

  console.log("Seeding study spaces...");
  await prisma.space.createMany({
    data: [
      {
        name: "Quiet Study Pod A",
        capacity: 1,
        location: "1st Floor - East Wing",
        description: "Sound-insulated solo study booth with desk lamp and power outlets.",
      },
      {
        name: "Quiet Study Pod B",
        capacity: 1,
        location: "1st Floor - East Wing",
        description: "Quiet individual workspace ideal for exam preparation.",
      },
      {
        name: "Collaborative Group Room 1",
        capacity: 6,
        location: "2nd Floor - Innovation Hub",
        description: "Equipped with whiteboard, 55-inch screen, and HDMI/USB-C hub.",
      },
      {
        name: "Collaborative Group Room 2",
        capacity: 6,
        location: "2nd Floor - Innovation Hub",
        description: "Flexible group workspace designed for team discussions.",
      },
      {
        name: "Digital Media & Production Lab",
        capacity: 8,
        location: "Lower Level - Creative Suite",
        description: "Audio/video editing workstations and podcast recording equipment.",
      },
      {
        name: "Seminar & Workshop Room",
        capacity: 16,
        location: "3rd Floor - Learning Commons",
        description: "Large room for study workshops, tutoring circles, and presentations.",
      },
    ],
  });

  console.log("Seeding sample book reviews...");
  const dune = await prisma.book.findUnique({ where: { isbn: "978-0441172719" } });
  const atomicHabits = await prisma.book.findUnique({ where: { isbn: "978-0735211292" } });

  if (dune) {
    await prisma.review.createMany({
      data: [
        {
          bookId: dune.id,
          userId: patron.id,
          rating: 5,
          comment: "A masterpiece of world-building and political intrigue. Essential sci-fi reading.",
        },
        {
          bookId: dune.id,
          userId: librarian.id,
          rating: 5,
          comment: "One of the most requested titles in our science fiction collection.",
        },
      ],
    });
  }

  if (atomicHabits) {
    await prisma.review.create({
      data: {
        bookId: atomicHabits.id,
        userId: patron.id,
        rating: 4,
        comment: "Practical, actionable framework for building consistent study habits.",
      },
    });
  }

  console.log("Seeding completed: 2 users, 4 genres, 16 books, 6 spaces, and sample reviews.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
