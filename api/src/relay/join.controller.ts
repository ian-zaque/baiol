import { Controller, Get, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { joinPageHtml } from './join-page';

@Controller('join')
export class JoinController {
  @Get(':token')
  join(@Param('token') token: string, @Res() res: Response) {
    res.setHeader('Cache-Control', 'no-store');
    res.type('html').send(joinPageHtml(token));
  }
}
