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
import { TelegramWebAppDataValidationPipe } from 'src/shared/pipes/telegram-web-app-data-validation/telegram-web-app-data-validation.pipe';
import { TelegramWebAppDataDto } from '../users/dtos/telegramUser.dto';
import { UsersService } from '../users/user.service';
import { CreateUserDto } from '../users/dtos/user.dto';
import { Users } from '@prisma/client';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { UsersConfigService } from '../users/userConfig.service';
import { IUserPayload } from 'src/shared/decorators/user-payload.decorator';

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

    //try to find the user by their Telegram ID
    let user: Users | null = await this.userService.findByTelegramId(telegramWebAppData.user.id);

    //if no user is found, create a new one
    if (!user) {
      isNewUser = true;
      const createUser: CreateUserDto = {
        status: true,
        // name: `${telegramWebAppData.user.first_name} ${telegramWebAppData.user.last_name}`,
        telegramId: BigInt(telegramWebAppData.user.id),
        telegramQueryId: telegramWebAppData.query_id || telegramWebAppData.chat_instance,
        username: telegramWebAppData.user.username,
        coordinate: '1,1', //TODO: generate map and get coordinate
      };
      user = await this.userService.create(createUser);
    }

    //for blocked users
    if (!user.status) {
      throw new BadRequestException(`The user's access privileges have been revoked due to a policy violation.`);
    }

    //get user config
    const userConfig = isNewUser
      ? undefined
      : await this.userConfigService.findByUserId({
          id: user.id,
          username: user.username,
          configId: 0, //not used
          lang: 'en', //not used
        });

    //generate access and refresh tokens
    const accessToken = await this.authService.generateJwtToken(user, userConfig);
    const refreshToken = await this.authService.generateRefreshTokens(user);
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
      if (userId === '') {
        //wait 45secs and then return ba request
        await new Promise((resolve) => setTimeout(resolve, 10000));
        throw new UnauthorizedException();
      }

      const user = await this.userService.findById(userId);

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

      //generate new access token
      const accessToken = await this.authService.generateJwtToken(user, userConfig);
      return { accessToken };
    } catch (error) {
      throw new UnauthorizedException(error.message);
    }
  }
}
