import { BadRequestException, Body, Controller, Get, HttpCode, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import {
  GetMapDataDTO,
  MapBlockCompressed,
  MapBlocksWithDecodedTiles,
  MapBlocksWithEncodedTiles,
} from './models/map.model';
import { MapBlocksService } from './mapBlocks.service';
import { JwtGuard } from '../auth/jwt.guard';
import { MapNeighborsService } from './mapNeighbors.service';
import { UserPayload, IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { CreateNewConquerTile, UpdateNewConquerTile } from './models/mapConquer.mode';
import { UsersConfigService } from '../users/userConfig.service';
import { CoinService } from '../resource/coin.service';
import { MapExtraConquerData, MapExtraData } from './models/mapTileData.model';
import { Coin, MapTileUpgradeQueue } from '@prisma/client';
import { MapTileUpgradeQueueService } from './mapTileUpgradeQueue.service';
import { MapConquerTypes } from 'src/shared/types/mapTypes.type';
import { MapTileUpgradeBenefitsService } from './mapTileUpgradeBenefits.service';
import { MapTileAssigneeService } from './mapTileAssignee.service';
import { IMapAddress } from './models/mapAddress.model';
import { MapTileUpgradeBenefits } from './models/mapTileUpgradeBenefits.model';
import { UserConfigIncluded } from '../users/dtos/userConfig.dto';

@ApiTags('maps')
@Controller('maps')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class MapController {
  readonly tilePrice = 125;

  constructor(
    private readonly usersConfigService: UsersConfigService,
    private readonly mapTileAssigneeService: MapTileAssigneeService,
    private readonly mapBlockService: MapBlocksService,
    private readonly mapNeighborsService: MapNeighborsService,
    private readonly mapTileQueueService: MapTileUpgradeQueueService,
    private readonly mapTileBenefitsService: MapTileUpgradeBenefitsService,
    private readonly coinService: CoinService
  ) {}

  @ApiOperation({
    summary: 'Get the list of blocks according to coordinates',
    description: 'Provides a list of map blocks based on the given coordinates.',
  })
  @ApiBody({
    type: GetMapDataDTO,
  })
  @ApiResponse({
    status: 200,
    description: 'Returns a list of map blocks.',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request. Invalid coordinates provided.',
  })
  @HttpCode(201)
  @Post()
  async getBlocks(@UserPayload() user: IUserPayload, @Body('') body: GetMapDataDTO): Promise<MapBlockCompressed[]> {
    if (body.coordinates.length >= 26) {
      throw new BadRequestException('The user cannot request this amount of data.');
    }

    //find all blocks
    const blocks: MapBlocksWithEncodedTiles[] = await this.mapBlockService.getBlocks(+body.mapId, body.coordinates);

    // const data = await this.mapBlockService.getBlock(+body.mapId, '0,1', 'decoded');
    // console.log(data.tiles);
    // console.log(blocks.map((x) => x.tiles));

    return this.mapBlockService.compressed(blocks);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Conquer new tile',
  })
  @ApiBody({
    type: CreateNewConquerTile,
  })
  @Post('/conquer')
  async createNewVillage(
    @UserPayload() user: IUserPayload,
    @Body() body: CreateNewConquerTile
  ): Promise<{
    coin: Coin;
    block: MapBlocksWithDecodedTiles;
    userConfig: UserConfigIncluded;
  }> {
    const address: IMapAddress = body;

    //check if this tile is not conquered
    const blocks = await this.mapNeighborsService.findNeighborsBlocks(address);
    const tiles = this.mapNeighborsService.extractTiles(blocks, address.tileId);

    //first one is the target block
    if (!tiles.targetTile || (tiles.targetTile.extra && tiles.targetTile.extra.conquer)) {
      throw new BadRequestException('The tile is occupied before!');
    }

    //find userConfig
    const userConfig = await this.usersConfigService.findByUserId(user);
    if (!userConfig) {
      throw new BadRequestException('User config not found!');
    }

    //check if user has at least conquered one tile in neighbors
    if (!tiles.otherTiles.some((tile) => tile.extra?.conquer?.userConfigId === userConfig.id)) {
      throw new BadRequestException('First conquer the neighboring tiles before proceeding.');
    }

    //land price
    const tileActualPrice = this.calculatePriceOfNewLand(userConfig.conquered, this.tilePrice);

    //check if user has sufficient coin
    const coin = await this.coinService.findOneOrCreate(user.configId);

    if (!coin || coin.amount < tileActualPrice) {
      throw new BadRequestException('Insufficient coin.');
    }

    //conquer the tile for user
    const outputTile = blocks.targetBlock.tiles.find((tile) => tile.id === address.tileId);
    if (!outputTile) {
      throw new BadRequestException('Something happened in loading map data!');
    }

    if (!outputTile.extra) outputTile.extra = new MapExtraData();
    outputTile.extra.conquer = {
      userConfigId: userConfig.id,
      type: 'none' as MapConquerTypes,
      color: userConfig.color,
    } as MapExtraConquerData;

    await this.mapBlockService.updateBlockTiles(address.mapId, address.blockCo, blocks.targetBlock.tiles);

    //burn coin and return new amount of coins
    const newCoin = await this.coinService.updateAmount(user.configId, 'sub', tileActualPrice);

    //update userConfig with new conquered
    const newUserConfig = await this.usersConfigService.updateConqueredNum(user, 'add');

    //assign benefits to user
    await this.mapTileAssigneeService.assign(
      user.configId,
      new MapTileUpgradeBenefits(),
      'tile',
      address,
      'none' as MapConquerTypes,
      outputTile.extra.resource || []
    );

    //level progress in userConfig
    await this.usersConfigService.levelProgress(user, 5);

    return { coin: newCoin!, block: blocks.targetBlock, userConfig: newUserConfig! };
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Develop Conquered tile',
  })
  @ApiBody({
    type: UpdateNewConquerTile,
  })
  @Put('/develop')
  async developTile(
    @UserPayload() user: IUserPayload,
    @Body() body: UpdateNewConquerTile
  ): Promise<{
    queue?: MapTileUpgradeQueue;
    block?: MapBlocksWithDecodedTiles;
  }> {
    const { mapId, blockCo, tileId, type } = body;
    const address: IMapAddress = { mapId, blockCo, tileId };

    //guard
    if (type === 'village') {
      throw new BadRequestException('Invalid type!');
    }

    //check if this tile is conquered by user
    const blocks = await this.mapNeighborsService.findNeighborsBlocks(address);
    const tiles = this.mapNeighborsService.extractTiles(blocks, address.tileId);

    if (
      !tiles.targetTile ||
      !tiles.targetTile.extra ||
      !tiles.targetTile.extra.conquer ||
      tiles.targetTile.extra.conquer.userConfigId !== user.configId
    ) {
      throw new BadRequestException('The tile is not assigned to this user!');
    }

    //check if user has sufficient coin
    if (type !== 'none') {
      //get map tile upgrade benefits
      const mapBenefits = await this.mapTileBenefitsService.findOne({ benefitName: type });

      const coin = await this.coinService.findOneOrCreate(user.configId);

      if (!coin || !mapBenefits || coin.amount < mapBenefits.price) {
        throw new BadRequestException('Insufficient coin.');
      }

      //burn coin
      await this.coinService.updateAmount(user.configId, 'sub', mapBenefits.price);

      //develop the tile for user
      const threeHoursLater = new Date(Date.now());
      //add 3 hours (fix to 3 hours)
      threeHoursLater.setSeconds(threeHoursLater.getSeconds() + mapBenefits.time);
      // threeHoursLater.setMinutes(threeHoursLater.getMinutes() + 1);
      const queue = await this.mapTileQueueService.create(user.configId, {
        mapId: address.mapId,
        coordinate: address.blockCo,
        tileId: address.tileId,
        userConfigId: user.configId,
        type: type as MapConquerTypes,
        finishAt: threeHoursLater,
        benefitsId: mapBenefits.id,
      });

      //return the queue
      return { queue };
    } else {
      //when user wants to destroy previous developments
      const outputTile = blocks.targetBlock.tiles.find((tile) => tile.id === address.tileId);

      if (!outputTile || !outputTile.extra || !outputTile.extra.conquer) {
        throw new BadRequestException('Something happened in loading map data');
      }

      //get map tile upgrade benefits
      const mapBenefits = await this.mapTileBenefitsService.findOne({ benefitName: outputTile.extra.conquer.type });

      //remove resource benefits from user
      await this.mapTileAssigneeService.revoke(
        user.configId,
        mapBenefits,
        'develop',
        {
          mapId: address.mapId,
          blockCo: address.blockCo,
          tileId: address.tileId,
        },
        outputTile.extra.conquer.type as MapConquerTypes,
        outputTile.extra.resource || []
      );

      //change tile data
      if (outputTile.extra && outputTile.extra.conquer) {
        outputTile.extra.conquer.type = 'none' as MapConquerTypes;
      }
      await this.mapBlockService.updateBlockTiles(address.mapId, address.blockCo, blocks.targetBlock.tiles);

      //return block for none type, means there is no queue
      return { block: blocks.targetBlock };
    }
  }

  /**
   *
   */

  @ApiOperation({
    summary: 'Upgrade map tiles according to queue',
  })
  @ApiBody({
    type: GetMapDataDTO,
  })
  @HttpCode(200)
  @Get('/check-develop')
  async upgradeTiles(@UserPayload() user: IUserPayload): Promise<{ reload: boolean; queues: MapTileUpgradeQueue[] }> {
    //get user mapQueue
    let queues: MapTileUpgradeQueue[] = await this.mapTileQueueService.findAll(user.configId);

    //array to store IDs of processed queues
    const processedQueueIds: number[] = [];
    const now = Date.now() + 30000; //add 30 seconds to handle upgrades that are almost finished and prevent new API call
    for (const queue of queues) {
      //if time to upgrade arrives
      if (new Date(queue.finishAt).getTime() <= now) {
        //apply tile upgrade
        const block = (await this.mapBlockService.getBlock(
          queue.mapId,
          queue.coordinate,
          'decoded'
        )) as MapBlocksWithDecodedTiles;

        //develop the tile for user and upgrade
        const outputTile = block.tiles.find((tile) => tile.id === queue.tileId);
        if (!outputTile || !outputTile.extra || !outputTile.extra.conquer) {
          throw new BadRequestException('Something happened in loading map data');
        }

        if (outputTile.extra && outputTile.extra.conquer) {
          outputTile.extra.conquer.type = queue.type;
        }
        await this.mapBlockService.updateBlockTiles(queue.mapId, queue.coordinate, block.tiles);

        //assign benefits to user
        const mapBenefits = await this.mapTileBenefitsService.findOne({ benefitName: queue.type });

        await this.mapTileAssigneeService.assign(
          user.configId,
          mapBenefits,
          'develop',
          {
            mapId: queue.mapId,
            blockCo: queue.coordinate,
            tileId: queue.tileId,
          },
          queue.type as MapConquerTypes,
          outputTile.extra.resource || []
        );

        //remove queue
        await this.mapTileQueueService.remove(user.configId, queue.id);

        //add the queue ID to the processed list
        processedQueueIds.push(queue.id);
      }
    }

    //remove processed queues
    queues = queues.filter((x) => !processedQueueIds.includes(x.id));

    return {
      reload: processedQueueIds.length > 0,
      queues,
    };
  }

  /**
   *
   */
  private calculatePriceOfNewLand(numTiles: number, price: number) {
    return Math.floor(price + price * Math.pow(1.3, numTiles - 1));
  }
}
