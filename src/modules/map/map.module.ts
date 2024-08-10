import { Module } from '@nestjs/common';
import { MapController } from './map.controller';
import { CacheModule } from '../cache/cache.module';
import { MapService } from './map.service';
import { MapBlocksService } from './mapBlocks.service';
import { GeneralService } from 'src/shared/services/general.service';
import { PrismaService } from 'src/shared/services/prisma.service';
import { ConfigService } from 'src/shared/services/config.service';
import { ResourceTypesService } from '../resource/resourceTypes.service';

@Module({
  imports: [CacheModule],
  controllers: [MapController],
  providers: [GeneralService, ConfigService, PrismaService, MapService, MapBlocksService, ResourceTypesService],
})
export class MapModule {}
