import { createServer as createHttpServer } from 'node:http';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile, readdir, unlink } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { createServer as createViteServer } from 'vite';

const root = process.cwd();
const snippetsDir = path.join(root, 'snippets');

// اطمینان از وجود فولدر snippets
await mkdir(snippetsDir, { recursive: true });

const portArgIndex = process.argv.findIndex((arg) => arg === '--port');
const port = portArgIndex >= 0 ? Number(process.argv[portArgIndex + 1]) : 5173;
const host = '127.0.0.1';
const execFileAsync = promisify(execFile);

const packageNamePattern = /^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i;

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  });
  response.end(JSON.stringify(payload));
}

async function readJsonBody(request) {
  const chunks = [];
  for await (const chunk of request) {
    chunks.push(chunk);
  }

  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

async function getPackageJson() {
  const content = await readFile(path.join(root, 'package.json'), 'utf8');
  return JSON.parse(content);
}

function getPackagePath(packageName) {
  return path.join(root, 'node_modules', ...packageName.split('/'));
}

async function getPackageStatus(packageNames) {
  const packageJson = await getPackageJson();
  const dependencies = {
    ...(packageJson.dependencies || {}),
    ...(packageJson.devDependencies || {}),
  };

  return packageNames.map((name) => ({
    name,
    declared: Boolean(dependencies[name]),
    installed: existsSync(getPackagePath(name)),
    version: dependencies[name] || null,
  }));
}

async function npmInstall(packageNames) {
  const command = process.platform === 'win32' ? 'powershell.exe' : 'npm';
  const args =
    process.platform === 'win32'
      ? ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', `npm install -- ${packageNames.join(' ')}`]
      : ['install', ...packageNames];

  try {
    const { stdout, stderr } = await execFileAsync(command, args, {
      cwd: root,
      windowsHide: true,
      maxBuffer: 1024 * 1024 * 10,
      env: {
        ...process.env,
        npm_config_audit: 'false',
        npm_config_fund: 'false',
      },
    });

    return `${stdout || ''}${stderr || ''}`;
  } catch (error) {
    throw new Error(`${error.stdout || ''}${error.stderr || ''}${error.message || String(error)}`.trim());
  }
}

// نگهداری موقت فایل‌های دانلود در حافظه (TTL: 60 ثانیه)
const downloadStore = new Map();
function scheduleCleanup(id) {
  setTimeout(() => downloadStore.delete(id), 60_000);
}

async function handleApi(request, response) {
  const url = new URL(request.url, `http://${host}:${port}`);

  if (url.pathname.startsWith('/api/esm/') && request.method === 'GET') {
    const specifier = url.pathname.slice('/api/esm/'.length);
    if (!specifier) return sendJson(response, 400, { error: 'No package specifier provided.' });

    const esmUrl = new URL(`https://esm.sh/${specifier}`);
    for (const [key, value] of url.searchParams) {
      esmUrl.searchParams.set(key, value);
    }

    try {
      const { get } = await import('node:https');
      const proxyResponse = await new Promise((resolve, reject) => {
        get(esmUrl.toString(), resolve).on('error', reject);
      });

      // Follow redirects (esm.sh often redirects)
      if (proxyResponse.statusCode >= 300 && proxyResponse.statusCode < 400 && proxyResponse.headers.location) {
        const redirectUrl = proxyResponse.headers.location;
        const redirectResponse = await new Promise((resolve, reject) => {
          get(redirectUrl, resolve).on('error', reject);
        });
        const chunks = [];
        for await (const chunk of redirectResponse) chunks.push(chunk);
        const body = Buffer.concat(chunks).toString('utf8');
        response.writeHead(200, { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'public, max-age=86400' });
        response.end(body);
        return;
      }

      const chunks = [];
      for await (const chunk of proxyResponse) chunks.push(chunk);
      const body = Buffer.concat(chunks).toString('utf8');
      response.writeHead(proxyResponse.statusCode, { 'content-type': 'application/javascript; charset=utf-8', 'cache-control': 'public, max-age=86400' });
      response.end(body);
    } catch (proxyError) {
      return sendJson(response, 502, { error: `Failed to fetch from esm.sh: ${proxyError.message}` });
    }
    return;
  }

  // --- Download API ---
  // ایجاد یک فایل موقت برای دانلود (از داخل iframe قابل استفاده‌ست)
  if (url.pathname === '/api/download' && request.method === 'POST') {
    try {
      const body = await readJsonBody(request);
      const filename = String(body.filename || 'download.json').replace(/[/\\<>:"|?*\x00-\x1f]/g, '_');
      const content = String(body.content || '');
      const mimeType = String(body.mimeType || 'application/octet-stream');
      const id = randomUUID();
      downloadStore.set(id, { filename, content, mimeType });
      scheduleCleanup(id);
      return sendJson(response, 200, { id, url: `/api/download/${id}` });
    } catch (err) {
      return sendJson(response, 500, { error: err.message });
    }
  }

  // سرو کردن فایل دانلود با هدر مناسب
  if (url.pathname.startsWith('/api/download/') && request.method === 'GET') {
    const id = url.pathname.slice('/api/download/'.length);
    const entry = downloadStore.get(id);
    if (!entry) {
      response.writeHead(404, { 'content-type': 'text/plain' });
      response.end('Not found or expired');
      return;
    }
    downloadStore.delete(id);
    const encoded = encodeURIComponent(entry.filename);
    response.writeHead(200, {
      'content-type': entry.mimeType,
      'content-disposition': `attachment; filename="${entry.filename}"; filename*=UTF-8''${encoded}`,
      'cache-control': 'no-store',
    });
    response.end(entry.content, 'utf8');
    return;
  }

  // --- Snippets API ---

  // لیست همه snippet ها
  if (url.pathname === '/api/snippets' && request.method === 'GET') {
    try {
      const files = await readdir(snippetsDir);
      const snippets = files
        .filter((f) => f.endsWith('.jsx') || f.endsWith('.tsx') || f.endsWith('.js'))
        .map((f) => ({
          name: f.replace(/\.(jsx|tsx|js)$/, ''),
          filename: f,
          updatedAt: null,
        }));

      // اضافه کردن تاریخ آخرین ویرایش
      const { stat } = await import('node:fs/promises');
      for (const snippet of snippets) {
        try {
          const s = await stat(path.join(snippetsDir, snippet.filename));
          snippet.updatedAt = s.mtimeMs;
        } catch {}
      }

      snippets.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      return sendJson(response, 200, { snippets });
    } catch (err) {
      return sendJson(response, 500, { error: err.message });
    }
  }

  // ذخیره snippet
  if (url.pathname === '/api/snippets' && request.method === 'POST') {
    try {
      const body = await readJsonBody(request);
      const name = String(body.name || '').trim();
      const code = String(body.code || '');

      if (!name) return sendJson(response, 400, { error: 'نام snippet الزامی است.' });
      // جلوگیری از path traversal
      if (/[/\\<>:"|?*\x00-\x1f]/.test(name)) {
        return sendJson(response, 400, { error: 'نام snippet شامل کاراکترهای غیرمجاز است.' });
      }

      const filename = `${name}.jsx`;
      await writeFile(path.join(snippetsDir, filename), code, 'utf8');
      return sendJson(response, 200, { ok: true, name, filename });
    } catch (err) {
      return sendJson(response, 500, { error: err.message });
    }
  }

  // لود یک snippet
  if (url.pathname.startsWith('/api/snippets/') && request.method === 'GET') {
    try {
      const name = decodeURIComponent(url.pathname.slice('/api/snippets/'.length));
      if (!name || /[/\\<>:"|?*\x00-\x1f]/.test(name)) {
        return sendJson(response, 400, { error: 'نام نامعتبر.' });
      }
      const filename = name.endsWith('.jsx') ? name : `${name}.jsx`;
      const filePath = path.join(snippetsDir, filename);
      if (!existsSync(filePath)) return sendJson(response, 404, { error: 'snippet پیدا نشد.' });
      const code = await readFile(filePath, 'utf8');
      return sendJson(response, 200, { name: name.replace(/\.jsx$/, ''), code });
    } catch (err) {
      return sendJson(response, 500, { error: err.message });
    }
  }

  // حذف یک snippet
  if (url.pathname.startsWith('/api/snippets/') && request.method === 'DELETE') {
    try {
      const name = decodeURIComponent(url.pathname.slice('/api/snippets/'.length));
      if (!name || /[/\\<>:"|?*\x00-\x1f]/.test(name)) {
        return sendJson(response, 400, { error: 'نام نامعتبر.' });
      }
      const filename = name.endsWith('.jsx') ? name : `${name}.jsx`;
      const filePath = path.join(snippetsDir, filename);
      if (!existsSync(filePath)) return sendJson(response, 404, { error: 'snippet پیدا نشد.' });
      await unlink(filePath);
      return sendJson(response, 200, { ok: true });
    } catch (err) {
      return sendJson(response, 500, { error: err.message });
    }
  }

  if (url.pathname === '/api/package-status' && request.method === 'POST') {
    const body = await readJsonBody(request);
    const packages = Array.isArray(body.packages) ? body.packages : [];
    const safePackages = packages.filter((name) => packageNamePattern.test(name));
    return sendJson(response, 200, { packages: await getPackageStatus(safePackages) });
  }

  if (url.pathname === '/api/install-packages' && request.method === 'POST') {
    const body = await readJsonBody(request);
    const packages = Array.isArray(body.packages) ? body.packages : [];
    const safePackages = [...new Set(packages.map(String).filter((name) => packageNamePattern.test(name)))];

    if (safePackages.length === 0) {
      return sendJson(response, 400, { error: 'No valid package names were provided.' });
    }

    try {
      const output = await npmInstall(safePackages);
      return sendJson(response, 200, {
        packages: await getPackageStatus(safePackages),
        output,
      });
    } catch (error) {
      return sendJson(response, 500, { error: error.message || String(error) });
    }
  }

  return false;
}

const vite = await createViteServer({
  root,
  appType: 'spa',
  server: {
    middlewareMode: true,
    host,
  },
});

const server = createHttpServer(async (request, response) => {
  try {
    if (request.url?.startsWith('/api/')) {
      const handled = await handleApi(request, response);
      if (handled !== false) return;
    }

    vite.middlewares(request, response);
  } catch (error) {
    vite.ssrFixStacktrace(error);
    sendJson(response, 500, { error: error.message || String(error) });
  }
});

server.listen(port, host, () => {
  console.log(`Local React runner is available at http://${host}:${port}`);
});
