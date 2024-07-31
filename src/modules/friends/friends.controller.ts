import { BadRequestException, Controller, Get, HttpCode, Post, Query, UseGuards } from '@nestjs/common';
import { FriendsService } from './friends.service';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { UserPayload, IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { ResourceTypesService } from '../resource/resourceTypes.service';
import { ResourceService } from '../resource/resource.service';
import { CreateFriendRefDto, GetFriendRefDto } from './dtos/friends.dto';

@ApiTags('friends')
@Controller('friends')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class FriendsController {
  constructor(
    private readonly friendsService: FriendsService,
    private readonly resourceTypesService: ResourceTypesService,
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
    const cache = await this.friendsService.getCache(user);
    if (cache) {
      return cache;
    }

    //if data is not on cache, we should calculate it
    //find all friends
    const friends = await this.friendsService.findAllReferences(user);

    //update their rates
    for (const friend of friends) {
      const coin = await this.resourceService.findOneByResourceTypeName(
        { id: friend.users.id, username: friend.users.username },
        'coin'
      );

      // calculate reward
      const newRate = this.friendsService.calculateReward(coin.data.rate);

      if (friend.rate !== newRate) {
        await this.friendsService.updateOne(friend.id, newRate);
        friend.rate = newRate;
      }
    }

    const newData = friends.map((x) => {
      return {
        name: x.users.name,
        rate: x.rate,
        level: x.users.usersConfig.level,
      } as GetFriendRefDto;
    });

    await this.friendsService.setCache(user, newData);

    return newData;
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Send reference',
  })
  @ApiQuery({
    name: 'ref',
    required: true,
    description: 'The ID of the reference user',
  })
  @Post('/reference')
  @HttpCode(204)
  async createNewFriend(@UserPayload() user: IUserPayload, @Query() query) {
    //get reference if any
    const reference = await this.friendsService.findOne(user, query.ref);

    if (reference) {
      throw new BadRequestException('Reference already assigned.');
    }

    const dto = {
      rate: 1,

      usersId: user.id,
      refUsersId: query.ref,
    } as CreateFriendRefDto;
    this.friendsService.create(dto);

    return;
  }
}
