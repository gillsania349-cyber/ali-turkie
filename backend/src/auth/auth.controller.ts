import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('signup')
  signup(@Body() body: any) {
    return this.auth.signup(body.fullName || body.full_name || '', body.email, body.password);
  }

  @Post('login')
  login(@Body() body: any) {
    return this.auth.login(body.email, body.password);
  }

  @Post('refresh')
  refresh(@Body() body: any) {
    return this.auth.refresh(body.refreshToken || body.refresh_token);
  }

  @Post('verify-email')
  verifyEmail(@Body() body: any) {
    return this.auth.verifySignup(body.email, body.code);
  }

  @Post('resend-otp')
  resend(@Body() body: any) {
    return this.auth.resendOtp(body.email, body.purpose);
  }

  @Post('forgot-password')
  forgot(@Body() body: any) {
    return this.auth.forgotPassword(body.email);
  }

  @Post('reset-password')
  reset(@Body() body: any) {
    return this.auth.resetPassword(body.email, body.code, body.password);
  }

  @Get('oauth/google')
  google() {
    return { url: null, message: 'Google login is not configured on the local API.' };
  }

  @Get('oauth/facebook')
  facebook() {
    return { url: null, message: 'Facebook login is not configured on the local API.' };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: any) {
    return this.auth.me(req.user.sub);
  }
}
