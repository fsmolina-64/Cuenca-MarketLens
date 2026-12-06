import {
  Controller,
  Get,
  Patch,
  Post,
  Body,
  HttpCode,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { Public } from './decorators/public.decorator';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

type UsuarioRequest = Request & { user: { id: string; rol: string } };

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  getMe(@Req() req: UsuarioRequest) {
    return this.authService.getMe(req.user.id);
  }

  @Patch('me')
  updateMe(@Body() dto: UpdateMeDto, @Req() req: UsuarioRequest) {
    return this.authService.updateMe(req.user.id, dto);
  }

  @Patch('me/password')
  @HttpCode(200)
  changePassword(@Body() dto: ChangePasswordDto, @Req() req: UsuarioRequest) {
    return this.authService.changePassword(req.user.id, dto);
  }

  @Public()
  @Post('registro')
  @HttpCode(201)
  register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Public()
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Post('admin/login')
  @HttpCode(200)
  loginAdmin(@Body() dto: LoginDto) {
    return this.authService.loginAdmin(dto);
  }

  @Public()
  @Post('forgot-password')
  @HttpCode(200)
  forgotPassword(@Body() dto: ForgotPasswordDto) {
    return this.authService.forgotPassword(dto);
  }

  @Public()
  @Post('reset-password')
  @HttpCode(200)
  resetPassword(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPassword(dto);
  }
}
