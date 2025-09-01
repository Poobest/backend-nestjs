import {
  Controller,
  Post,
  Body,
  UseGuards,
  Get,
  HttpCode,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse as SwaggerApiResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { Request } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LocalAuthGuard } from '../common/guards/local-auth.guard';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/user.entity';
import { ResponseBuilderService } from '../common/services/response-builder.service';
import { HttpStatus } from '../common/enums/http-status.enum';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private authService: AuthService,
    private responseBuilder: ResponseBuilderService,
  ) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new user', description: 'Creates a new user account.' })
  @ApiBody({ type: RegisterDto, description: 'User registration data' })
  @SwaggerApiResponse({ status: 201, description: 'User registered successfully' })
  @SwaggerApiResponse({ status: 400, description: 'Invalid registration data or email already exists' })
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
  @ApiOperation({ summary: 'User login', description: 'Authenticates user credentials and returns JWT token.' })
  @ApiBody({ schema: { type: 'object', properties: { email: { type: 'string', example: 'user@example.com' }, password: { type: 'string', example: 'password123' } } } })
  @SwaggerApiResponse({ status: 200, description: 'Login successful - returns JWT token' })
  @SwaggerApiResponse({ status: 401, description: 'Invalid credentials' })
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
  @ApiBearerAuth('JWT-auth')
  @ApiOperation({ summary: 'Get user profile', description: 'Returns the current authenticated user profile.' })
  @SwaggerApiResponse({ status: 200, description: 'Profile retrieved successfully' })
  @SwaggerApiResponse({ status: 401, description: 'Unauthorized - JWT token required' })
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