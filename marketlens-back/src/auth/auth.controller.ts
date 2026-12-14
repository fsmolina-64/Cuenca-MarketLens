import {
  Controller,
  Get,
  Patch,
  Post,
  Body,
  HttpCode,
  Req,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { Request } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Multer } from 'multer';
import { Public } from './decorators/public.decorator';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateMeDto } from './dto/update-me.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

const AVATAR_MAX_SIZE = 2 * 1024 * 1024;
const AVATAR_ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp'];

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

  @Post('me/avatar')
  @HttpCode(200)
  @UseInterceptors(
    FileInterceptor('foto', {
      storage: memoryStorage(),
      limits: { fileSize: AVATAR_MAX_SIZE },
      fileFilter: (_req, file, callback) => {
        callback(null, AVATAR_ALLOWED_MIMES.includes(file.mimetype));
      },
    }),
  )
  async subirAvatar(@UploadedFile() file: Multer.File, @Req() req: UsuarioRequest) {
    if (!file || !AVATAR_ALLOWED_MIMES.includes(file.mimetype)) {
      throw new BadRequestException('Debes subir una imagen jpg, png o webp de hasta 2MB.');
    }
    return this.authService.subirAvatar(req.user.id, file);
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
