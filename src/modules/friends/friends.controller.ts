import { BadRequestException, Controller, Get, HttpCode, Post, Query, UseGuards } from '@nestjs/common';
import { FriendsService } from './friends.service';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { UserPayload, IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { ResourceService } from '../resource/resource.service';
import { CreateFriendRefDto, GetFriendRefDto } from './dtos/friends.dto';
import { CoinService } from '../resource/coin.service';

@ApiTags('friends')
@Controller('friends')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class FriendsController {
  constructor(
    private readonly friendsService: FriendsService,
    private readonly coinService: CoinService,
    private readonly resourceService: ResourceService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Get and update user friends',
  })
  @Get()
  async getFriends(@UserPayload() user: IUserPayload): Promise<GetFriendRefDto[]> {
    // if the data was on cache, return it
    const cache = await this.friendsService.getCache(user.configId);
    if (cache) {
      return cache;
    }

    // if data is not on cache, we should calculate it
    // find all friends
    const friends = await this.friendsService.findAllReferences(user.configId);

    // update their rates
    for (const friend of friends) {
      const coin = await this.coinService.findOneOrCreate(friend.userConfig.id);

      //guard
      if (!coin) continue;

      // calculate reward
      const newRate = this.friendsService.calculateReward(coin.rate, coin.extra);

      if (friend.rate !== newRate) {
        await this.friendsService.updateOne(friend.id, newRate);
        friend.rate = newRate;
      }
    }

    const newData = friends.map((x) => ({
        name: x.userConfig.name,
        image: x.userConfig.image,
        rate: x.rate,
        level: x.userConfig.level,
      } as GetFriendRefDto));

    await this.friendsService.setCache(user.configId, newData);

    return newData;
  }

  // /**
  //  *
  //  */
  // @ApiOperation({
  //   summary: 'Send reference',
  // })
  // @ApiQuery({
  //   name: 'ref',
  //   required: true,
  //   description: 'The config ID the reference user',
  // })
  // @Post('/reference')
  // @HttpCode(204)
  // async createNewFriend(@UserPayload() user: IUserPayload, @Query() query) {
  //   const ref = +((query.ref as string).substring(4) || '0'); //throw 4 first chars

  //   //get reference if any
  //   const reference = await this.friendsService.findOne(user.configId, ref);

  //   if (reference) {
  //     throw new BadRequestException('Reference already assigned.');
  //   }

  //   const dto = {
  //     rate: 5,

  //     usersConfigId: user.configId,
  //     refUsersConfigId: ref,
  //   } as CreateFriendRefDto;
  //   await this.friendsService.create(dto);

  //   return;
  // }
}
