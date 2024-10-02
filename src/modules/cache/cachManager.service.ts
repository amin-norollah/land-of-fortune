import { Inject, Injectable } from '@nestjs/common';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';

@Injectable()
export class CustomCacheManagerService {
  constructor(@Inject(CACHE_MANAGER) private cacheManager: Cache) {}

  /**
   * Get the cached data by key. If data is "__NULL__", return null.
   * If data contains 'Buffer' objects in { type: 'Buffer', data: [] } format, convert them back to Buffer.
   * @param key Cache key
   * @returns Cached value or null
   */
  async get<T>(key: string, hasBufferData: boolean = false): Promise<T | null> {
    const cache = await this.cacheManager.get<string | T>(key);
    if (cache === '__NULL__') {
      return null;
    }
    if (hasBufferData) {
      return this.convertBuffers(cache) as T;
    } else {
      return cache as T;
    }
  }

  /**
   * Set the data in the cache. If data is null or undefined, set "__NULL__".
   * @param key Cache key
   * @param value Value to cache
   */
  async set<T>(key: string, value: T | null | undefined, cacheTTLInput: number): Promise<void> {
    if (value === null || value === undefined) {
      await this.cacheManager.set(key, '__NULL__', cacheTTLInput);
    } else {
      await this.cacheManager.set(key, value, cacheTTLInput);
    }
  }

  /**
   * Delete the cached data by key.
   * @param key Cache key
   */
  async del(key: string): Promise<void> {
    await this.cacheManager.del(key);
  }

  /**
   * Reset the cache, removing all entries.
   */
  async reset(): Promise<void> {
    await this.cacheManager.reset();
  }

  /**
   * Delete all cache keys that match a specific pattern or phrase.
   * This uses Redis commands if you're using Redis as your cache store.
   * @param phrase The phrase or pattern to match against cache keys.
   */
  async delByPattern(phrase: string): Promise<void> {
    const cacheStore = (this.cacheManager as any).store;

    if (cacheStore?.getClient) {
      const redisClient = cacheStore.getClient(); // Get the Redis client from cache manager

      const keys = await redisClient.keys(`*${phrase}*`); // Find keys matching the pattern

      if (keys.length > 0) {
        await redisClient.del(keys); // Delete matching keys
      }
    } else {
      throw new Error('Cache store does not support pattern-based key deletion');
    }
  }

  /**
   * Recursively converts objects containing { type: 'Buffer', data: [] } back to Buffer.
   * @param obj The object to convert
   * @returns The object with Buffers restored
   */
  private convertBuffers(obj: any): any {
    if (obj && typeof obj === 'object') {
      if (obj.type === 'Buffer' && Array.isArray(obj.data)) {
        return Buffer.from(obj.data);
      }
      for (const key in obj) {
        if (Object.prototype.hasOwnProperty.call(obj, key)) {
          obj[key] = this.convertBuffers(obj[key]);
        }
      }
    }
    return obj;
  }
}
