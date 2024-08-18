import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { MapService } from './map.service';
import { MapBlocksWithTiles, MapCoordinate } from './models/map.model';
import { MapBlocksService } from './mapBlocks.service';
import { JwtGuard } from '../auth/jwt.guard';

@ApiTags('maps')
@Controller('maps')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class MapController {
  constructor(
    private readonly mapService: MapService,
    private readonly mapBlockService: MapBlocksService
  ) {}

  @ApiOperation({
    summary: 'Get the list of blocks according to coordinates',
    description: 'Provides a list of map blocks based on the given coordinates.',
  })
  @ApiBody({
    description: 'List of map coordinates',
    type: [MapCoordinate],
  })
  @ApiResponse({
    status: 200,
    description: 'Returns a list of map blocks.',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request. Invalid coordinates provided.',
  })
  @HttpCode(200)
  @Post()
  async getBlocks(@Body('') coordinates: MapCoordinate[]) {
    const blocks: MapBlocksWithTiles[] = [];
    for (const coordinate of coordinates) {
      blocks.push(await this.mapBlockService.getBlocks(coordinate));
    }

    const compressed = this.mapBlockService.compressed(blocks);
    return compressed;
  }

  // @ApiOperation({
  //   summary: 'Get the list of blocks according to coordinates',
  //   description: 'Provides a list of map blocks based on the given coordinates.',
  // })
  // @ApiBody({
  //   description: 'List of map coordinates',
  //   type: [MapCoordinate],
  // })
  // @ApiResponse({
  //   status: 200,
  //   description: 'Returns a list of map blocks.',
  // })
  // @ApiResponse({
  //   status: 400,
  //   description: 'Bad request. Invalid coordinates provided.',
  // })
  // @HttpCode(200)
  // @Get()
  // getHexagon(@Param('id') id: number): Response<MapItem[]> {
  //   const blocks: MapBlock[] = [];

  //   for (const coordinate of coordinates) {
  //     blocks.push(this.mapService.generateBlock(coordinate));
  //   }

  //   return this.successResponse(blocks);
  // }

  //   @Get(':id')
  //   findOne(@Param('id') id: string): string {
  //     return `This action returns a #${id} user`;
  //   }

  //   @Post()
  //   create(@Body() createUserDto: any): string {
  //     return 'This action adds a new user';
  //   }

  //   @Put(':id')
  //   update(@Param('id') id: string, @Body() updateUserDto: any): string {
  //     return `This action updates a #${id} user`;
  //   }

  //   @Delete(':id')
  //   remove(@Param('id') id: string): string {
  //     return `This action removes a #${id} user`;
  //   }
}
