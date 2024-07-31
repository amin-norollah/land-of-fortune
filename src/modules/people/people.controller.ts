import { Controller, UseGuards } from '@nestjs/common';
import { PeopleService } from './people.service';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { JwtGuard } from '../auth/jwt.guard';

@ApiTags('People')
@Controller('People')
@UseGuards(JwtGuard)
@ApiBearerAuth()
export class PeopleController {
  constructor(private readonly peopleService: PeopleService) {}
}
