import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { JwtGuard } from './modules/auth/jwt.guard';

@ApiTags('systems')
@Controller()
@UseGuards(ThrottlerGuard)
@UseGuards(JwtGuard)
export class AppController {
  @ApiOperation({ summary: 'Get a health message' })
  @Get('health')
  async getHealth(): Promise<string> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve('works');
      }, 1000);
    });
  }
}
