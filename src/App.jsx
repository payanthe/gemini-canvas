import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Babel from '@babel/standalone';

// Lazy load CodeEditor
const CodeEditor = React.lazy(() => import('./CodeEditor.jsx'));

const DEFAULT_CODE = `import React, { useState } from 'react';

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="min-h-screen bg-slate-50 p-8" dir="rtl">
      <div className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">سلام از Gemini Canvas</h1>
        <p className="mt-3 text-slate-600">
          کد React را اینجا paste کن و روی «اجرا» بزن.
        </p>
        <button
          onClick={() => setCount(count + 1)}
          className="mt-6 rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
        >
          تعداد کلیک: {count}
        </button>
      </div>
    </div>
  );
}`;

const STORAGE_KEY = 'gemini-react-runner-code';
const BUILT_IN_PACKAGES = new Set(['react', 'react-dom', 'lucide-react']);

function getPackageName(specifier) {
  if (specifier.startsWith('.') || specifier.startsWith('/') || specifier.startsWith('http')) return null;
  const parts = specifier.split('/');
  return specifier.startsWith('@') ? `${parts[0]}/${parts[1]}` : parts[0];
}

function getImportedPackages(source) {
  const packages = new Set();
  const importPattern = /^\s*import\s+(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"];\s*$/gm;
  let match;

  while ((match = importPattern.exec(source)) !== null) {
    const packageName = getPackageName(match[1]);
    if (packageName && !BUILT_IN_PACKAGES.has(packageName)) {
      packages.add(packageName);
    }
  }

  return [...packages].sort();
}

function parseImportBindings(imports) {
  const bindings = [];
  const trimmed = imports.trim();

  if (!trimmed) return bindings;

  if (trimmed.startsWith('{')) {
    const named = trimmed.slice(1, trimmed.lastIndexOf('}'));
    named
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => {
        const [imported, local = imported] = item.split(/\s+as\s+/).map((part) => part.trim());
        bindings.push(imported === local ? imported : `${imported}: ${local}`);
      });
    return bindings;
  }

  const namedStart = trimmed.indexOf('{');
  if (namedStart >= 0) {
    const defaultName = trimmed.slice(0, namedStart).replace(/,$/, '').trim();
    if (defaultName) bindings.push(`default: ${defaultName}`);
    return bindings.concat(parseImportBindings(trimmed.slice(namedStart)));
  }

  if (trimmed.startsWith('* as ')) {
    bindings.push(`__namespace:${trimmed.replace('* as ', '').trim()}`);
    return bindings;
  }

  bindings.push(`default: ${trimmed}`);
  return bindings;
}

function normalizeGeminiCode(source) {
  let code = source.trim();
  let componentName = 'App';
  const lucideBindings = [];
  const moduleImports = [];

  // حذف @import url(...) های CDN داخل JSX style tag ها
  code = code.replace(/@import\s+url\(['"]https?:\/\/[^'"]+['"]\)\s*;?/g, '');

  code = code.replace(/^\s*import\s+React\s*,?\s*(?:\{[^}]*\})?\s*from\s*['"]react['"];\s*$/gm, '');
  code = code.replace(/^\s*import\s+\{[^}]*\}\s*from\s*['"]react['"];\s*$/gm, '');
  code = code.replace(/^\s*import\s+React\s+from\s*['"]react['"];\s*$/gm, '');
  code = code.replace(/^\s*import\s+\{([\s\S]*?)\}\s*from\s*['"]lucide-react['"];\s*$/gm, (_, imports) => {
    imports
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .forEach((item) => {
        const [imported, local = imported] = item.split(/\s+as\s+/).map((part) => part.trim());
        lucideBindings.push(imported === local ? imported : `${imported}: ${local}`);
      });
    return '';
  });
  code = code.replace(/^\s*import\s+([\s\S]*?)\s+from\s*['"]([^'"]+)['"];\s*$/gm, (statement, imports, specifier) => {
    const packageName = getPackageName(specifier);
    if (!packageName) return statement;

    moduleImports.push({
      packageName,
      specifier,
      bindings: parseImportBindings(imports),
    });
    return '';
  });
  code = code.replace(/^\s*import\s+['"]([^'"]+)['"];\s*$/gm, (statement, specifier) => {
    const packageName = getPackageName(specifier);
    if (!packageName) return statement;

    moduleImports.push({
      packageName,
      specifier,
      bindings: [],
    });
    return '';
  });

  code = code.replace(/export\s+default\s+function\s+([A-Za-z_$][\w$]*)\s*\(/, (_, name) => {
    componentName = name;
    return `function ${name}(`;
  });

  code = code.replace(/export\s+default\s+function\s*\(/, () => {
    componentName = 'App';
    return 'function App(';
  });

  code = code.replace(/export\s+default\s+([A-Za-z_$][\w$]*)\s*;?/, (_, name) => {
    componentName = name;
    return '';
  });

  return { code, componentName, lucideBindings, moduleImports };
}

function compileReactCode(source) {
  const { code, componentName, lucideBindings, moduleImports } = normalizeGeminiCode(source);
  const unsupportedImport = code.match(/^\s*import\s+.+?\s+from\s+['"].+?['"];\s*$/m);

  if (unsupportedImport) {
    throw new Error(
      `این import هنوز در runner پشتیبانی نمی‌شود:\n${unsupportedImport[0]}\n\nفعلاً React، Tailwind و lucide-react پشتیبانی می‌شوند.`
    );
  }

  const compiled = Babel.transform(code, {
    presets: [['react', { runtime: 'classic' }]],
    filename: 'GeminiApp.jsx',
  }).code;
  const lucidePrelude = lucideBindings.length
    ? `const { ${lucideBindings.join(', ')} } = window.LucideReact || {};

    if (${lucideBindings.map((binding) => binding.split(':').pop().trim()).join(' === undefined || ')} === undefined) {
      throw new Error('آیکن‌های lucide-react لود نشدند. اتصال اینترنت یا نام آیکن‌ها را بررسی کن.');
    }`
    : '';
  const modulePrelude = moduleImports
    .map((moduleImport, index) => {
      const variableName = `__module_${index}`;
      const importUrl = `/api/esm/${moduleImport.specifier}?deps=react@18.2.0`;
      const assignments = moduleImport.bindings
        .map((binding) => {
          if (binding.startsWith('__namespace:')) {
            return `const ${binding.replace('__namespace:', '')} = ${variableName};`;
          }
          return `const { ${binding} } = ${variableName};`;
        })
        .join('\n');

      return `const ${variableName} = await import('${importUrl}');\n${assignments}`;
    })
    .join('\n\n');

  return `
    (async () => {
    const {
      useCallback,
      useContext,
      useEffect,
      useId,
      useMemo,
      useReducer,
      useRef,
      useState
    } = React;

    // تابع کمکی برای دانلود فایل از داخل iframe (بدون تداخل با sandbox)
    window.downloadFile = async function(content, filename, mimeType = 'application/octet-stream') {
      try {
        const res = await fetch('/api/download', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ content, filename, mimeType }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Download failed');
        // باز کردن URL دانلود در پنجره اصلی (نه iframe)
        window.top.location.href = data.url;
      } catch (err) {
        console.error('downloadFile error:', err);
        // fallback: کپی در clipboard
        try {
          await navigator.clipboard.writeText(content);
          alert('دانلود مستقیم ممکن نبود. محتوا در clipboard کپی شد.');
        } catch {
          alert('خطا در دانلود: ' + err.message);
        }
      }
    };

    ${lucidePrelude}
    ${modulePrelude}

    ${compiled}

    if (typeof ${componentName} !== 'function') {
      throw new Error('کامپوننت خروجی پیدا نشد. مطمئن شو کدت export default function App یا export default App دارد.');
    }

    ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(${componentName}));
    })().catch((error) => {
      const box = document.getElementById('runtime-error');
      box.style.display = 'block';
      box.textContent = error.stack || error.message || String(error);
    });
  `;
}

function createPreviewHtml(compiledCode) {
  return `<!doctype html>
<html lang="fa" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <script src="/vendor/tailwind.js" defer></script>
    <style>
      @font-face {
        font-family: Vazirmatn;
        src: url('/vendor/fonts/Vazirmatn-Thin.woff2') format('woff2');
        font-weight: 100; font-style: normal; font-display: swap;
      }
      @font-face {
        font-family: Vazirmatn;
        src: url('/vendor/fonts/Vazirmatn-ExtraLight.woff2') format('woff2');
        font-weight: 200; font-style: normal; font-display: swap;
      }
      @font-face {
        font-family: Vazirmatn;
        src: url('/vendor/fonts/Vazirmatn-Light.woff2') format('woff2');
        font-weight: 300; font-style: normal; font-display: swap;
      }
      @font-face {
        font-family: Vazirmatn;
        src: url('/vendor/fonts/Vazirmatn-Regular.woff2') format('woff2');
        font-weight: 400; font-style: normal; font-display: swap;
      }
      @font-face {
        font-family: Vazirmatn;
        src: url('/vendor/fonts/Vazirmatn-Medium.woff2') format('woff2');
        font-weight: 500; font-style: normal; font-display: swap;
      }
      @font-face {
        font-family: Vazirmatn;
        src: url('/vendor/fonts/Vazirmatn-SemiBold.woff2') format('woff2');
        font-weight: 600; font-style: normal; font-display: swap;
      }
      @font-face {
        font-family: Vazirmatn;
        src: url('/vendor/fonts/Vazirmatn-Bold.woff2') format('woff2');
        font-weight: 700; font-style: normal; font-display: swap;
      }
      @font-face {
        font-family: Vazirmatn;
        src: url('/vendor/fonts/Vazirmatn-ExtraBold.woff2') format('woff2');
        font-weight: 800; font-style: normal; font-display: swap;
      }
      @font-face {
        font-family: Vazirmatn;
        src: url('/vendor/fonts/Vazirmatn-Black.woff2') format('woff2');
        font-weight: 900; font-style: normal; font-display: swap;
      }
      body { margin: 0; font-family: Vazirmatn, system-ui, sans-serif; background: #f8fafc; }
      #runtime-error {
        direction: ltr;
        display: none;
        white-space: pre-wrap;
        margin: 16px;
        padding: 16px;
        border: 1px solid #fecaca;
        border-radius: 8px;
        background: #fef2f2;
        color: #991b1b;
        font-family: ui-monospace, SFMono-Regular, Consolas, monospace;
        font-size: 13px;
      }
    </style>
  </head>
  <body>
    <div id="root"></div>
    <pre id="runtime-error"></pre>
    <script crossorigin src="/vendor/react.development.js"></script>
    <script crossorigin src="/vendor/react-dom.development.js"></script>
    <script>
      const showError = (message) => {
        const box = document.getElementById('runtime-error');
        box.style.display = 'block';
        box.textContent = message;
      };

      window.addEventListener('error', (event) => {
        showError(event.message + (event.error && event.error.stack ? '\\n\\n' + event.error.stack : ''));
      });

      window.addEventListener('unhandledrejection', (event) => {
        showError(String(event.reason && event.reason.stack ? event.reason.stack : event.reason));
      });

      const iconPaths = {
        Paintbrush: [['path', { d: 'M18 2l4 4-12 12-6 2 2-6L18 2Z' }], ['path', { d: 'M14 6l4 4' }]],
        Eraser: [['path', { d: 'M7 21h12' }], ['path', { d: 'M3 17 14 6l6 6-9 9H7l-4-4Z' }]],
        RotateCcw: [['path', { d: 'M3 12a9 9 0 1 0 3-6.7' }], ['path', { d: 'M3 3v6h6' }]],
        Download: [['path', { d: 'M12 3v12' }], ['path', { d: 'm7 10 5 5 5-5' }], ['path', { d: 'M5 21h14' }]],
        Palette: [['path', { d: 'M12 3a9 9 0 0 0 0 18h1.5a2 2 0 0 0 1.8-2.8 2 2 0 0 1 1.8-2.8H18a6 6 0 0 0 0-12h-6Z' }], ['circle', { cx: '7.5', cy: '10.5', r: '1' }], ['circle', { cx: '10.5', cy: '7.5', r: '1' }], ['circle', { cx: '14.5', cy: '7.5', r: '1' }]],
        Info: [['circle', { cx: '12', cy: '12', r: '10' }], ['path', { d: 'M12 16v-4' }], ['path', { d: 'M12 8h.01' }]],
      };

      const createIcon = (name) => {
        return ({ size = 24, color = 'currentColor', strokeWidth = 2, className = '', ...props } = {}) => {
          const paths = iconPaths[name] || [['circle', { cx: '12', cy: '12', r: '9' }], ['path', { d: 'M12 8v8' }]];
          return React.createElement(
            'svg',
            {
              ...props,
              width: size,
              height: size,
              viewBox: '0 0 24 24',
              fill: 'none',
              stroke: color,
              strokeWidth,
              strokeLinecap: 'round',
              strokeLinejoin: 'round',
              className,
              'aria-hidden': 'true',
            },
            paths.map(([tag, attrs], index) => React.createElement(tag, { key: index, ...attrs }))
          );
        };
      };

      window.LucideReact = new Proxy({}, {
        get(target, name) {
          if (typeof name !== 'string') return undefined;
          if (!target[name]) target[name] = createIcon(name);
          return target[name];
        }
      });

      // ===== Download Polyfill =====
      // داخل iframe، URL.createObjectURL + link.click() کار نمی‌کنه.
      // این polyfill اون pattern رو intercept می‌کنه و از /api/download استفاده می‌کنه.
      (function patchDownload() {
        const _createObjectURL = URL.createObjectURL.bind(URL);
        const _revokeObjectURL = URL.revokeObjectURL.bind(URL);
        const blobUrlMap = new Map(); // blobUrl -> { blob, filename }

        URL.createObjectURL = function(blob) {
          const fakeUrl = 'blob:__patched__/' + Math.random().toString(36).slice(2);
          blobUrlMap.set(fakeUrl, blob);
          return fakeUrl;
        };

        URL.revokeObjectURL = function(url) {
          blobUrlMap.delete(url);
        };

        const _createElement = document.createElement.bind(document);
        document.createElement = function(tag) {
          const el = _createElement(tag);
          if (tag.toLowerCase() !== 'a') return el;

          // نگه‌داری href اصلی (قبل از اینکه browser آن را resolve کند)
          let _rawHref = '';

          // پراکسی روی anchor element برای intercept کردن click
          return new Proxy(el, {
            set(target, prop, value) {
              if (prop === 'href') {
                _rawHref = value; // ذخیره href خام قبل از resolve شدن
              }
              target[prop] = value;
              return true;
            },
            get(target, prop) {
              if (prop === 'click') {
                return function() {
                  // از href خام استفاده می‌کنیم چون browser ممکنه blob: رو تغییر بده
                  const href = _rawHref || target.getAttribute('href') || '';
                  const download = target.download || target.getAttribute('download') || 'download';

                  if (href && href.startsWith('blob:__patched__/')) {
                    const blob = blobUrlMap.get(href);
                    if (blob) {
                      const reader = new FileReader();
                      reader.onload = async function(e) {
                        const content = e.target.result;
                        try {
                          const res = await fetch('/api/download', {
                            method: 'POST',
                            headers: { 'content-type': 'application/json' },
                            body: JSON.stringify({ content, filename: download, mimeType: blob.type || 'application/octet-stream' }),
                          });
                          const data = await res.json();
                          if (!res.ok) throw new Error(data.error || 'Download failed');
                          window.top.location.href = data.url;
                        } catch (err) {
                          console.error('Download polyfill error:', err);
                          alert('خطا در دانلود: ' + err.message);
                        }
                      };
                      reader.readAsText(blob);
                      blobUrlMap.delete(href);
                      return;
                    }
                  }

                  // اگر href معمولی بود، click اصلی رو صدا بزن
                  target.click();
                };
              }
              const val = target[prop];
              return typeof val === 'function' ? val.bind(target) : val;
            }
          });
        };
      })();
      // ===== End Download Polyfill =====

      try {
        ${compiledCode}
      } catch (error) {
        showError(error.stack || error.message || String(error));
      }
    </script>
  </body>
</html>`;
}

export default function App() {
  const [code, setCode] = useState(() => localStorage.getItem(STORAGE_KEY) || DEFAULT_CODE);
  const [previewHtml, setPreviewHtml] = useState('');
  const [error, setError] = useState('');
  const [autoRun, setAutoRun] = useState(true);
  const [packageStatus, setPackageStatus] = useState([]);
  const [packageError, setPackageError] = useState('');
  const [isInstalling, setIsInstalling] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [splitPercent, setSplitPercent] = useState(45);
  const isDragging = useRef(false);
  const mainRef = useRef(null);

  // --- Snippet state ---
  const [snippets, setSnippets] = useState([]);
  const [showSnippetMenu, setShowSnippetMenu] = useState(false);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [saveName, setSaveName] = useState('');
  const [snippetMsg, setSnippetMsg] = useState('');
  const snippetMenuRef = useRef(null);

  const showSnippetToast = (msg) => {
    setSnippetMsg(msg);
    setTimeout(() => setSnippetMsg(''), 2500);
  };

  const fetchSnippets = useCallback(async () => {
    try {
      const res = await fetch('/api/snippets');
      const data = await res.json();
      setSnippets(data.snippets || []);
    } catch {}
  }, []);

  useEffect(() => {
    fetchSnippets();
  }, [fetchSnippets]);

  // بستن منو با کلیک بیرون
  useEffect(() => {
    const handler = (e) => {
      if (snippetMenuRef.current && !snippetMenuRef.current.contains(e.target)) {
        setShowSnippetMenu(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const saveSnippet = async () => {
    const name = saveName.trim();
    if (!name) return;
    try {
      const res = await fetch('/api/snippets', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ name, code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await fetchSnippets();
      setSaveDialogOpen(false);
      setSaveName('');
      showSnippetToast(`"${name}" ذخیره شد ✓`);
    } catch (err) {
      showSnippetToast(`خطا: ${err.message}`);
    }
  };

  const loadSnippet = async (name) => {
    try {
      const res = await fetch(`/api/snippets/${encodeURIComponent(name)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setCode(data.code);
      setShowSnippetMenu(false);
      showSnippetToast(`"${name}" لود شد ✓`);
    } catch (err) {
      showSnippetToast(`خطا: ${err.message}`);
    }
  };

  const deleteSnippet = async (name, e) => {
    e.stopPropagation();
    if (!window.confirm(`"${name}" حذف شود؟`)) return;
    try {
      const res = await fetch(`/api/snippets/${encodeURIComponent(name)}`, { method: 'DELETE' });
      if (!res.ok) throw new Error((await res.json()).error);
      await fetchSnippets();
      showSnippetToast(`"${name}" حذف شد`);
    } catch (err) {
      showSnippetToast(`خطا: ${err.message}`);
    }
  };

  const lineCount = useMemo(() => code.split('\n').length, [code]);
  const importedPackages = useMemo(() => getImportedPackages(code), [code]);
  const missingPackages = packageStatus.filter((item) => !item.installed);

  const runCode = () => {
    try {
      const compiledCode = compileReactCode(code);
      setPreviewHtml(createPreviewHtml(compiledCode));
      setError('');
      localStorage.setItem(STORAGE_KEY, code);
    } catch (compileError) {
      setError(compileError.message || String(compileError));
    }
  };

  useEffect(() => {
    if (!autoRun) return;
    const timer = window.setTimeout(runCode, 500);
    return () => window.clearTimeout(timer);
  }, [autoRun, code]);

  useEffect(() => {
    runCode();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPackageStatus() {
      if (importedPackages.length === 0) {
        setPackageStatus([]);
        setPackageError('');
        return;
      }

      try {
        const response = await fetch('/api/package-status', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ packages: importedPackages }),
          signal: controller.signal,
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Package status request failed.');
        setPackageStatus(data.packages || []);
        setPackageError('');
      } catch (statusError) {
        if (statusError.name !== 'AbortError') {
          setPackageError(statusError.message || String(statusError));
        }
      }
    }

    const timer = window.setTimeout(loadPackageStatus, 350);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [importedPackages.join('|')]);

  const resetCode = () => {
    setCode(DEFAULT_CODE);
    localStorage.removeItem(STORAGE_KEY);
  };

  const installMissingPackages = async () => {
    if (missingPackages.length === 0 || isInstalling) return;

    const packageNames = missingPackages.map((item) => item.name);
    const confirmed = window.confirm(
      `این کار روی همین پروژه لوکال دستور npm install را اجرا می‌کند:\n\n${packageNames.join('\n')}\n\nفقط برای کدها و کتابخانه‌هایی ادامه بده که به آن‌ها اعتماد داری.`
    );

    if (!confirmed) return;

    setIsInstalling(true);
    setPackageError('');

    try {
      const response = await fetch('/api/install-packages', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ packages: packageNames }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'npm install failed.');
      setPackageStatus((prev) =>
        prev.map((item) => data.packages.find((installedPackage) => installedPackage.name === item.name) || item)
      );
      runCode();
    } catch (installError) {
      setPackageError(installError.message || String(installError));
    } finally {
      setIsInstalling(false);
    }
  };

  const onDividerMouseDown = useCallback((e) => {
    e.preventDefault();
    isDragging.current = true;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMouseMove = (moveEvent) => {
      if (!isDragging.current || !mainRef.current) return;
      const rect = mainRef.current.getBoundingClientRect();
      const relX = moveEvent.clientX - rect.left;
      const pct = Math.min(Math.max((relX / rect.width) * 100, 20), 80);
      // In RTL layout the first column (editor) is on the right, so invert
      setSplitPercent(100 - pct);
    };

    const onMouseUp = () => {
      isDragging.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  }, []);

  const toggleFullscreen = useCallback(() => setIsFullscreen((v) => !v), []);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && isFullscreen) setIsFullscreen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen]);

  return (
    <div className="min-h-screen bg-zinc-100 text-zinc-950" dir="rtl">
      <header className="border-b border-zinc-200 bg-white" style={{ height: '73px' }}>
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-xl font-bold">اجراکننده کد React برای Gemini Canvas</h1>
            <p className="mt-1 text-sm text-zinc-600">کد React را paste کن، preview را همین‌جا ببین، و خطاها را سریع‌تر پیدا کن.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* --- Save dialog --- */}
            {saveDialogOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={() => setSaveDialogOpen(false)}>
                <div className="bg-white rounded-xl shadow-xl p-6 w-80" dir="rtl" onClick={(e) => e.stopPropagation()}>
                  <h3 className="font-bold text-zinc-800 mb-3">ذخیره snippet</h3>
                  <input
                    autoFocus
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500 mb-4"
                    placeholder="نام snippet..."
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveSnippet(); if (e.key === 'Escape') setSaveDialogOpen(false); }}
                  />
                  <div className="flex gap-2 justify-end">
                    <button className="px-4 py-2 rounded-lg text-sm border border-zinc-200 hover:bg-zinc-50" onClick={() => setSaveDialogOpen(false)}>انصراف</button>
                    <button className="px-4 py-2 rounded-lg text-sm bg-emerald-600 text-white font-semibold hover:bg-emerald-700" onClick={saveSnippet}>ذخیره</button>
                  </div>
                </div>
              </div>
            )}

            {/* --- Snippet menu --- */}
            <div className="relative" ref={snippetMenuRef}>
              <button
                className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-semibold hover:bg-zinc-50 flex items-center gap-1.5"
                onClick={() => { setShowSnippetMenu((v) => !v); fetchSnippets(); }}
                title="snippet های ذخیره‌شده"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                snippet ها
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
              </button>

              {showSnippetMenu && (
                <div className="absolute left-0 top-12 z-40 w-72 rounded-xl border border-zinc-200 bg-white shadow-xl overflow-hidden" dir="rtl">
                  <div className="px-3 py-2 border-b border-zinc-100 text-xs font-semibold text-zinc-500 bg-zinc-50">
                    snippet های ذخیره‌شده ({snippets.length})
                  </div>
                  {snippets.length === 0 ? (
                    <div className="px-4 py-6 text-center text-sm text-zinc-400">هنوز snippet ای ذخیره نشده</div>
                  ) : (
                    <ul className="max-h-72 overflow-y-auto">
                      {snippets.map((s) => (
                        <li
                          key={s.name}
                          className="flex items-center justify-between px-3 py-2.5 hover:bg-zinc-50 cursor-pointer group border-b border-zinc-50 last:border-0"
                          onClick={() => loadSnippet(s.name)}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-zinc-400 shrink-0"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                            <span className="text-sm text-zinc-700 truncate">{s.name}</span>
                          </div>
                          <button
                            className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-50 text-zinc-400 hover:text-red-500 transition-opacity shrink-0"
                            onClick={(e) => deleteSnippet(s.name, e)}
                            title="حذف"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <button
              className="h-10 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-semibold hover:bg-zinc-50 flex items-center gap-1.5"
              onClick={() => { setSaveName(''); setSaveDialogOpen(true); }}
              title="ذخیره کد فعلی"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
              ذخیره
            </button>

            <label className="flex h-10 items-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 px-3 text-sm">
              <input type="checkbox" checked={autoRun} onChange={(event) => setAutoRun(event.target.checked)} />
              اجرای خودکار
            </label>
            <button className="h-10 rounded-lg border border-zinc-300 bg-white px-4 text-sm font-semibold hover:bg-zinc-50" onClick={resetCode}>
              نمونه اولیه
            </button>
            <button className="h-10 rounded-lg bg-emerald-600 px-5 text-sm font-bold text-white hover:bg-emerald-700" onClick={runCode}>
              اجرا
            </button>
          </div>

          {/* Toast notification */}
          {snippetMsg && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-zinc-900 text-white text-sm px-4 py-2 rounded-lg shadow-lg">
              {snippetMsg}
            </div>
          )}
        </div>
      </header>

      <main
        ref={mainRef}
        className="mx-auto flex max-w-7xl gap-0 px-4 py-4"
        style={{ height: 'calc(100vh - 73px)' }}
      >
        {/* Editor panel */}
        <section
          className="flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white"
          style={{ width: `${splitPercent}%`, minWidth: '20%' }}
        >
          <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
            <h2 className="font-bold">کد Gemini</h2>
            <span className="text-xs text-zinc-500">{lineCount.toLocaleString('fa-IR')} خط</span>
          </div>
          <div className="border-b border-zinc-200 bg-zinc-50 px-4 py-3">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
              <div>
                <div className="text-sm font-bold text-zinc-800">کتابخانه‌های import شده</div>
                <div className="mt-1 text-xs text-zinc-500">
                  React، ReactDOM، Tailwind و lucide-react به صورت داخلی آماده‌اند؛ بقیه packageها اینجا بررسی می‌شوند.
                </div>
              </div>
              {missingPackages.length > 0 && (
                <button
                  className="h-9 rounded-lg bg-zinc-900 px-3 text-xs font-bold text-white hover:bg-zinc-800 disabled:cursor-wait disabled:opacity-60"
                  onClick={installMissingPackages}
                  disabled={isInstalling}
                >
                  {isInstalling ? 'در حال نصب...' : `نصب ${missingPackages.length.toLocaleString('fa-IR')} مورد`}
                </button>
              )}
            </div>

            {packageStatus.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {packageStatus.map((item) => (
                  <span
                    key={item.name}
                    className={`rounded-full border px-3 py-1 text-xs ${
                      item.installed
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-amber-200 bg-amber-50 text-amber-700'
                    }`}
                    dir="ltr"
                  >
                    {item.name} · {item.installed ? 'installed' : 'missing'}
                  </span>
                ))}
              </div>
            ) : (
              <div className="mt-3 text-xs text-zinc-500">فعلاً import خارجیِ قابل نصب در کد پیدا نشده.</div>
            )}

            {packageError && (
              <pre className="mt-3 overflow-auto rounded-lg border border-red-200 bg-red-50 p-3 text-left text-xs text-red-800" dir="ltr">
                {packageError}
              </pre>
            )}
          </div>
          <React.Suspense fallback={<div className="flex-1 flex items-center justify-center text-zinc-400 text-sm">در حال بارگذاری editor...</div>}>
            <CodeEditor value={code} onChange={setCode} />
          </React.Suspense>
        </section>

        {/* Drag divider */}
        <div
          onMouseDown={onDividerMouseDown}
          className="group relative z-10 mx-1 flex cursor-col-resize items-center justify-center"
          style={{ width: '10px', flexShrink: 0 }}
          title="برای تغییر اندازه بکشید"
        >
          <div className="h-16 w-1 rounded-full bg-zinc-300 transition-colors group-hover:bg-zinc-500 group-active:bg-zinc-700" />
        </div>

        {/* Preview panel */}
        <section
          className="flex flex-col overflow-hidden rounded-lg border border-zinc-200 bg-white"
          style={{ flex: 1, minWidth: '20%', position: 'relative' }}
        >
          <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3">
            <h2 className="font-bold">Preview</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-zinc-500">React + Tailwind</span>
              <button
                onClick={toggleFullscreen}
                className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                title="تمام صفحه (Escape برای خروج)"
                aria-label="تمام صفحه"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M8 3H5a2 2 0 0 0-2 2v3" /><path d="M21 8V5a2 2 0 0 0-2-2h-3" />
                  <path d="M3 16v3a2 2 0 0 0 2 2h3" /><path d="M16 21h3a2 2 0 0 0 2-2v-3" />
                </svg>
              </button>
            </div>
          </div>

          {error ? (
            <pre className="m-4 overflow-auto rounded-lg border border-red-200 bg-red-50 p-4 text-left font-mono text-sm leading-6 text-red-800" dir="ltr">
              {error}
            </pre>
          ) : (
            <iframe
              title="React preview"
              sandbox="allow-scripts allow-modals allow-same-origin allow-top-navigation"
              srcDoc={previewHtml}
              style={{
                flex: 1,
                width: '100%',
                border: 'none',
                background: '#fff',
                ...(isFullscreen
                  ? { position: 'fixed', inset: 0, top: '49px', zIndex: 50, height: 'calc(100vh - 49px)' }
                  : {}),
              }}
            />
          )}
        </section>
      </main>

      {/* Fullscreen overlay header */}
      {isFullscreen && (
        <div className="fixed inset-x-0 top-0 z-50 flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3">
          <h2 className="font-bold">Preview</h2>
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">Esc برای خروج</span>
            <button
              onClick={toggleFullscreen}
              className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
              title="خروج از تمام صفحه"
              aria-label="خروج از تمام صفحه"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M8 3v3a2 2 0 0 1-2 2H3" /><path d="M21 8h-3a2 2 0 0 1-2-2V3" />
                <path d="M3 16h3a2 2 0 0 1 2 2v3" /><path d="M16 21v-3a2 2 0 0 1 2-2h3" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
