import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiProperty } from '@nestjs/swagger';
import { Users, UsersConfig } from '@prisma/client';
import { IsNotEmpty } from 'class-validator';
import { ConfigService } from 'src/shared/services/config.service';
import { CACHE_MANAGER, Cache } from '@nestjs/cache-manager';

export class RefreshTokenDto {
  @ApiProperty()
  @IsNotEmpty()
  refreshToken: string;
}

@Injectable()
export class AuthService {
  cacheTTL: number = 30000;
  env: 'development' | 'production';

  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService
  ) {
    this.cacheTTL = +configService.get<string>('REFRESH_TOKEN_CACHE_TTL');
    this.env = (this.configService.get<string>('NODE_ENV') as 'development' | 'production') || 'production';
  }

  async generateJwtToken(user: Users, userConfig?: UsersConfig) {
    const payload = { sub: user.id, username: user.username, configId: userConfig?.id, lang: userConfig?.lang };

    return await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('JWT_SECRET'),
      expiresIn: this.configService.get<string>('JWT_EXPIRATION_TIME'),
    });
  }

  async generateRefreshTokens(user: Users) {
    const token = await this.jwtService.signAsync(
      { sub: user.id },
      {
        secret: this.configService.get<string>('REFRESH_TOKEN_SECRET'),
        expiresIn: this.configService.get<string>('REFRESH_TOKEN_EXPIRATION_TIME'),
      }
    );

    await this.cacheManager.set(`refresh-${user.id}`, token, this.cacheTTL);

    return token;
  }

  async verifyRefreshToken(refreshToken: string) {
    //validate token
    const { sub } = await this.jwtService.verifyAsync(refreshToken, {
      secret: this.configService.get<string>('REFRESH_TOKEN_SECRET'),
    });

    //check refresh token
    if (this.env !== 'development') {
      const cachedToken = await this.cacheManager.get<string>(`refresh-${sub}`);
      if (cachedToken !== refreshToken) return '';
    }

    return sub;
  }
}
