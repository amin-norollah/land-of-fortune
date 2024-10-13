import { BadRequestException, Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtGuard } from '../auth/jwt.guard';
import { IUserPayload, UserPayload } from 'src/shared/decorators/user-payload.decorator';
import { UsersConfigService } from './userConfig.service';
import {
  CreateInputUserConfigDto,
  CreateUserConfigDto,
  UpdateUserConfigDto,
  UserConfigIncluded,
} from './dtos/userConfig.dto';
import { UsersScoreService } from './userScores.service';
import { UsersService } from './user.service';
import { UserPrefix } from 'src/shared/types/userPrefix.type';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ColorService } from 'src/shared/services/color.service';
import { FriendsService } from '../friends/friends.service';

@ApiTags('users')
@Controller('users')
@UseGuards(JwtGuard)
@UseGuards(ThrottlerGuard)
@ApiBearerAuth()
export class UserController {
  constructor(
    private readonly colorService: ColorService,
    private readonly usersService: UsersService,
    private readonly userConfigService: UsersConfigService,
    private readonly scoreService: UsersScoreService,
    private readonly friendsService: FriendsService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Get user config, notification and scores',
  })
  @Get('config')
  async getConfig(@UserPayload() user: IUserPayload) {
    const _user = await this.usersService.findById(user.id);
    if (!_user) {
      throw new BadRequestException('No user found!');
    }

    const config = await this.userConfigService.findByUserId(user);

    if (!config) {
      throw new BadRequestException('User has no config!');
    }

    return {
      username: _user.username,
      isPremium: _user.telPremium,
      ...config,
    };
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Create a new user config',
  })
  @ApiBody({
    type: CreateInputUserConfigDto,
  })
  @Post('config')
  async createConfig(@UserPayload() user: IUserPayload, @Body() body: CreateInputUserConfigDto) {
    let config = await this.userConfigService.findByUserId(user);

    if (!config) {
      const found_user = await this.usersService.findById(user.id);

      if (!found_user) {
        throw new BadRequestException('There is no user with this id!');
      }

      const createUserConfig: CreateUserConfigDto = {
        prefix: body.prefix as UserPrefix,
        name: body.name.trim().substring(0, 20),
        image: body.image,
        level: 1,
        progress: 0,
        lang: body.lang,
        color: this.colorService.generateRandomColorHex(),
        happiness: 0,
        conquered: 1,
        usersId: found_user.id,
      };
      config = await this.userConfigService.create(user, createUserConfig);

      //create new friend connection based on ref config id,
      //if exist and not compromised
      if (body.refCode) {
        const refConfigId = Number.parseInt(body.refCode) - 18580;

        if (refConfigId > 0) {
          const refConfig = await this.userConfigService.findByUserConfigId(refConfigId);
          if (refConfig) {
            await this.friendsService.create({
              rate: 5,
              usersConfigId: config.id,
              refUsersConfigId: refConfig.id,
            });
          }
        }
      }
    }

    //get user
    const _user = await this.usersService.findById(user.id);

    return {
      username: _user?.username || '',
      isPremium: _user?.telPremium || '',
      ...config,
    };
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Update user config',
  })
  @Put('config')
  async updateUserConfig(
    @UserPayload() user: IUserPayload,
    @Body() updateUserConfigDto: UpdateUserConfigDto
  ): Promise<UserConfigIncluded> {
    return this.userConfigService.update(user, updateUserConfigDto);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Reset notification count',
  })
  @Post('notification/reset')
  async resetNotification(@UserPayload() user: IUserPayload): Promise<void> {
    return this.userConfigService.manageNotification(user.id, user.configId, 'clear');
  }
}
