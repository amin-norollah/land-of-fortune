import { BadRequestException, Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { MapService } from './map.service';
import { GetMapDataDTO, MapBlockCompressed, MapBlocksWithEncodedTiles } from './models/map.model';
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
  @HttpCode(200)
  @Post()
  async getBlocks(@Body('') body: GetMapDataDTO): Promise<MapBlockCompressed[]> {
    if (body.coordinates.length >= 14) {
      throw new BadRequestException('The user cannot request this amount of data.');
    }

    const blocks: MapBlocksWithEncodedTiles[] = await this.mapBlockService.getBlocks(+body.mapId, body.coordinates);

    return this.mapBlockService.compressed(blocks);
  }
}
