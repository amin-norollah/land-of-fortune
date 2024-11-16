import {
  Controller,
  Post,
  Body,
  UsePipes,
  UnauthorizedException,
  BadRequestException,
  UseGuards,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { AuthService, GoogleTokenDto, RefreshTokenDto } from './auth.service';
import { ApiTags, ApiOperation, ApiBody } from '@nestjs/swagger';
import { TelegramWebAppDataDto } from '../users/dtos/telegramUser.dto';
import { UsersService } from '../users/user.service';
import { CreateUserDto, UserWithAuthToken } from '../users/dtos/user.dto';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { TelegramWebAppDataValidationPipe } from 'src/shared/pipes/telegram-web-app-data-validation.pipe';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';

@ApiTags('auth')
@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(
    private readonly userService: UsersService,
    private readonly authService: AuthService,
    private readonly jwtService: JwtService
  ) {}

  /**
   * logging in or creating a new user with telegram token
   *
   */
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Login or create new user with telegram token',
  })
  @Post('login/telegram')
  @UsePipes(TelegramWebAppDataValidationPipe) //validate the incoming TelegramWebAppDataDto
  async loginOrCreateWithTelegram(@Body() telegramWebAppData: TelegramWebAppDataDto) {
    let isNewUser = false;
    let accessToken = '';
    let refreshToken = '';

    //try to find the user by their Telegram ID
    let user: UserWithAuthToken | null = await this.userService.findByTelegramId(telegramWebAppData.user.id.toString());

    //if no user is found, create a new one
    if (!user) {
      isNewUser = true;
      const createUser: CreateUserDto = {
        sourceType: 'telegram',
        telId: telegramWebAppData.user.id.toString(),
        telPremium: telegramWebAppData.user.is_premium || false,
        username: telegramWebAppData.user.username || '',
      };
      user = await this.userService.create(createUser);

      //generate access and refresh tokens
      accessToken = await this.authService.generateJwtToken(user);
      refreshToken = await this.authService.generateRefreshTokens(user);

      //insert refresh token for user
      await this.userService.upsertRefreshToken(
        user.id,
        refreshToken,
        new Date(Date.now() + this.authService.RefreshTokenExpiration)
      );
    }
    //for existing users
    else {
      //check for valid username
      if (telegramWebAppData.user.username !== user.userTelegram?.username) {
        throw new UnauthorizedException();
      }

      //for blocked users
      if (!user.status) {
        throw new BadRequestException(`The user's access privileges have been revoked due to a policy violation.`);
      }

      //check premium, update it if changed
      if (user.userTelegram?.telPremium !== (telegramWebAppData.user.is_premium || false)) {
        user.userTelegram = await this.userService.changePremium(user.id, telegramWebAppData.user.is_premium || false);
      }

      //generate access token
      accessToken = await this.authService.generateJwtToken(user);

      //generate refresh token
      //if refreshToken exist
      if (user.secret && new Date(user.secret.expiresAt).getTime() > Date.now()) {
        refreshToken = user.secret.authToken;
      } else {
        refreshToken = await this.authService.generateRefreshTokens(user);
        //update refresh token for user
        await this.userService.upsertRefreshToken(
          user.id,
          refreshToken,
          new Date(Date.now() + this.authService.RefreshTokenExpiration)
        );
      }
    }

    return { new: isNewUser, accessToken, refreshToken };
  }

  /**
   * logging in or creating a new user with google token
   *
   */
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Login or create new user with google token',
  })
  @ApiBody({
    type: GoogleTokenDto,
  })
  @Post('login/google')
  async loginOrCreateWithGoogle(@Body() body: GoogleTokenDto) {
    let isNewUser = false;
    let accessToken = '';
    let refreshToken = '';

    const { token } = body;
    if (!token) {
      throw new BadRequestException('google.req');
    }

    //verify and decode the google JWT
    const googleDecodedToken = await this.authService.verifyAndDecodeGoogleToken(token);
    if (!googleDecodedToken.valid || !googleDecodedToken.decoded) {
      throw new BadRequestException('google.invalid');
    }

    //try to find the user by their Telegram ID
    let user: UserWithAuthToken | null = await this.userService.findByEmail(googleDecodedToken.decoded.email);

    //if no user is found, create a new one
    if (!user) {
      isNewUser = true;
      const createUser: CreateUserDto = {
        sourceType: 'google',
        email: googleDecodedToken.decoded.email,
        verifyEmail:
          typeof googleDecodedToken.decoded.email_verified === 'boolean'
            ? googleDecodedToken.decoded.email_verified
            : googleDecodedToken.decoded.email_verified === 'true',
      };
      user = await this.userService.create(createUser);

      //generate access and refresh tokens
      accessToken = await this.authService.generateJwtToken(user);
      refreshToken = await this.authService.generateRefreshTokens(user);

      //insert refresh token for user
      await this.userService.upsertRefreshToken(
        user.id,
        refreshToken,
        new Date(Date.now() + this.authService.RefreshTokenExpiration)
      );
    }
    //for existing users
    else {
      //for blocked users
      if (!user.status) {
        throw new BadRequestException('server.block');
      }

      //generate access token
      accessToken = await this.authService.generateJwtToken(user);

      //generate refresh token
      //if refreshToken exist
      if (user.secret && new Date(user.secret.expiresAt).getTime() > Date.now()) {
        refreshToken = user.secret.authToken;
      } else {
        refreshToken = await this.authService.generateRefreshTokens(user);
        //update refresh token for user
        await this.userService.upsertRefreshToken(
          user.id,
          refreshToken,
          new Date(Date.now() + this.authService.RefreshTokenExpiration)
        );
      }
    }

    return { new: isNewUser, accessToken, refreshToken };
  }

  /**
   * creating new user
   *
   */
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Create new user using manual approach',
  })
  @Post('manual/signup')
  async createUserManually(@Body() body: { email: string; password: string }) {
    const { email, password } = body;

    //validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      throw new BadRequestException('email.invalid');
    }

    //validate password
    if (!password || password.length < 6) {
      throw new BadRequestException('password.invalid');
    }

    //check if a user with the same email already exists, does not cache it
    const existingUser: UserWithAuthToken | null = await this.userService.findByEmail(email, false);

    if (existingUser) {
      throw new ConflictException('email.exist');
    }

    //create a new user DTO
    const createUser: CreateUserDto = {
      sourceType: 'own',
      email: email,
      verifyEmail: false,
      password: password,
    };

    //save the new user
    const user = await this.userService.create(createUser);

    //generate access and refresh tokens
    const accessToken = await this.authService.generateJwtToken(user);
    const refreshToken = await this.authService.generateRefreshTokens(user);

    //store refresh token with expiration date
    await this.userService.upsertRefreshToken(
      user.id,
      refreshToken,
      new Date(Date.now() + this.authService.RefreshTokenExpiration)
    );

    return { new: true, accessToken, refreshToken };
  }

  /**
   * logging in new user
   *
   */
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Login new user using manual approach',
  })
  @Post('manual/login')
  async loginUserManually(@Body() body: { email: string; password: string }) {
    const { email, password } = body;

    //validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      throw new BadRequestException('email.invalid');
    }

    //validate password
    if (!password || password.length < 6) {
      throw new BadRequestException('password.invalid');
    }

    //try to find the user by their Telegram ID
    let user: UserWithAuthToken | null = await this.userService.findByEmail(email);

    if (!user || !user.password) {
      throw new NotFoundException('server.credential');
    }

    if (!user.status) {
      throw new BadRequestException('server.block');
    }

    //compare provided password with hashed password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new NotFoundException('server.credential');
    }

    //generate access and refresh tokens if password is valid
    const accessToken = await this.authService.generateJwtToken(user);
    const refreshToken = await this.authService.generateRefreshTokens(user);

    //store the refresh token with an expiration date
    await this.userService.upsertRefreshToken(
      user.id,
      refreshToken,
      new Date(Date.now() + this.authService.RefreshTokenExpiration)
    );

    return { new: false, accessToken, refreshToken };
  }

  /**
   * Refresh access token
   *
   */
  @ApiOperation({
    summary: 'Refresh access token',
  })
  @Post('refresh')
  async refreshToken(@Body() refreshTokenDto: RefreshTokenDto) {
    //verify the refresh token
    try {
      const userId = await this.authService.verifyRefreshToken(refreshTokenDto.refreshToken);

      if (!userId) {
        throw new UnauthorizedException();
      }

      //get user from db without cache to update userConfig after creation
      const user = await this.userService.findById(userId, false);
      if (!user) {
        throw new UnauthorizedException();
      }
      if (!user.userConfig) {
        throw new BadRequestException('User has no config!');
      }

      //for compromised token
      if (!user.secret || user.secret.authToken !== refreshTokenDto.refreshToken) {
        //wait 15 secs and then return unauthorize access
        await new Promise((resolve) => setTimeout(resolve, 15000));
        throw new UnauthorizedException();
      }

      //for blocked users
      if (!user.status) {
        //access token api send the proper message
        throw new UnauthorizedException();
      }

      //generate new access token
      const accessToken = await this.authService.generateJwtToken(user);
      return { accessToken };
    } catch (error) {
      throw new UnauthorizedException(error.message);
    }
  }
}
