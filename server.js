const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();

const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const ROMS_BASE_DIR = path.resolve(process.env.ROMS_BASE_DIR || '/mnt/dds-backup/roms_deepmule');
const MAX_LIMIT = 500;

function decodeSafely(value) {
  if (typeof value !== 'string') return '';
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function normalizeRelativePath(input) {
  const raw = decodeSafely(input).trim();
  if (!raw) return '';

  if (raw.includes('\0')) {
    throw new Error('Invalid path.');
  }

  const asPosix = raw.replace(/\\/g, '/');

  if (asPosix.includes('..')) {
    const parts = asPosix.split('/').filter(Boolean);
    if (parts.includes('..')) {
      throw new Error('Path traversal blocked.');
    }
  }

  if (asPosix.startsWith('/')) {
    throw new Error('Absolute paths are not allowed.');
  }

  const normalized = path.posix.normalize(asPosix).replace(/^\/+/, '');
  if (!normalized || normalized === '.') return '';

  const normalizedParts = normalized.split('/').filter(Boolean);
  if (normalizedParts.includes('..')) {
    throw new Error('Path traversal blocked.');
  }

  return normalized;
}

function resolveSafeAbsolutePath(relativePath) {
  const base = path.resolve(ROMS_BASE_DIR);
  const target = path.resolve(base, relativePath);

  if (target !== base && !target.startsWith(base + path.sep)) {
    throw new Error('Path traversal blocked.');
  }

  return target;
}

function toPositiveInt(value, fallback) {
  const parsed = Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback;
  }
  return parsed;
}

function parsePagination(query) {
  const page = toPositiveInt(query.page, 1);
  const limit = Math.min(toPositiveInt(query.limit, 20), MAX_LIMIT);
  return { page, limit };
}

function parseSearch(searchInput) {
  const search = decodeSafely(searchInput).trim();
  if (!search) return '';
  return search.toLocaleLowerCase();
}

function matchesSearch(name, search) {
  if (!search) return true;
  return name.toLocaleLowerCase().includes(search);
}

function compareByName(a, b) {
  return a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
}

async function listDirectoryWithPagination(absDirPath, relDirPath, page, limit, search) {
  const folders = [];
  const files = [];

  const dir = await fs.promises.opendir(absDirPath);

  for await (const entry of dir) {
    if (entry.name === '.' || entry.name === '..') {
      continue;
    }

    if (!matchesSearch(entry.name, search)) {
      continue;
    }

    if (entry.isDirectory()) {
      folders.push(entry.name);
    } else {
      files.push(entry.name);
    }
  }

  folders.sort(compareByName);
  files.sort(compareByName);

  const totalItems = folders.length + files.length;
  const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);
  const start = (page - 1) * limit;
  const end = start + limit;

  const data = [];
  let idx = 0;

  const pushPageItem = (name, type) => {
    if (idx >= start && idx < end) {
      const itemPath = relDirPath ? `${relDirPath}/${name}` : name;
      data.push({
        name,
        type,
        path: itemPath,
      });
    }
    idx += 1;
  };

  for (const folderName of folders) {
    if (idx >= end) break;
    pushPageItem(folderName, 'folder');
  }

  for (const fileName of files) {
    if (idx >= end) break;
    pushPageItem(fileName, 'file');
  }

  return {
    data,
    page,
    totalPages,
    totalItems,
  };
}

app.get('/roms', async (req, res) => {
  try {
    const relativePath = normalizeRelativePath(req.query.path || '');
    const { page, limit } = parsePagination(req.query);
    const search = parseSearch(req.query.search || '');

    const absPath = resolveSafeAbsolutePath(relativePath);

    let stat;
    try {
      stat = await fs.promises.stat(absPath);
    } catch {
      return res.status(404).json({ error: 'Path not found.' });
    }

    if (!stat.isDirectory()) {
      return res.status(400).json({ error: 'Path is not a directory.' });
    }

    const payload = await listDirectoryWithPagination(absPath, relativePath, page, limit, search);
    return res.json(payload);
  } catch (error) {
    return res.status(400).json({
      error: error instanceof Error ? error.message : 'Invalid request.',
    });
  }
});

app.listen(PORT, () => {
  console.log(`ROM server running on port ${PORT}`);
  console.log(`Base dir: ${ROMS_BASE_DIR}`);
});

