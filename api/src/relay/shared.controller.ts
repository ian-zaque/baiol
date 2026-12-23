import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpException,
  Param,
  Patch,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  CreateSharedItemDto,
  UpdateSharedItemDto,
  UpdateSharedListDto,
} from './dto';
import { RateLimitService } from './rate-limit';
import { RelayGateway } from './relay.gateway';
import { RelayError, RelayService } from './relay.service';

@Controller('shared')
export class SharedController {
  constructor(
    private readonly relay: RelayService,
    private readonly gateway: RelayGateway,
    private readonly rateLimit: RateLimitService,
  ) {}

  @Get(':token/status')
  status(@Param('token') token: string, @Req() req: Request) {
    this.limit(req, token);
    return { status: this.relay.statusOf(token) };
  }

  @Get(':token')
  async get(
    @Param('token') token: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    this.limit(req, token);
    const accept = req.headers.accept ?? '';
    if (accept.includes('text/html')) {
      res.redirect(`/join/${encodeURIComponent(token)}`);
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
    @Req() req: Request,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    this.limit(req, token);
    return this.proxy(token, 'updateList', withIdempotency(dto, idempotencyKey));
  }

  @Post(':token/items')
  async createItem(
    @Param('token') token: string,
    @Body() dto: CreateSharedItemDto,
    @Req() req: Request,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    this.limit(req, token);
    return this.proxy(token, 'createItem', withIdempotency(dto, idempotencyKey));
  }

  @Patch(':token/items/:itemId')
  async updateItem(
    @Param('token') token: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateSharedItemDto,
    @Req() req: Request,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    this.limit(req, token);
    return this.proxy(
      token,
      'updateItem',
      withIdempotency({ itemId, ...dto }, idempotencyKey),
    );
  }

  @Delete(':token/items/:itemId')
  async removeItem(
    @Param('token') token: string,
    @Param('itemId') itemId: string,
    @Req() req: Request,
    @Headers('idempotency-key') idempotencyKey?: string,
  ) {
    this.limit(req, token);
    await this.proxy(
      token,
      'deleteItem',
      withIdempotency({ itemId }, idempotencyKey),
    );
    return { ok: true };
  }

  @Delete(':token')
  removeList(@Req() req: Request, @Param('token') token: string) {
    this.limit(req, token);
    throw new HttpException(
      { status: 'forbidden', message: 'Only the host can delete this list.' },
      403,
    );
  }

  private limit(req: Request, token: string) {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    this.rateLimit.hit(`ip:${ip}`);
    this.rateLimit.hit(`token:${token}`);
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

function withIdempotency<T extends object>(
  payload: T,
  idempotencyKey?: string,
) {
  const key = idempotencyKey?.trim();
  if (!key) return payload;
  return { ...payload, idempotencyKey: key.slice(0, 80) };
}
