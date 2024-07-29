import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiProperty } from '@nestjs/swagger';
import { Users } from '@prisma/client';
import { ConfigService } from 'src/shared/services/config.service';

export class RefreshTokenDto {
  @ApiProperty()
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService
  ) {}

  async generateJwtToken(user: Users) {
    return await this.jwtService.signAsync(
      { sub: user.id, username: user.username },
      {
        secret: this.configService.get<string>('JWT_SECRET'),
        expiresIn: this.configService.get<string>('JWT_EXPIRATION_TIME'),
      }
    );
  }

  async generateRefreshTokens(user: Users) {
    return await this.jwtService.signAsync(
      { sub: user.id },
      {
        secret: this.configService.get<string>('REFRESH_TOKEN_SECRET'),
        expiresIn: this.configService.get<string>('REFRESH_TOKEN_EXPIRATION_TIME'),
      }
    );
  }

  async verifyRefreshToken(refreshToken: string) {
    const { userId } = await this.jwtService.verifyAsync(refreshToken, {
      secret: this.configService.get<string>('REFRESH_TOKEN_SECRET'),
    });

    return userId;
  }
}
