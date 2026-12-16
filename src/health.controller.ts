import { Controller, Get } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service.js';

@Controller()
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('healthz')
  async health(): Promise<{ status: string }> {
    await this.prisma.$queryRawUnsafe('SELECT 1');
    return { status: 'ok' };
  }
}
