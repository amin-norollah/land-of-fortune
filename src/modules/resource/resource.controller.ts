import { BadRequestException, Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { ResourceService } from './resource.service';
import { IUserPayload, UserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Prisma, Resource } from '@prisma/client';
import { ResourceTypesService } from './resourceTypes.service';
import { ResourceTypes } from './dtos/resourceTypes.model';
import { GeneralService } from 'src/shared/services/general.service';
import { CreateTradeDto } from './dtos/resource.dto';
import { ConfigService } from 'src/shared/services/config.service';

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
    private readonly resourceService: ResourceService,
    private readonly resourceTypesService: ResourceTypesService,
    private readonly generalService: GeneralService
  ) {
    this.bucketSize = +this.configService.get<string>('TRADE_BUCKET_SIZE');
    this.priceFactor = +this.configService.get<string>('TRADE_PRICE_FACTOR');
    this.commissionPrice = +this.configService.get<string>('TRADE_COMMISSION_PRICE');
  }

  /**
   *
   */
  @ApiOperation({
    summary: 'Get and update or create user resources',
  })
  @Get()
  async getAllResources(@UserPayload() user: IUserPayload) {
    const foundData = await this.resourceService.findAll(user);

    //create resource for first time
    if (foundData.data.length === 0) {
      //get resource types
      const resourceTypes = await this.resourceTypesService.findAll();

      const resourcesDto: Prisma.ResourceCreateManyInput[] = resourceTypes.map((type: ResourceTypes) => {
        return {
          amount: 0,
          rate: type.name === 'coin' ? 540 : 50,
          maximum: type.name === 'coin' ? 0 : 500,
          price: type.name === 'coin' ? 0 : 0.5,
          usersId: user.id,
          resourceTypesId: type.id,
        };
      });

      await this.resourceService.create(resourcesDto);
      const createdData = await this.resourceService.findAll(user);

      //set data to cache
      this.resourceService.setCache(user, createdData.data);

      return createdData.data;
    }

    //update amounts after 1 hour
    if (this.generalService.getDifferenceInHours(foundData.data[0].updatedAt, new Date()) > 0.001) {
      foundData.data = await this.resourceService.updateAmounts(user, foundData.data);
      foundData.type = 'db';

      //set data to cache
      await this.resourceService.setCache(user, foundData.data);
    }

    return foundData.data;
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
    coin: Resource;
    target: Resource;
  }> {
    //get target and coin
    const target = await this.resourceService.findOneByResourceId(user, tradeDto.resourceId);
    const coin = await this.resourceService.findOneByResourceTypeName(user, 'coin');

    //calculate new price and trade worth
    const { numItemInTrade, worth, newPrice } = this.getTradeWorthAndNewPrice(tradeDto, target.data);

    //guard
    if (
      (target.data.amount < numItemInTrade && tradeDto.type === 'sell') ||
      (coin.data.amount < worth && tradeDto.type === 'buy')
    ) {
      throw new BadRequestException('Trade is not valid!');
    }

    //manage trade
    coin.data.amount = tradeDto.type === 'buy' ? coin.data.amount - worth : coin.data.amount + worth;
    const mainCoin = await this.resourceService.updateOne(user, coin.data, {});

    //manage target
    target.data.amount =
      tradeDto.type === 'buy' ? target.data.amount + numItemInTrade : target.data.amount - numItemInTrade;
    const newTarget = await this.resourceService.updateOne(user, target.data, { price: newPrice });

    return { coin: mainCoin, target: newTarget };
  }

  private getTradeWorthAndNewPrice(tradeDto: CreateTradeDto, target: Resource) {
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
        worth += this.bucketSize * (newPrice - this.commissionPrice);
        newPrice = newPrice - newPrice * this.priceFactor;
        newPrice = newPrice < 0.1 ? 0.1 : newPrice;
      }
    }

    return { numItemInTrade, worth, newPrice };
  }
}
