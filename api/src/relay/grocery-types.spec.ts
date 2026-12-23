import { readFileSync } from 'fs';
import { join } from 'path';
import { GROCERY_TYPE_CODES } from './grocery-types';

describe('grocery types', () => {
  it('matches the mobile catalog codes', () => {
    const mobileCatalog = JSON.parse(
      readFileSync(
        join(process.cwd(), '..', 'mobile', 'data', 'catalog.json'),
        'utf8',
      ),
    ) as { groceryTypes: { code: string }[] };
    expect(GROCERY_TYPE_CODES).toEqual(
      mobileCatalog.groceryTypes.map((type) => type.code),
    );
  });
});
