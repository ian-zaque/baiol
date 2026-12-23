import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Join links (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('GET /join/:token returns the guest page', async () => {
    const response = await request(app.getHttpServer())
      .get('/join/idmxz1zl5gwziqrb3midmxz1zl5goqclmlg3')
      .set('Accept', 'text/html')
      .expect(200)
      .expect('Content-Type', /html/);

    expect(response.text).toContain('Shared list');
    expect(response.text).toContain(
      'idmxz1zl5gwziqrb3midmxz1zl5goqclmlg3',
    );
  });

  it('GET /shared/:token redirects browsers to the join page', () => {
    return request(app.getHttpServer())
      .get('/shared/tok-1')
      .set('Accept', 'text/html')
      .expect(302)
      .expect('Location', '/join/tok-1');
  });

  it('DELETE /shared/:token is forbidden for guests', () => {
    return request(app.getHttpServer())
      .delete('/shared/tok-1')
      .expect(403)
      .expect({
        status: 'forbidden',
        message: 'Only the host can delete this list.',
      });
  });
});
