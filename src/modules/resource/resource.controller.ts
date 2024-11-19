import { BadRequestException, Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { ResourceService } from './resource.service';
import { IUserPayload, UserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Bank, Coin, Prisma } from '@prisma/client';
import { ResourceTypesService } from './resourceTypes.service';
import { ResourceTypes } from './dtos/resourceTypes.model';
import { GeneralService } from 'src/shared/services/general.service';
import { CreateTradeDto, ManageBankDto, ResourceToFrontEnd, ResourceWithConsumption } from './dtos/resource.dto';
import { ConfigService } from '@nestjs/config';
import { CoinService } from './coin.service';
import { VillageService } from '../village/village.service';
import { BankService } from './bank.service';

@ApiTags('resource')
@Controller('resource')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class ResourceController {
  bucketSize = 250;
  priceFactor = 0.0001;
  commissionPrice = 0.002;

  constructor(
    private readonly configService: ConfigService,
    private readonly coinService: CoinService,
    private readonly bankService: BankService,
    private readonly resourceService: ResourceService,
    private readonly resourceTypesService: ResourceTypesService,
    private readonly villageService: VillageService,
    private readonly generalService: GeneralService
  ) {
    this.bucketSize = +(this.configService.get<string>('TRADE_BUCKET_SIZE') ?? 250);
    this.priceFactor = +(this.configService.get<string>('TRADE_PRICE_FACTOR') ?? 0.0001);
    this.commissionPrice = +(this.configService.get<string>('TRADE_COMMISSION_PRICE') ?? 0.002);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Get and update or create user resources',
  })
  @Get()
  async getAllResources(@UserPayload() user: IUserPayload): Promise<ResourceToFrontEnd[]> {
    let outputResource = await this.resourceService.findAll(user.configId);

    //get resource types
    const resourceTypes = await this.resourceTypesService.findAll();
    if (resourceTypes.length === 0) {
      throw new BadRequestException('There is no resource type. call administrator.');
    }

    //create resource for first time
    if (outputResource.data.length === 0) {
      //if it is from cache, it should be something missed!
      if (outputResource.type === 'cache') {
        outputResource = await this.resourceService.findAll(user.configId, true);
      }

      //there is no record so create new records
      if (outputResource.type === 'db' && outputResource.data.length === 0) {
        const resourcesDto: Prisma.ResourceCreateManyInput[] = resourceTypes.map((type: ResourceTypes) => ({
          amount: 500,
          rate: type.name === 'iron' ? 10 : 25,
          maximum: 500,
          price: type.name === 'iron' ? 0.8 : 0.5,
          usersConfigId: user.configId,
          resourceTypesId: type.id,
        }));

        const count = await this.resourceService.create(resourcesDto);
        const createdData = await this.resourceService.findAll(user.configId);

        //set data to cache
        await this.resourceService.setCache(user.configId, createdData.data);

        return createdData.data.map((resource) => {
          const type = resourceTypes.find((x) => x.id === resource.resourceTypesId);
          return {
            id: resource.id,
            amount: resource.amount,
            rate: resource.rate,
            maximum: resource.maximum,
            price: resource.price,
            updatedAt: resource.updatedAt,
            resourceTypesId: resource.resourceTypesId,
            resourceTypesName: type?.name || '',
          } as ResourceToFrontEnd;
        });
      }
    }

    //update amounts after 1 hour(set in env)
    if (
      this.generalService.getDifferenceInHours(outputResource.data[0].updatedAt, new Date(Date.now())) >
      this.resourceService.amountUpdateTime
    ) {
      //calculate new amounts and update foundData
      const updated = await this.resourceService.updateAmountsRegularly(user.configId, outputResource.data);
      if (updated.length > 0) {
        outputResource.data.forEach((data) => {
          const found = updated.find((x) => x.id === data.id);
          if (found) {
            data.amount = found.amount;
          }
        });
      }
      outputResource.type = 'db';

      //check if resources empty and need to reduce consumption
      outputResource.data.forEach(async (resource) => {
        if (resource.amount === 0) {
          const deficit = resource.consumption ? resource.consumption.value - resource.rate : 0;
          if (deficit > 0) {
            const type = await this.resourceTypesService.findOne({ resourceTypeId: resource.resourceTypesId });
            if (type)
              switch (type.name) {
                case 'food':
                  //remove extra army and reduce consumption
                  const applied = await this.villageService.applyFamineToVillages(user.configId, deficit);
                  if (applied > 0) {
                    await this.resourceService.updateConsumptions(
                      user.configId,
                      resource.resourceTypesId,
                      'sub',
                      applied
                    );
                  }
                  break;

                //TODO: for other resources if they are being consumed
                default:
                  break;
              }
          }
        }
      });
    }

    //cache data for when we get ata from db
    if (outputResource.type === 'db') {
      await this.resourceService.setCache(user.configId, outputResource.data);
    }

    return outputResource.data.map((resource) => {
      const type = resourceTypes.find((x) => x.id === resource.resourceTypesId);
      return {
        id: resource.id,
        amount: resource.amount,
        rate: resource.rate,
        maximum: resource.maximum,
        price: resource.price,
        updatedAt: resource.updatedAt,
        resourceTypesId: resource.resourceTypesId,
        resourceTypesName: type?.name || '',
        consumption: resource.consumption?.value,
      } as ResourceToFrontEnd;
    });
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Get or create coins',
  })
  @Get('coin')
  async getCoins(@UserPayload() user: IUserPayload) {
    const data = await this.coinService.findOneOrCreate(user.configId);
    if (!data) {
      throw new BadRequestException('User has no coin!');
    }
    return data;
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Claim user coins',
  })
  @Post('coin/claim')
  async claimCoins(@UserPayload() user: IUserPayload): Promise<{ coin: Coin | null; reward?: number }> {
    const data = await this.coinService.claimCoins(user.configId);
    if (!data.coin) {
      throw new BadRequestException('User has no coin!');
    }
    return data;
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Trade goods and update resources',
  })
  @ApiBody({
    type: CreateTradeDto,
  })
  @Post('trade')
  async trade(
    @UserPayload() user: IUserPayload,
    @Body() tradeDto: CreateTradeDto
  ): Promise<{
    coin: Coin;
    target: ResourceToFrontEnd;
  }> {
    //get target and coin
    const coin = await this.coinService.findOneOrCreate(user.configId);
    const target = await this.resourceService.findOneByResourceId(user.configId, tradeDto.resourceId);

    if (!coin) {
      throw new BadRequestException('User has no coin!');
    }

    if (!target.data) {
      throw new BadRequestException('The target resource is not exist!');
    }

    //calculate new price and trade worth
    const { numItemInTrade, worth, newPrice } = this.getTradeWorthAndNewPrice(tradeDto, target.data);

    //guard
    if (
      (target.data.amount < numItemInTrade && tradeDto.type === 'sell') ||
      (coin.amount < worth && tradeDto.type === 'buy') ||
      (numItemInTrade < 100 && tradeDto.type === 'sell')
    ) {
      throw new BadRequestException('Trade is not valid!');
    }

    //manage trade
    const actionCoin = tradeDto.type === 'buy' ? 'sub' : 'add';
    const mainCoin = await this.coinService.updateAmount(user.configId, actionCoin, worth);

    //manage target
    const actionTarget = tradeDto.type === 'buy' ? 'add' : 'sub';
    const newTarget = await this.resourceService.updateOne(user.configId, target.data, actionTarget, {
      amount: numItemInTrade,
      price: newPrice,
    });

    return {
      coin: mainCoin!,
      target: {
        id: newTarget.id,
        amount: newTarget.amount,
        rate: newTarget.rate,
        maximum: newTarget.maximum,
        price: newTarget.price,
        updatedAt: newTarget.updatedAt,
        resourceTypesId: newTarget.resourceTypesId,
        resourceTypesName: tradeDto.resourceTypeName,
        consumption: newTarget.consumption?.value,
      },
    };
  }

  /**
   *
   */
  private getTradeWorthAndNewPrice(tradeDto: CreateTradeDto, target: ResourceWithConsumption) {
    let numItemInTrade = 0;
    let worth = 0;
    let newPrice = target.price;

    for (let i = 1; i <= tradeDto.numBuckets; i++) {
      if (tradeDto.type === 'buy') {
        if (i * this.bucketSize + target.amount <= target.maximum) {
          numItemInTrade += this.bucketSize;
          worth += this.bucketSize * (newPrice + this.commissionPrice);
          newPrice = newPrice + newPrice * this.priceFactor;
        } else {
          worth += (target.maximum - target.amount - numItemInTrade) * (newPrice + this.commissionPrice);
          numItemInTrade = target.maximum - target.amount;
          break;
        }
      } else {
        numItemInTrade += this.bucketSize;
        if (numItemInTrade <= target.amount) {
          worth += this.bucketSize * (newPrice - this.commissionPrice);
        } else {
          numItemInTrade = target.amount;
          worth += numItemInTrade * (newPrice - this.commissionPrice);
        }
        newPrice = newPrice - newPrice * 0.0075;
        newPrice = newPrice < 0.1 ? 0.1 : newPrice;
      }
    }

    return { numItemInTrade, worth, newPrice };
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Get bank data',
  })
  @Get('bank')
  async getBankDeposit(@UserPayload() user: IUserPayload): Promise<Bank | null> {
    const data = await this.bankService.findOne(user.configId);
    return data;
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Create bank',
  })
  @Post('bank')
  async createBank(@UserPayload() user: IUserPayload): Promise<Bank> {
    //burn cost
    const coin = await this.coinService.findOneOrCreate(user.configId);
    if (!coin || coin.amount < 1000) {
      throw new BadRequestException('coin');
    }
    await this.coinService.updateAmount(user.configId, 'sub', 1000);

    //check has no bank
    const bank = await this.bankService.findOne(user.configId);
    if (bank) {
      throw new BadRequestException('bank');
    }

    //create
    return this.bankService.create(user.configId);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Upgrade bank',
  })
  @Put('bank/upgrade')
  async upgradeBank(@UserPayload() user: IUserPayload): Promise<Bank | null> {
    //get bank
    const bank = await this.bankService.findOne(user.configId);
    if (!bank) {
      throw new BadRequestException('no-bank');
    }
    const newMax = bank.max * 2;

    //burn cost
    const coin = await this.coinService.findOneOrCreate(user.configId);

    if (!coin || coin.amount < newMax) {
      throw new BadRequestException('coin');
    }
    await this.coinService.updateAmount(user.configId, 'sub', newMax);

    //update it
    return this.bankService.upgrade(user.configId, newMax);
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Manage bank',
  })
  @ApiBody({
    type: ManageBankDto,
  })
  @Put('bank/manage')
  async manageBank(@UserPayload() user: IUserPayload, @Body() dto: ManageBankDto): Promise<Bank | null> {
    // Fetch the user's bank details
    const bank = await this.bankService.findOne(user.configId);
    if (!bank) {
      throw new BadRequestException('no-bank');
    }

    // Fetch or create the user's coin details
    const coin = await this.coinService.findOneOrCreate(user.configId);
    if (!coin) {
      throw new BadRequestException('coin');
    }

    // Handle deposit operations
    if (dto.type === 'deposit') {
      const freeSpace = bank.max - bank.amount;

      if (!dto.complete) {
        // Check if there is enough space in the bank for the deposit
        if (freeSpace < dto.amount) {
          throw new BadRequestException('space');
        }

        // Check if the user has enough coins to deposit
        if (coin.amount < dto.amount) {
          throw new BadRequestException('coin');
        }

        // Deduct the deposited amount from coins and add to the bank
        await this.coinService.updateAmount(user.configId, 'sub', dto.amount);
        return this.bankService.manage(user.configId, 'add', dto.amount);
      } else {
        // If the transaction is marked as complete, deposit as much as possible
        const value = Math.min(freeSpace, coin.amount);
        if (value > 0) {
          await this.coinService.updateAmount(user.configId, 'sub', value);
          return this.bankService.manage(user.configId, 'add', value);
        } else {
          // Return the unchanged bank if no transaction is possible
          return bank;
        }
      }
    }

    // Handle withdraw operations
    else {
      if (!dto.complete) {
        // Check if the bank has enough funds to withdraw
        if (bank.amount < dto.amount) {
          throw new BadRequestException('fund');
        }

        // Deduct the withdrawn amount from the bank and add to coins
        await this.coinService.updateAmount(user.configId, 'add', dto.amount);
        return this.bankService.manage(user.configId, 'sub', dto.amount);
      } else {
        // If the transaction is marked as complete, withdraw all available funds
        await this.coinService.updateAmount(user.configId, 'add', bank.amount);
        return this.bankService.manage(user.configId, 'sub', bank.amount);
      }
    }
  }
}
