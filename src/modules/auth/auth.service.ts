import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiProperty } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { IsNotEmpty } from 'class-validator';
import { ConfigService } from '@nestjs/config';
import { UserWithAuthToken } from '../users/dtos/user.dto';

export class RefreshTokenDto {
  @ApiProperty()
  @IsNotEmpty()
  refreshToken: string;
}

@Injectable()
export class AuthService {
  public readonly RefreshTokenExpiration: number;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService
  ) {
    this.RefreshTokenExpiration = +(configService.get<string>('REFRESH_TOKEN_EXPIRATION_SPAN') ?? 30000);
  }

  async generateJwtToken(user: UserWithAuthToken) {
    const payload = {
      sub: user.id,
      username: user.username,
      configId: user.userConfig?.id,
      lang: user.userConfig?.lang,
    };

    return await this.jwtService.signAsync(payload, {
      secret: this.configService.get<string>('JWT_SECRET'),
      expiresIn: this.configService.get<string>('JWT_EXPIRATION_TIME'),
    });
  }

  async generateRefreshTokens(user: User) {
    const token = await this.jwtService.signAsync(
      { sub: user.id },
      {
        secret: this.configService.get<string>('REFRESH_TOKEN_SECRET'),
        expiresIn: this.configService.get<string>('REFRESH_TOKEN_EXPIRATION_TIME'),
        algorithm: 'HS512',
      }
    );

    return token;
  }

  async verifyRefreshToken(refreshToken: string) {
    //validate token
    const { sub } = await this.jwtService.verifyAsync(refreshToken, {
      secret: this.configService.get<string>('REFRESH_TOKEN_SECRET'),
    });

    return sub;
  }
}
