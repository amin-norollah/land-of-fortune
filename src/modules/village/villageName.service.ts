import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';
import { Injectable, Inject } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { ConfigService } from 'src/shared/services/config.service';

@Injectable()
export class VillageNameService {
  private cacheTTL: number;

  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('STATIC_CACHE_TTL');
  }

  /**
   * Fetch names from JSON and cache them
   */
  async fetchAndCacheNames(): Promise<string[]> {
    const cachedNames = await this.cacheManager.get<string[]>('village_names');
    if (cachedNames) {
      return cachedNames;
    }

    try {
      const filePath = path.join(__dirname, 'names.json');
      const names = JSON.parse(fs.readFileSync(filePath, 'utf-8'));

      await this.cacheManager.set('village_names', names, this.cacheTTL);

      return names;
    } catch (error) {
      return [];
    }
  }

  /**
   * Get a random name from the cached list
   */
  async getRandomName(): Promise<string> {
    const names = await this.fetchAndCacheNames();

    if (names.length === 0) {
      return 'Village 1';
    }

    const randomIndex = Math.floor(Math.random() * names.length);
    return names[randomIndex];
  }
}
