import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { VillageService } from './village.service';
import { UserPayload, IUserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Maps, Villages } from '@prisma/client';
import { PeopleService } from '../people/people.service';
import { CreateVillageDto, InputCreateVillageDto, VillageWithBuildingAndPeople } from './dtos/village.dto';
import { BuildingsService } from '../buildings/buildings.service';
import { ThrottlerGuard } from '@nestjs/throttler';
import { MapService } from '../map/map.service';
import { PeopleTypesService } from '../people/peopleTypes.service';
import { BuildingTypesService } from '../buildings/buildingTypes.service';
import { UsersConfigService } from '../users/userConfig.service';
import { MapBlocksService } from '../map/mapBlocks.service';
import { MapTiles } from '../map/models/mapTileData.model';
import { MapBlocksWithDecodedTiles, MapCoordinate } from '../map/models/map.model';
import { VillageNameService } from './villageName.service';
import { AiHelperService } from '../AI/aiHelper.service';
import { IsIntPipe } from 'src/shared/pipes/isIntPipe.pipe';
import { UserConfigIncluded } from '../users/dtos/userConfig.dto';
import { ColorService } from 'src/shared/services/color.service';
import { BuildingsController } from '../buildings/buildings.controller';

@ApiTags('villages')
@Controller('villages')
@UseGuards(ThrottlerGuard)
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class VillageController {
  constructor(
    private readonly colorService: ColorService,
    private readonly userConfigService: UsersConfigService,
    private readonly vilService: VillageService,
    private readonly peopleService: PeopleService,
    private readonly peopleTypesService: PeopleTypesService,
    private readonly buildingsService: BuildingsService,
    private readonly buildingsController: BuildingsController,
    private readonly buildingTypesService: BuildingTypesService,
    private readonly mapService: MapService,
    private readonly mapBlocksService: MapBlocksService,
    private readonly vilNameService: VillageNameService,
    private readonly aiHelperService: AiHelperService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Get user villages with buildings and people or create for new user',
  })
  @Get()
  async getVillages(@UserPayload() user: IUserPayload): Promise<VillageWithBuildingAndPeople[]> {
    const villages = await this.vilService.findAll(user.configId);
    const villagesWithBuildingsAndPeople = await Promise.all(
      villages.map(async (village) => {
        const buildings = await this.buildingsService.findAll(village.id);
        const people = await this.peopleService.findAllAndUpdate(village.id, village.peopleRate, village.maxPeople);

        //check if building upgrade finished and automatically approve
        for (let i = 0; i < buildings.length; i++) {
          const building = buildings[i];
          if (building.buildingUpdate) {
            const now = Date.now();
            const finish = new Date(building.buildingUpdate.finishAt).getTime();
            if (now - finish > 0) {
              buildings[i] = await this.buildingsController.processClaimingBuildings(user, building);
            }
          }
        }

        //check village level and update it in village and map
        const palaceType = await this.buildingTypesService.findOne({ buildingName: 'palace' });
        const palaceLevel = buildings.find((x) => x.buildingTypeId === palaceType?.id)?.level || 0;
        if (palaceLevel < 100 && palaceLevel > village.level) {
          //update village level
          await this.vilService.updateOne(user.configId, village.id, { level: 1 });
          village.level++;

          //update map data
          const block = (await this.mapBlocksService.getBlock(
            village.mapId,
            village.coordinate,
            'decoded'
          )) as MapBlocksWithDecodedTiles;
          if (village.tileId >= 0 && village.tileId < 36) {
            if (block.tiles[village.tileId].extra && block.tiles[village.tileId].extra?.village) {
              block.tiles[village.tileId].extra!.village!.level++;
            }
            await this.mapBlocksService.updateBlockTiles(village.mapId, village.coordinate, block.tiles);
          }
        }

        return {
          ...village,
          buildings: buildings,
          people: people.data,
        } as VillageWithBuildingAndPeople;
      })
    );

    //create a capital village + people and building for this village
    if (villagesWithBuildingsAndPeople.length === 0) {
      //get userConfig
      const userConfig: UserConfigIncluded | null = await this.userConfigService.findOne({ userId: user.id });
      if (!userConfig) {
        throw new BadRequestException('No valid user config!');
      }

      //get active map
      let activeMap = await this.mapService.findActiveMap();
      if (!activeMap) {
        throw new BadRequestException('No active map found(1)!');
      }

      //check if needs to add ai village or not
      if (this.aiHelperService.checkAIBlock(activeMap.nextCoordinate)) {
        await this.aiHelperService.addNewBlockVillage();
        activeMap = await this.mapService.findActiveMap();
        if (!activeMap) {
          throw new BadRequestException('No active map found(2)!');
        }
      }

      //change the user config color to make sure there is
      //no conflict between users in map.
      userConfig.color = this.colorService.generateColorHexBasedOnMapLocation(
        new MapCoordinate(activeMap.nextCoordinate)
      );
      await this.userConfigService.update(user, { color: userConfig.color });

      //create new village with people and buildings
      //the default tileId must not in the border of the map block
      const avaTileIds = [7, 8, 9, 10, 14, 15, 16, 19, 20, 21, 22, 25, 26, 27, 28];
      const tileId = avaTileIds[Math.floor(Math.random() * avaTileIds.length)];
      const capital = true;
      const name = await this.vilNameService.getRandomName();
      villagesWithBuildingsAndPeople.push(
        await this.createVillage(user, activeMap, name, capital, activeMap.nextCoordinate, tileId, userConfig)
      );
    }
    return villagesWithBuildingsAndPeople;
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Update the village title',
  })
  @Put('/:villageId')
  async updateVillageTitle(
    @UserPayload() user: IUserPayload,
    @Param('villageId', new IsIntPipe()) viId: number,
    @Body() body: { name: string }
  ): Promise<Villages> {
    if (body.name.length > 20) {
      throw new BadRequestException('Name must be limited to a maximum of 20 characters');
    }

    //update map data
    const village = await this.vilService.findOne(user.configId, viId);
    if (!village) {
      throw new BadRequestException('No valid village!');
    }

    if (~(await this.mapService.updateVillageData(village, { title: body.name }))) {
      throw new BadRequestException('the operation is failed!');
    }

    //update village data
    return this.vilService.updateTitle(user.configId, +viId, body.name);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Get random name for village',
  })
  @Get('/random-name')
  getRandomName(): Promise<string> {
    return this.vilNameService.getRandomName();
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Create new village using settler',
  })
  @ApiBody({
    type: InputCreateVillageDto,
  })
  @Post('/new')
  async createNewVillage(
    @UserPayload() user: IUserPayload,
    @Body() body: InputCreateVillageDto
  ): Promise<VillageWithBuildingAndPeople> {
    //find capital village
    const capitalVillage = await this.vilService.findCapital(user.configId);
    if (!capitalVillage) {
      throw new UnauthorizedException();
    }

    //check if user has settler available
    const settler = await this.peopleService.findSettlers(capitalVillage.id);
    if (!settler || settler.amount === 0) {
      throw new BadRequestException('No settler detected!');
    }

    //validate if tile is proper to create village
    if (
      !(await this.mapService.validateTileForAddVillage({
        mapId: body.mapId,
        blockCo: body.coordinate,
        tileId: body.tileId,
      }))
    ) {
      throw new BadRequestException('tile is not suitable for create new village');
    }

    //get userConfig
    const userConfig: UserConfigIncluded | null = await this.userConfigService.findOne({ userId: user.id });
    if (!userConfig) {
      throw new BadRequestException('No user config found!');
    }

    //check if the tile is conquered with user
    const map = await this.mapService.findOne(body.mapId);
    if (!map) {
      throw new BadRequestException('No active map found');
    }

    const block = (await this.mapBlocksService.getBlock(
      map.id,
      body.coordinate,
      'decoded'
    )) as MapBlocksWithDecodedTiles;
    const targetTile = block.tiles.find((tile) => tile.id === body.tileId) as MapTiles;
    if (
      !targetTile ||
      !targetTile.extra ||
      !targetTile.extra.conquer ||
      targetTile.extra.conquer.userConfigId !== userConfig.id
    ) {
      throw new BadRequestException('This tile is not associated with the user.');
    }

    //add new village
    const village = await this.createVillage(
      user,
      map,
      body.title,
      false,
      block.coordinate,
      targetTile!.id!,
      userConfig
    );

    //use settler
    await this.peopleService.useForBuildingOrPeople(capitalVillage.id, [
      {
        peopleTypesId: settler.peopleTypesId,
        value: 1,
      },
    ]);

    //level progress in userConfig
    await this.userConfigService.levelProgress(user, 50);

    return village;
  }

  /**
   * creates a new village with associated buildings, people, and other properties.
   *
   * @param user - the user payload that will own the village.
   * @param activeMap - the active map where the village will be created.
   * @param title - the title of the new village.
   * @param capital - indicates whether the village is a capital.
   * @param tileId - the ID of the tile where the village will be placed.
   * @returns the created village, its buildings, and its people
   */
  private async createVillage(
    user: IUserPayload,
    activeMap: Maps,
    title: string,
    capital: boolean,
    coordinate: string,
    tileId: number,
    userConfig: UserConfigIncluded
  ): Promise<VillageWithBuildingAndPeople> {
    //create village
    const createVillageDto: CreateVillageDto = {
      title: title,
      mapId: activeMap.id,
      coordinate: coordinate,
      tileId: tileId,
      capital: capital,
      level: 0,
      defense: 0,
      traps: 0,
      peopleRate: 2,
      maxPeople: 50,
      usersConfigId: user.configId,
    };
    const village = await this.vilService.create(user.configId, createVillageDto);

    try {
      if (capital) {
        //create map block for this village
        await this.mapService.addNewBlockWithVillage(activeMap.id, village, userConfig);
      } else {
        //add village in user's block
        if (
          !(await this.mapService.addNewVillage(
            {
              mapId: activeMap.id,
              blockCo: coordinate,
              tileId: tileId,
            },
            village
          ))
        ) {
          throw new BadRequestException('The village cannot be created');
        }
      }

      //create people (all types for capital village)
      const peopleTypes = await this.peopleTypesService.findAll();
      const people = await this.peopleService.createPeople(village.id, peopleTypes);

      //create buildings
      const buildingTypes = await this.buildingTypesService.findAll();
      const buildingWithUpdates = await this.buildingsService.createBuildings(village.id, buildingTypes);

      //gather to send to user
      return {
        ...village,
        buildings: buildingWithUpdates,
        people: people,
      } as VillageWithBuildingAndPeople;
    } catch (error) {
      //remove incomplete village
      await this.vilService.remove(user.configId, village.id);
      throw error;
    }
  }
}
