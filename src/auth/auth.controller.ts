import {
  Controller,
  Post,
  Body,
  UseGuards,
  Get,
  HttpCode,
  Req,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LocalAuthGuard } from '../common/guards/local-auth.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/user.entity';
import { ResponseBuilderService } from '../common/services/response-builder.service';
import { HttpStatus } from '../common/enums/http-status.enum';

@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private responseBuilder: ResponseBuilderService,
  ) {}

  @Post('register')
  async register(@Body() registerDto: RegisterDto, @Req() request: Request) {
    const result = await this.authService.register(registerDto);
    
    return this.responseBuilder.created(
      result,
      'User registered successfully',
      request,
    );
  }

  @UseGuards(LocalAuthGuard)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@CurrentUser() user: User, @Req() request: Request) {
    const result = await this.authService.login(user);
    
    return this.responseBuilder.success(
      result,
      'Login successful',
      HttpStatus.OK,
      request,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@CurrentUser() user: User, @Req() request: Request) {
    const { password, ...userWithoutPassword } = user;
    
    return this.responseBuilder.success(
      userWithoutPassword,
      'Profile retrieved successfully',
      HttpStatus.OK,
      request,
    );
  }
}