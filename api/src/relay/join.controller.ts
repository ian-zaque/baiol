import { Controller, Get, Param, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { joinPageHtml } from './join-page';
import { RateLimitService } from './rate-limit';

@Controller('join')
export class JoinController {
  constructor(private readonly rateLimit: RateLimitService) {}

  @Get(':token')
  join(
    @Param('token') token: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    this.rateLimit.hit(`ip:${ip}`);
    this.rateLimit.hit(`join:${token}`);
    res.setHeader('Cache-Control', 'no-store');
    res.type('html').send(joinPageHtml(token));
  }
}
