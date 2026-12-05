import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let guard: RolesGuard;
  let reflector: Reflector;

  const createMockContext = (user?: { role: string }): ExecutionContext =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => ({ user }),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('should allow access when no roles metadata is defined on the route', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    const context = createMockContext({ role: Role.PATRON });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('should allow a LIBRARIAN to access a LIBRARIAN-only route', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.LIBRARIAN]);
    const context = createMockContext({ role: Role.LIBRARIAN });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('should throw ForbiddenException when a PATRON accesses a LIBRARIAN-only route', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.LIBRARIAN]);
    const context = createMockContext({ role: Role.PATRON });

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('should throw ForbiddenException when request has no authenticated user', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.LIBRARIAN]);
    const context = createMockContext(undefined);

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });
});
