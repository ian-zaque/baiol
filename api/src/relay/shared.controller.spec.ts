import { HttpException } from '@nestjs/common';
import { SharedController } from './shared.controller';

describe('SharedController', () => {
  it('rejects a guest attempt to delete the list', () => {
    const controller = new SharedController(
      {} as never,
      {} as never,
      { get: () => undefined } as never,
    );
    try {
      controller.removeList();
      throw new Error('expected forbidden');
    } catch (error) {
      expect(error).toBeInstanceOf(HttpException);
      expect((error as HttpException).getStatus()).toBe(403);
    }
  });
});
