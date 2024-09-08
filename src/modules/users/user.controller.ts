import { BadRequestException, Body, Controller, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';

import { JwtGuard } from '../auth/jwt.guard';
import { IUserPayload, UserPayload } from 'src/shared/decorators/user-payload.decorator';
import { UsersConfigService } from './userConfig.service';
import { CreateInputUserConfigDto, CreateUserConfigDto, UpdateUserConfigDto } from './dtos/userConfig.dto';
import { UsersConfig } from '@prisma/client';
import { UsersScoreService } from './userScores.service';
import { UsersService } from './user.service';
import { UserPrefix } from 'src/shared/types/userPrefix.type';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ColorService } from 'src/shared/services/color.service';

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
    private readonly scoreService: UsersScoreService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Get user config and scores',
  })
  @Get('config')
  async getConfig(@UserPayload() user: IUserPayload) {
    const _user = await this.usersService.findById(user.id);

    const config = await this.userConfigService.findByUserId(user);

    if (!config) {
      throw new BadRequestException('User has no config!');
    }

    let scores = await this.scoreService.findByUsersConfigId(config.id);
    if (!scores) scores = await this.scoreService.create(config.id);

    return {
      user: {
        username: _user.username,
        coordinate: _user.coordinate,
      },
      config,
      scores,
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
      const createUserConfig: CreateUserConfigDto = {
        prefix: body.prefix as UserPrefix,
        name: body.name.trim().substring(0, 20),
        image: body.image,
        level: 1,
        lang: body.lang,
        color: this.colorService.generateRandomColorHex(),
        happiness: 0,
        conquered: 1,
        usersId: user.id,
      };
      config = await this.userConfigService.create(user, createUserConfig);
    }

    //get user
    const _user = await this.usersService.findById(user.id);

    //get scores
    let scores = await this.scoreService.findByUsersConfigId(config.id);
    if (!scores) scores = await this.scoreService.create(config.id);

    return {
      user: {
        username: _user.username,
        coordinate: _user.coordinate,
      },
      config,
      scores,
    };
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Update user config',
  })
  @Put('config/:id')
  async updateUserConfig(
    @UserPayload() user: IUserPayload,
    @Param('id') id: number,
    @Body() updateUserConfigDto: UpdateUserConfigDto
  ): Promise<UsersConfig> {
    return this.userConfigService.update(user, id, updateUserConfigDto);
  }
}
