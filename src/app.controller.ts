import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import { JwtGuard } from './modules/auth/jwt.guard';

@ApiTags('systems')
@Controller()
@UseGuards(ThrottlerGuard)
@UseGuards(JwtGuard)
export class AppController {
  @ApiOperation({ summary: 'Get a hello message' })
  @ApiResponse({ status: 200, description: 'Return a hello message' })
  @Get('health')
  async getHealth(): Promise<string> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve('works');
      }, 1000);
    });
  }
}
