import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import createDatabaseUrl, { databaseFileFromUrl } from './create-database-url.js';

describe('databaseFileFromUrl', () => {
  it('strips the scheme and the connection parameters', () => {
    if (process.platform === 'win32') {
      return;
    }

    assert.equal(databaseFileFromUrl(createDatabaseUrl('/data')), '/data/db.sqlite');
  });

  it('keeps a plain file URL as a path', () => {
    assert.equal(databaseFileFromUrl('file:/tmp/x/db.sqlite'), '/tmp/x/db.sqlite');
    assert.equal(databaseFileFromUrl('file:./data/db.sqlite'), './data/db.sqlite');
  });
});
