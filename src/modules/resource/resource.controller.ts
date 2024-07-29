import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';
import { ResourceService } from './resource.service';
import { IUserPayload, UserPayload } from 'src/shared/decorators/user-payload.decorator';
import { Prisma } from '@prisma/client';
import { ResourceTypesService } from './resourceTypes.service';
import { ResourceTypes } from './dtos/resourceTypes.model';
import { GeneralService } from 'src/shared/services/general.service';

@ApiTags('users')
@Controller('resource')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class ResourceController {
  constructor(
    private readonly resourceService: ResourceService,
    private readonly resourceTypesService: ResourceTypesService,
    private readonly generalService: GeneralService
  ) {}

  /**
   *
   */
  @ApiOperation({
    summary: 'Get user resources',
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
          price: type.name === 'coin' ? 0 : 1,
          usersId: user.id,
          resourceTypesId: type.id,
        };
      });
      await this.resourceService.create(user, resourcesDto);
      const createdData = await this.resourceService.findAll(user);

      //set data to cache
      this.resourceService.setCache(user, createdData.data);

      return createdData.data;
    }

    //update amounts after 1 hour
    if (this.generalService.getDifferenceInHours(foundData.data[0].updatedAt, new Date()) > 1) {
      foundData.data = await this.resourceService.updateAmounts(user, foundData.data);
      foundData.type = 'db';

      //set data to cache
      await this.resourceService.setCache(user, foundData.data);
    }

    return foundData.data;
  }

  //   /**
  //    *
  //    */
  //   @ApiOperation({
  //     summary: 'Update amounts',
  //   })
  //   @Put('config/:id')
  //   async updateUserConfig(
  //     @UserPayload() user: IUserPayload,
  //     @Param('id') id: number,
  //     @Body() updateUserConfigDto: UpdateUserConfigDto
  //   ): Promise<UsersConfig> {
  //     const config = await this.userConfigService.update(user, id, updateUserConfigDto);
  //     return config;
  //   }
}
