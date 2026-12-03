import { join } from 'path';

export const createDatabasePath = (directory: string) => join(directory, 'db.sqlite');

const createDatabaseUrl = (directory: string) => {
  const url = `file:${createDatabasePath(directory)}?socket_timeout=10&connection_limit=1`;

  if (process.platform === 'win32') {
    return url.replaceAll(/\\/g, '\\\\');
  }

  return url;
};

// `file:/data/db.sqlite?socket_timeout=10` -> `/data/db.sqlite`: the
// better-sqlite3 driver adapter takes a plain file path, no URL parameters.
export const databaseFileFromUrl = (url: string) =>
  url.replace(/^file:/, '').replace(/\?.*$/, '');

export default createDatabaseUrl;
