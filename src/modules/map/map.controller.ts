// import { Body, Controller, HttpCode, Post } from '@nestjs/common';
// import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';
// import { MapService } from './map.service';
// import { MapCoordinate, MapBlockCompressed, MapBlock } from './models/map.model';

// @ApiTags('maps')
// @Controller('maps')
// export class MapController {
//   constructor(private readonly mapService: MapService) {}

//   @ApiOperation({
//     summary: 'Get the list of blocks according to coordinates',
//     description: 'Provides a list of map blocks based on the given coordinates.',
//   })
//   @ApiBody({
//     description: 'List of map coordinates',
//     type: [MapCoordinate],
//   })
//   @ApiResponse({
//     status: 200,
//     description: 'Returns a list of map blocks.',
//   })
//   @ApiResponse({
//     status: 400,
//     description: 'Bad request. Invalid coordinates provided.',
//   })
//   @HttpCode(200)
//   @Post()
//   getBlocks(@Body('') coordinates: MapCoordinate[]): MapBlockCompressed[] {
//     const blocks: MapBlock[] = [];

//     for (const coordinate of coordinates) {
//       blocks.push(this.mapService.generateBlock(coordinate));
//     }

//     const compressed = this.mapService.compressed(blocks);

//     return compressed;
//   }

//   // @ApiOperation({
//   //   summary: 'Get the list of blocks according to coordinates',
//   //   description: 'Provides a list of map blocks based on the given coordinates.',
//   // })
//   // @ApiBody({
//   //   description: 'List of map coordinates',
//   //   type: [MapCoordinate],
//   // })
//   // @ApiResponse({
//   //   status: 200,
//   //   description: 'Returns a list of map blocks.',
//   // })
//   // @ApiResponse({
//   //   status: 400,
//   //   description: 'Bad request. Invalid coordinates provided.',
//   // })
//   // @HttpCode(200)
//   // @Get()
//   // getHexagon(@Param('id') id: number): Response<MapItem[]> {
//   //   const blocks: MapBlock[] = [];

//   //   for (const coordinate of coordinates) {
//   //     blocks.push(this.mapService.generateBlock(coordinate));
//   //   }

//   //   return this.successResponse(blocks);
//   // }

//   //   @Get(':id')
//   //   findOne(@Param('id') id: string): string {
//   //     return `This action returns a #${id} user`;
//   //   }

//   //   @Post()
//   //   create(@Body() createUserDto: any): string {
//   //     return 'This action adds a new user';
//   //   }

//   //   @Put(':id')
//   //   update(@Param('id') id: string, @Body() updateUserDto: any): string {
//   //     return `This action updates a #${id} user`;
//   //   }

//   //   @Delete(':id')
//   //   remove(@Param('id') id: string): string {
//   //     return `This action removes a #${id} user`;
//   //   }
// }
