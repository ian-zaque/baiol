import { HttpException } from '@nestjs/common';
import { SharedController } from './shared.controller';

describe('SharedController', () => {
  it('rejects a guest attempt to delete the list', () => {
    const controller = new SharedController(
      {} as never,
      {} as never,
      { hit: () => undefined } as never,
    );
    try {
      controller.removeList(
        { ip: '127.0.0.1', socket: { remoteAddress: '127.0.0.1' } } as never,
        'tok-1',
      );
      throw new Error('expected forbidden');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(403);
    }
  });
});
