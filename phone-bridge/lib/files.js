// 只读的文件浏览：把 DSH 的工作区目录以只读方式暴露给已配对手机。
//
// 路径规则：
//   空字符串          → 虚拟根，列出所有工作区
//   @0、@1 …          → 第 N 个工作区
//   @0/sub/dir        → 工作区内的相对路径
//
// 安全约束：
// - 所有路径都必须落在对应工作区根目录内（含符号链接解析后的结果）；
// - 只读，不提供写入、删除、重命名；
// - 单文件大小上限；
// - 只描述文件类型，不做任何执行。
import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const MAX_BYTES = 20 * 1024 * 1024;
const MAX_ENTRIES = 800;

const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp', '.svg', '.ico']);
const MARKDOWN_EXT = new Set(['.md', '.markdown']);
const TEXT_EXT = new Set([
  '.txt', '.log', '.json', '.json5', '.yml', '.yaml', '.toml', '.ini', '.cfg', '.conf',
  '.js', '.mjs', '.cjs', '.ts', '.tsx', '.jsx', '.ets', '.py', '.ps1', '.cmd', '.bat',
  '.sh', '.css', '.html', '.htm', '.xml', '.csv', '.java', '.go', '.rs', '.c', '.h',
  '.cpp', '.sql', '.env', '.gitignore', '.md5', '.sha256',
]);

const MIME = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.bmp': 'image/bmp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.md': 'text/markdown; charset=utf-8',
  '.markdown': 'text/markdown; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

export function kindOf(name) {
  const ext = extname(name).toLowerCase();
  if (IMAGE_EXT.has(ext)) return 'image';
  if (MARKDOWN_EXT.has(ext)) return 'markdown';
  if (TEXT_EXT.has(ext)) return 'text';
  return 'other';
}

export function mimeOf(name) {
  return MIME[extname(name).toLowerCase()] ?? 'text/plain; charset=utf-8';
}

function fail(status, message) {
  return Object.assign(new Error(message), { status });
}

/** 只读文件服务；roots 为空表示未启用。 */
export class FileService {
  constructor(roots) {
    this.input = Array.isArray(roots) ? roots : [];
    this.roots = [];
  }

  get enabled() {
    return this.roots.length > 0;
  }

  get rootLabel() {
    return this.roots.map((item) => item.name).join('、');
  }

  async init() {
    const seen = new Set();
    for (const item of this.input) {
      const path = typeof item?.path === 'string' ? item.path.trim() : '';
      if (!path) continue;
      try {
        const real = await realpath(resolve(path));
        if (seen.has(real)) continue;
        const info = await stat(real);
        if (!info.isDirectory()) continue;
        seen.add(real);
        this.roots.push({ name: String(item.name ?? '').trim() || real.split(sep).pop() || real, real });
      } catch {
        // 目录不存在就跳过
      }
    }
  }

  /** 解析 @N/sub 形式的路径，返回真实路径与所属工作区。 */
  async resolve(relPath) {
    if (!this.enabled) throw fail(404, '文件浏览未启用');
    const rel = typeof relPath === 'string' ? relPath : '';
    if (rel.length === 0) {
      return { index: -1, real: '', sub: '', name: '工作区' };
    }
    const match = /^@(\d+)(?:\/(.*))?$/.exec(rel);
    if (match === null) throw fail(400, '路径格式不对');
    const index = Number(match[1]);
    const root = this.roots[index];
    if (root === undefined) throw fail(404, '工作区不存在');
    const sub = match[2] ?? '';
    const target = resolve(root.real, sub);
    if (target !== root.real && !target.startsWith(root.real + sep)) throw fail(403, '路径越界');
    const real = await realpath(target);
    if (real !== root.real && !real.startsWith(root.real + sep)) throw fail(403, '路径越界');
    return { index, real, sub, name: root.name };
  }

  /** 真实路径 → @N/相对路径。 */
  toClientPath(realPath, index) {
    const root = this.roots[index];
    if (realPath === root.real) return `@${index}`;
    const sub = realPath.slice(root.real.length + 1).split(sep).join('/');
    return `@${index}/${sub}`;
  }

  displayPath(realPath, index) {
    if (index < 0) return '工作区';
    const root = this.roots[index];
    if (realPath === root.real) return root.name;
    return `${root.name}/${realPath.slice(root.real.length + 1).split(sep).join('/')}`;
  }

  async list(relPath) {
    const resolved = await this.resolve(relPath);

    // 虚拟根：列出所有工作区
    if (resolved.index < 0) {
      const entries = this.roots.map((root, index) => ({
        name: root.name,
        path: `@${index}`,
        dir: true,
        size: 0,
        mtime: 0,
        kind: 'dir',
      }));
      return { ok: true, path: '', display: '工作区', parent: null, entries };
    }

    const info = await stat(resolved.real);
    if (!info.isDirectory()) throw fail(400, '不是目录');

    const names = await readdir(resolved.real);
    const entries = [];
    for (const name of names.slice(0, MAX_ENTRIES)) {
      // 跳过隐藏文件（.git/.backup 之类），列表更干净
      if (name.startsWith('.')) continue;
      const full = resolve(resolved.real, name);
      let st;
      try {
        st = await stat(full);
      } catch {
        continue;
      }
      const isDir = st.isDirectory();
      entries.push({
        name,
        path: this.toClientPath(full, resolved.index),
        dir: isDir,
        size: isDir ? 0 : st.size,
        mtime: st.mtimeMs,
        kind: isDir ? 'dir' : kindOf(name),
      });
    }
    entries.sort((left, right) => {
      if (left.dir !== right.dir) return left.dir ? -1 : 1;
      return left.name.localeCompare(right.name, 'zh-CN');
    });

    const parent = resolved.sub.length === 0
      ? ''
      : this.toClientPath(resolve(resolved.real, '..'), resolved.index);

    return {
      ok: true,
      path: this.toClientPath(resolved.real, resolved.index),
      display: this.displayPath(resolved.real, resolved.index),
      parent,
      entries,
    };
  }

  async read(relPath) {
    const resolved = await this.resolve(relPath);
    if (resolved.index < 0) throw fail(400, '这是一个目录');
    const info = await stat(resolved.real);
    if (info.isDirectory()) throw fail(400, '这是一个目录');
    if (info.size > MAX_BYTES) throw fail(413, '文件超过 20 MB');
    const buffer = await readFile(resolved.real);
    return { buffer, kind: kindOf(resolved.real), mime: mimeOf(resolved.real), size: info.size };
  }

  /**
   * 按相对路径在所有工作区里查找一个文件。
   * 用于「在 DSH 页面里点文件」时定位到具体工作区。
   */
  async find(relPath) {
    if (!this.enabled) throw fail(404, '文件浏览未启用');
    const raw = String(relPath ?? '').trim();
    if (raw.length === 0) throw fail(400, '缺少路径');
    const normalized = raw.replace(/[\\]/g, '/');
    // 绝对路径：直接判断是否落在某个工作区里，再换算成相对路径。
    if (/^[A-Za-z]:\//.test(normalized) || normalized.startsWith('//') || normalized.startsWith('/')) {
      const lower = normalized.toLowerCase();
      for (let index = 0; index < this.roots.length; index += 1) {
        const root = this.roots[index];
        const rootLower = root.real.replace(/[\\]/g, '/').toLowerCase();
        if (lower !== rootLower && !lower.startsWith(rootLower + '/')) continue;
        const sub = normalized.slice(rootLower.length).replace(/^\/+/, '');
        let real;
        try {
          real = await realpath(resolve(root.real, sub));
        } catch {
          throw fail(404, '找不到这个文件');
        }
        if (real !== root.real && !real.startsWith(root.real + sep)) throw fail(403, '路径越界');
        const info = await stat(real);
        const isDir = info.isDirectory();
        return {
          ok: true,
          path: this.toClientPath(real, index),
          dir: isDir ? this.toClientPath(real, index) : this.toClientPath(resolve(real, '..'), index),
          name: real.split(sep).pop() ?? '',
          kind: isDir ? 'dir' : kindOf(real),
          display: this.displayPath(real, index),
        };
      }
      throw fail(404, '找不到这个文件');
    }
    const relativePath = normalized.replace(/^\/+/, '');

    for (let index = 0; index < this.roots.length; index += 1) {
      const root = this.roots[index];
      const target = resolve(root.real, relativePath);
      if (target !== root.real && !target.startsWith(root.real + sep)) continue;
      let real;
      try {
        real = await realpath(target);
      } catch {
        continue;
      }
      if (real !== root.real && !real.startsWith(root.real + sep)) continue;
      let info;
      try {
        info = await stat(real);
      } catch {
        continue;
      }
      if (!info.isFile() && !info.isDirectory()) continue;
      const isDir = info.isDirectory();
      return {
        ok: true,
        path: this.toClientPath(real, index),
        dir: isDir ? this.toClientPath(real, index) : this.toClientPath(resolve(real, '..'), index),
        name: real.split(sep).pop() ?? '',
        kind: isDir ? 'dir' : kindOf(real),
        display: this.displayPath(real, index),
      };
    }
    throw fail(404, '找不到这个文件');
  }
}
