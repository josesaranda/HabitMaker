import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthService } from '@habit-maker/api-auth-application';
import { SessionService } from '@habit-maker/api-auth-application';
import { JwtAuthGuard } from './jwt-auth.guard';
import { AuthenticatedUserRequest } from './habits.types';
import { AuthRateLimitService } from './auth-rate-limit.service';

interface AuthRequest extends AuthenticatedUserRequest {
  headers: { 'user-agent'?: string | string[] };
  ip?: string;
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly sessionService: SessionService,
    private readonly rateLimitService: AuthRateLimitService,
  ) {}

  @Post('signup')
  signup(@Body() body: unknown, @Req() request: AuthRequest) {
    return this.rateLimitService.execute(
      'auth',
      request.ip,
      this.getAccount(body),
      () => this.authService.signup(body, this.getUserAgent(request)),
      { countSuccessfulRequests: true },
    );
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() body: unknown, @Req() request: AuthRequest) {
    return this.rateLimitService.execute(
      'auth',
      request.ip,
      this.getAccount(body),
      () => this.authService.login(body, this.getUserAgent(request)),
    );
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  forgotPassword(@Body() body: unknown, @Req() request: AuthRequest) {
    return this.rateLimitService.execute(
      'auth',
      request.ip,
      this.getAccount(body),
      () => this.authService.forgotPassword(body),
      { ipLimit: 20, accountLimit: 3, countSuccessfulRequests: true },
    );
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  resetPassword(@Body() body: unknown, @Req() request: AuthRequest) {
    return this.rateLimitService.execute(
      'auth',
      request.ip,
      undefined,
      async () => {
        const identity =
          await this.authService.getResetPasswordRateLimitIdentity(body);
        return this.rateLimitService.execute(
          'auth',
          undefined,
          identity,
          () => this.authService.resetPassword(body),
        );
      },
    );
  }

  @Get('sessions')
  @UseGuards(JwtAuthGuard)
  listSessions(@Req() request: AuthRequest) {
    return this.sessionService.listForUser(
      request.user.id,
      request.user.sessionId,
    );
  }

  @Delete('sessions/current')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  revokeCurrentSession(@Req() request: AuthRequest): Promise<void> {
    return this.sessionService.revoke(request.user.id, request.user.sessionId);
  }

  @Delete('sessions/others')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  revokeOtherSessions(@Req() request: AuthRequest): Promise<void> {
    return this.sessionService.revokeOthers(
      request.user.id,
      request.user.sessionId,
    );
  }

  @Delete('sessions/:sessionId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAuthGuard)
  revokeSession(
    @Param('sessionId') sessionId: string,
    @Req() request: AuthRequest,
  ): Promise<void> {
    return this.sessionService.revoke(request.user.id, sessionId);
  }

  private getUserAgent(request: AuthRequest): string | undefined {
    const userAgent = request.headers['user-agent'];
    return Array.isArray(userAgent) ? userAgent[0] : userAgent;
  }

  private getAccount(body: unknown): string | undefined {
    if (!body || typeof body !== 'object') {
      return undefined;
    }
    const email = (body as Record<string, unknown>)['email'];
    return typeof email === 'string' ? email : undefined;
  }
}
