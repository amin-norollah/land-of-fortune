import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';

@Injectable()
export class IsIntPipe implements PipeTransform<string, number> {
  transform(value: string): number {
    const val = parseInt(value, 10);
    if (isNaN(val)) {
      throw new BadRequestException('Invalid param');
    }
    return val;
  }
}
