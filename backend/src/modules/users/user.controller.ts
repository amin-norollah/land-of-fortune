import { BadRequestException, Body, Controller, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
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
import { CoinService } from '../resource/coin.service';
import { IsIntPipe } from 'src/shared/pipes/isIntPipe.pipe';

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
    private readonly coinService: CoinService,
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

    const config = await this.userConfigService.findOne({ userId: user.id });

    if (!config) {
      throw new BadRequestException('User has no config!');
    }

    return {
      sourceType: _user.type,
      isPremium: _user.userTelegram?.telPremium,
      email: _user.email,
      emailVerified: _user.verify,
      hasPassword: _user.password !== '' && _user.password !== null,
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
    let config = await this.userConfigService.findOne({ userId: user.id });

    if (!config) {
      // const found_user = await this.usersService.findById(user.id);

      // if (!found_user) {
      //   throw new BadRequestException('There is no user with this id!');
      // }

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
        userId: user.id,
      };
      config = await this.userConfigService.create(createUserConfig);

      //create new friend connection based on ref config id,
      //if exist and not compromised
      if (body.refCode) {
        const refConfigId = Number.parseInt(body.refCode) - 18580;

        if (refConfigId > 0) {
          const refConfig = await this.userConfigService.findOne({ userConfigId: refConfigId });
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
      sourceType: _user?.type,
      isPremium: _user?.userTelegram?.telPremium,
      email: _user?.email,
      emailVerified: _user?.verify,
      hasPassword: _user?.password !== '' && _user?.password !== null,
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
  updateUserConfig(
    @UserPayload() user: IUserPayload,
    @Body() updateUserConfigDto: UpdateUserConfigDto
  ): Promise<UserConfigIncluded> {
    return this.userConfigService.update(user, updateUserConfigDto);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Update user avatar',
  })
  @Put('config/avatar')
  async updateUserAvatar(
    @UserPayload() user: IUserPayload,
    @Body() body: { code: string }
  ): Promise<UserConfigIncluded> {
    //validate code format
    const isValidCode = /^([mw])-\d+$/.test(body.code);
    if (!isValidCode) {
      throw new BadRequestException('Code must be in the format "m-{number}" or "w-{number}".');
    }

    //burn coins if exist
    const coins = await this.coinService.findOneOrCreate(user.configId);
    if (!coins || coins.amount < 5000) {
      throw new BadRequestException('User has not enough money!');
    }
    await this.coinService.updateAmount(user.configId, 'sub', 5000);

    //update image
    const updateUserConfigDto: UpdateUserConfigDto = { image: body.code };
    return this.userConfigService.update(user, updateUserConfigDto);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Get rival user config',
  })
  @Get('config/rival/:id')
  async getRivalUserConfig(@Param('id', new IsIntPipe()) id: number) {
    let config = await this.userConfigService.findOne({ userConfigId: id });

    if (!config) {
      throw new BadRequestException('User is not exist!');
    }

    return {
      image: config.image,
      prefix: config.prefix,
      name: config.name,
      level: config.level,
      scores: {
        rank: config.scores.rank,
        overall: Math.floor(((config.scores.attack + config.scores.defense) * 1000) / 2) / 100,
      },
    };
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Reset notification count',
  })
  @Post('notification/reset')
  resetNotification(@UserPayload() user: IUserPayload): Promise<Date> {
    return this.userConfigService.manageNotification(user.configId, 'clear');
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Chance machine',
  })
  @Get('chance')
  async getChance(@UserPayload() user: IUserPayload) {
    const userConfig = await this.userConfigService.findOne({ userId: user.id });

    if (!userConfig) {
      throw new BadRequestException('User has no config!');
    }

    if (!userConfig.lastTryChance || Date.now() - new Date(userConfig.lastTryChance).getTime() > 43200000) {
      //try chance
      const chances = this.generateRandomNumbersAndFindMostFrequent();

      let rewards = 0;
      const factor = userConfig.level * 100;
      switch (chances.count) {
        case 1:
          rewards = 500 + factor;
          break;
        case 2:
          rewards = 1000 + 2 * factor;
          break;
        case 3:
          rewards = 5000 + 5 * factor;
          break;
        case 4:
          rewards = 20000 + 10 * factor;
          break;
        case 5:
          rewards = 80000;
          break;
        case 6:
          rewards = 150000;
          break;
        default:
          rewards = 500 + factor;
          break;
      }

      //update user coins
      const newCoin = await this.coinService.updateAmount(user.configId, 'add', rewards);

      //update last try chance
      const newConfig = await this.userConfigService.updateLastTryChance(user);

      return {
        chances: chances.chances,
        selectedId: chances.count > 1 ? chances.mostFrequentNumber : -1,
        rewards,
        config: newConfig,
        coin: newCoin,
      };
    } else {
      throw new BadRequestException('You have attempted your chance. Please try again in 12 hours!');
    }
  }

  /**
   * Generates an array of 6 random numbers between 0 and 7.
   * Finds the most frequent number in the array and returns it along with its count.
   */
  private generateRandomNumbersAndFindMostFrequent() {
    // Step 1: Generate 6 random numbers between 1 and 14
    const chances: number[] = Array.from({ length: 6 }, () => Math.ceil(Math.random() * 14));

    // Step 2: Count occurrences of each number
    const occurrences: { [key: number]: number } = {};
    chances.forEach((num) => {
      occurrences[num] = (occurrences[num] || 0) + 1;
    });

    // Step 3: Find the most frequent number
    let mostFrequentNumber = -1;
    let maxCount = 0;

    Object.keys(occurrences).forEach((num) => {
      const count = occurrences[parseInt(num, 10)];
      if (count > maxCount) {
        mostFrequentNumber = parseInt(num, 10);
        maxCount = count;
      }
    });

    // Step 4: Return the result
    return {
      chances,
      mostFrequentNumber,
      count: maxCount,
    };
  }
}
