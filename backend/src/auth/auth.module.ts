import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';
import { MailerService } from './mailer.service';
import { SupportController } from './support.controller';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'pacha-local-dev-secret',
      signOptions: { expiresIn: '7d' },
    }),
  ],
  controllers: [AuthController, SupportController],
  providers: [AuthService, JwtAuthGuard, MailerService],
  exports: [AuthService, JwtModule, JwtAuthGuard, MailerService],
})
export class AuthModule {}
