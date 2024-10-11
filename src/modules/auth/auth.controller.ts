import {
  Controller,
  Post,
  Body,
  UsePipes,
  UnauthorizedException,
  BadRequestException,
  UseGuards,
} from '@nestjs/common';
import { AuthService, RefreshTokenDto } from './auth.service';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { TelegramWebAppDataDto } from '../users/dtos/telegramUser.dto';
import { UsersService } from '../users/user.service';
import { CreateUserDto, UserWithAuthToken } from '../users/dtos/user.dto';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { UsersConfigService } from '../users/userConfig.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { TelegramWebAppDataValidationPipe } from 'src/shared/pipes/telegram-web-app-data-validation.pipe';

@ApiTags('auth')
@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(
    private readonly userService: UsersService,
    private readonly userConfigService: UsersConfigService,
    private readonly authService: AuthService
  ) {}

  /**
   * logging in or creating a new user
   *
   */
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Login or create new user',
  })
  @Post('login')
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
        status: true,
        telId: telegramWebAppData.user.id.toString(),
        telPremium: telegramWebAppData.user.is_premium || false,
        username: telegramWebAppData.user.username || '',
      };
      user = await this.userService.create(createUser);

      //generate access and refresh tokens
      accessToken = await this.authService.generateJwtToken(user, undefined);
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
        throw new BadRequestException(`The user's access privileges have been revoked due to a policy violation.`);
      }

      //check premium, update it if changed
      if (user.telPremium !== (telegramWebAppData.user.is_premium || false)) {
        user = await this.userService.changePremium(user.id, telegramWebAppData.user.is_premium || false);
      }

      //get user config
      const userConfig = await this.userConfigService.findByUserId({
        id: user.id,
        username: user.username,
        configId: 0, //not used
        lang: 'en', //not used
      });

      if (!userConfig) {
        throw new BadRequestException('User has no config!');
      }

      //generate access token
      accessToken = await this.authService.generateJwtToken(user, userConfig);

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

      //get user from db
      const user = await this.userService.findById(userId);
      if (!user) {
        throw new UnauthorizedException();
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

      //get user config
      const userConfig = await this.userConfigService.findByUserId({
        id: user.id,
        username: user.username,
        configId: 0, //not used
        lang: 'en', //not used
      } as IUserPayload);
      if (!userConfig) {
        throw new BadRequestException('User has no config!');
      }

      //generate new access token
      const accessToken = await this.authService.generateJwtToken(user, userConfig);
      return { accessToken };
    } catch (error) {
      throw new UnauthorizedException(error.message);
    }
  }
}
