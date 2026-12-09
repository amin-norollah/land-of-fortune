import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ApiProperty } from '@nestjs/swagger';
import { User } from '@prisma/client';
import { IsNotEmpty, IsString } from 'class-validator';
import { ConfigService } from '@nestjs/config';
import { UserWithAuthToken } from '../users/dtos/user.dto';
import { IGoogleToken } from '../users/dtos/googleToken.model';
import axios from 'axios';

export class RefreshTokenDto {
  @ApiProperty()
  @IsNotEmpty()
  refreshToken: string;
}

export class GoogleTokenDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  token: string;
}

@Injectable()
export class AuthService {
  public readonly RefreshTokenExpiration: number;
  private readonly googleClientId: string;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService
  ) {
    this.RefreshTokenExpiration = +(configService.get<string>('REFRESH_TOKEN_EXPIRATION_SPAN') ?? 30000);
    this.googleClientId = configService.get<string>('GOOGLE_CLIENT_ID') || '';
  }

  async generateJwtToken(user: UserWithAuthToken) {
    const payload = {
      sub: user.id,
      type: user.type,
      name: user.userConfig?.name,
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

  /**
   *
   */
  async verifyAndDecodeGoogleToken(token: string): Promise<{ valid: boolean; decoded: IGoogleToken | null }> {
    try {
      const response = await axios.get(`https://oauth2.googleapis.com/tokeninfo?id_token=${token}`);
      const decoded = response.data;

      //check if the token is for your specific client ID
      if (decoded.aud === this.googleClientId) {
        return { valid: true, decoded };
      } else {
        console.error('Token audience mismatch');
        return { valid: false, decoded: null };
      }
    } catch (error) {
      console.error('Token verification failed:', error);
      return { valid: false, decoded: null };
    }
  }
}
