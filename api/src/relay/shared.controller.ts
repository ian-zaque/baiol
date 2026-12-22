import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Param,
  Patch,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import {
  CreateSharedItemDto,
  UpdateSharedItemDto,
  UpdateSharedListDto,
} from './dto';
import { RelayGateway } from './relay.gateway';
import { RelayError, RelayService } from './relay.service';

@Controller('shared')
export class SharedController {
  constructor(
    private readonly relay: RelayService,
    private readonly gateway: RelayGateway,
    private readonly config: ConfigService,
  ) {}

  @Get(':token/status')
  status(@Param('token') token: string) {
    return { status: this.relay.statusOf(token) };
  }

  @Get(':token')
  async get(
    @Param('token') token: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const accept = req.headers.accept ?? '';
    if (accept.includes('text/html')) {
      const status = this.relay.statusOf(token);
      const scheme = this.config.get<string>('APP_SCHEME') || 'baiol';
      const webAppUrl = (
        this.config.get<string>('WEB_APP_URL') || 'http://localhost:8081'
      ).replace(/\/$/, '');
      const webJoin = `${webAppUrl}/join/${encodeURIComponent(token)}`;
      const appLink = `${scheme}://join/${encodeURIComponent(token)}`;
      res.type('html').send(landingHtml(status, webJoin, appLink));
      return;
    }

    try {
      const list = await this.gateway.callHost(token, 'getList');
      res.json({ ...(list as object), status: 'online' });
    } catch (error) {
      this.sendRelayError(res, error);
    }
  }

  @Patch(':token')
  async update(
    @Param('token') token: string,
    @Body() dto: UpdateSharedListDto,
  ) {
    return this.proxy(token, 'updateList', dto);
  }

  @Post(':token/items')
  async createItem(
    @Param('token') token: string,
    @Body() dto: CreateSharedItemDto,
  ) {
    return this.proxy(token, 'createItem', dto);
  }

  @Patch(':token/items/:itemId')
  async updateItem(
    @Param('token') token: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateSharedItemDto,
  ) {
    return this.proxy(token, 'updateItem', { itemId, ...dto });
  }

  @Delete(':token/items/:itemId')
  async removeItem(
    @Param('token') token: string,
    @Param('itemId') itemId: string,
  ) {
    await this.proxy(token, 'deleteItem', { itemId });
    return { ok: true };
  }

  @Delete(':token')
  removeList() {
    throw new HttpException(
      { status: 'forbidden', message: 'Only the host can delete this list.' },
      403,
    );
  }

  private async proxy(
    token: string,
    method: 'updateList' | 'createItem' | 'updateItem' | 'deleteItem',
    payload: unknown,
  ) {
    try {
      return await this.gateway.callHost(token, method, payload);
    } catch (error) {
      throw this.toHttp(error);
    }
  }

  private sendRelayError(res: Response, error: unknown) {
    const http = this.toHttp(error);
    res.status(http.getStatus()).json(http.getResponse());
  }

  private toHttp(error: unknown) {
    if (error instanceof RelayError) {
      return new HttpException(
        { status: error.status, message: error.message },
        error.httpStatus,
      );
    }
    if (error instanceof HttpException) return error;
    return new HttpException(
      {
        status: 'offline',
        message: 'The host is offline. Open Baiol on the host device.',
      },
      503,
    );
  }
}

function landingHtml(status: string, webJoin: string, appLink: string) {
  const message =
    status === 'deleted'
      ? 'The host deleted this list.'
      : status === 'offline'
        ? 'The host is offline. Open this link again when the host has Baiol open.'
        : 'Open this grocery list in Baiol. You do not need an account.';
  return `<!doctype html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Baiol list</title>
    <style>
      body { font-family: sans-serif; background: #121212; color: #fff; padding: 32px; }
      .card { max-width: 420px; margin: 0 auto; background: #1e1e1e; padding: 24px; border-radius: 16px; }
      a.button { display: inline-block; margin-top: 16px; background: #3EC6F5; color: #121212; text-decoration: none; padding: 12px 18px; border-radius: 10px; font-weight: 700; }
      p.alt { margin-top: 16px; }
      a.alt { color: #3EC6F5; }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>Shared list</h1>
      <p>${escapeHtml(message)}</p>
      <a class="button" href="${escapeHtml(webJoin)}">Open list</a>
      <p class="alt" id="app-link"><a class="alt" href="${escapeHtml(appLink)}">Open in the Baiol app</a></p>
    </div>
    <script>
      if (!/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) {
        var node = document.getElementById('app-link');
        if (node) node.remove();
      }
    </script>
  </body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}
