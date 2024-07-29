import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('systems')
@Controller()
export class AppController {
  @ApiOperation({ summary: 'Get a hello message' })
  @ApiResponse({ status: 200, description: 'Return a hello message' })
  @Get('health')
  getHealth(): string {
    return 'Works';
  }
}
