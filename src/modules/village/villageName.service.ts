import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { ConfigService } from '@nestjs/config';
import { CustomCacheManagerService } from '../cache/cachManager.service';

@Injectable()
export class VillageNameService {
  private readonly cacheTTL: number;

  constructor(
    private readonly cacheManager: CustomCacheManagerService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +(configService.get<string>('STATIC_CACHE_TTL') ?? 30000);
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
