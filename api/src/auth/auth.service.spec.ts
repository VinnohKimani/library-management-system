import { describe, it, expect, beforeEach, afterEach, jest } from "@jest/globals";
import {
  InternalServerErrorException,
  UnauthorizedException,
} from "@nestjs/common";
import { Role } from "@prisma/client";
import { AuthService } from "./auth.service";

describe("AuthService (Google Auth)", () => {
  let service: AuthService;
  let prismaMock: any;
  let jwtMock: any;
  const originalClientId = process.env.GOOGLE_CLIENT_ID;

  beforeEach(() => {
    process.env.GOOGLE_CLIENT_ID = "test-google-client-id";

    prismaMock = {
      user: {
        findUnique: jest.fn<(...args: any[]) => any>(),
        findFirst: jest.fn<(...args: any[]) => any>(),
        create: jest.fn<(...args: any[]) => any>(),
        update: jest.fn<(...args: any[]) => any>(),
      },
    };

    jwtMock = {
      sign: jest.fn(() => "signed-jwt-token"),
    };

    service = new AuthService(prismaMock, jwtMock);
  });

  afterEach(() => {
    process.env.GOOGLE_CLIENT_ID = originalClientId;
  });

  it("should throw InternalServerErrorException when GOOGLE_CLIENT_ID is missing", async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    await expect(service.loginWithGoogle("token")).rejects.toThrow(
      InternalServerErrorException,
    );
  });

  it("should create a new PATRON user on first Google sign-in and return JWT", async () => {
    jest.spyOn((service as any).googleClient, "verifyIdToken").mockResolvedValue({
      getPayload: () => ({
        sub: "google-sub-123",
        email: "googleuser@example.com",
        email_verified: true,
        name: "Ada Lovelace",
        picture: "https://example.com/ada.jpg",
      }),
    });

    prismaMock.user.findFirst.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue({
      id: "user-new",
      email: "googleuser@example.com",
      name: "Ada Lovelace",
      googleId: "google-sub-123",
      avatarUrl: "https://example.com/ada.jpg",
      role: Role.PATRON,
    });

    const result = await service.loginWithGoogle("valid-google-credential");

    expect(result.access_token).toBe("signed-jwt-token");
    expect(result.user.email).toBe("googleuser@example.com");
    expect(result.user.role).toBe(Role.PATRON);
    expect(prismaMock.user.create).toHaveBeenCalledTimes(1);
  });

  it("should reject an unverified Google email", async () => {
    jest.spyOn((service as any).googleClient, "verifyIdToken").mockResolvedValue({
      getPayload: () => ({
        sub: "google-sub-999",
        email: "unverified@example.com",
        email_verified: false,
      }),
    });

    await expect(service.loginWithGoogle("unverified-token")).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it("should reject invalid Google credentials", async () => {
    jest
      .spyOn((service as any).googleClient, "verifyIdToken")
      .mockRejectedValue(new Error("Invalid signature"));

    await expect(service.loginWithGoogle("bad-token")).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
