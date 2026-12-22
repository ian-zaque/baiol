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
