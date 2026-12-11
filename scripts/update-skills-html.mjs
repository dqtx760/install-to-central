import fs from 'node:fs';
import path from 'node:path';

const SKILLS_DIR = 'C:\\Users\\Administrator\\.agents\\skills';
const LOCK_PATH = 'C:\\Users\\Administrator\\.agents\\.skill-lock.json';
const HTML_PATH = 'D:\\project2026\\网站搭建\\Html本地演示\\skills-manager.html';

if (!fs.existsSync(HTML_PATH)) {
  console.log(`[HTML] Skipped: ${HTML_PATH} not found.`);
  process.exit(0);
}

let html = fs.readFileSync(HTML_PATH, 'utf8');
const sMatch = html.match(/^const SKILLS = (\[.*\]);$/m);
const gMatch = html.match(/^const GROUPS_META = (\{.*\});$/m);
if (!sMatch) {
  console.error('[HTML] Failed: could not locate SKILLS array in HTML.');
  process.exit(1);
}

const existingList = JSON.parse(sMatch[1]);
const groupsMeta = gMatch ? JSON.parse(gMatch[1]) : {};
const existingMap = new Map(existingList.map(item => [item.folder, item]));

// Load .skill-lock.json for new skills' GitHub URLs
const lockUrls = new Map();
if (fs.existsSync(LOCK_PATH)) {
  try {
    const lock = JSON.parse(fs.readFileSync(LOCK_PATH, 'utf8'));
    if (lock && lock.skills) {
      for (const [k, v] of Object.entries(lock.skills)) {
        let u = '';
        if (v && v.sourceUrl) u = String(v.sourceUrl);
        else if (v && v.source && /^[^/\s]+\/[^/\s]+$/.test(v.source)) u = `https://github.com/${v.source}`;
        const m = u.match(/^https?:\/\/github\.com\/([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)/);
        if (m) lockUrls.set(k, `https://github.com/${m[1].replace(/\.git$/, '')}`);
      }
    }
  } catch {}
}

function detectGroup(folder) {
  if (folder === 'dbs' || folder.startsWith('dbs-')) return 'dbs';
  if (folder.startsWith('lark-')) return 'lark';
  if (folder.startsWith('ljg-')) return 'ljg';
  if (folder === 'eva' || folder.startsWith('eva-')) return 'eva';
  if (folder === 'sepia' || folder.startsWith('sepia-')) return 'sepia';
  if (folder.startsWith('huashu-')) return 'huashu';
  if (folder.startsWith('zsxq-')) return 'zsxq';
  if (folder === 'hyperframes' || folder.startsWith('hyperframes-')) return 'hyperframes';
  if (['behind-word-viz', 'hook-opening', 'live-clip', 'pip-board-viz', 'remotion-cut'].includes(folder)) return 'weiyu-edit';
  return '';
}

function extractShortDesc(dirPath) {
  const mdPath = path.join(dirPath, 'SKILL.md');
  if (!fs.existsSync(mdPath)) return '（未在 SKILL.md 中找到说明）';
  try {
    const raw = fs.readFileSync(mdPath, 'utf8');
    let desc = '';
    const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (fmMatch) {
      const fm = fmMatch[1];
      const block = fm.match(/^description:\s*[>|]-?\r?\n((?:[ \t]+.*\r?\n?)+)/m);
      if (block) {
        desc = block[1].replace(/^[ \t]+/gm, '').replace(/\r?\n/g, ' ').trim();
      } else {
        const line = fm.match(/^description:\s*(.+)$/m);
        if (line) desc = line[1].trim().replace(/^["']|["']$/g, '');
      }
    }
    if (!desc) {
      const body = raw.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '');
      const firstLine = body.split(/\r?\n/).map(l => l.trim()).find(l => l && !l.startsWith('#'));
      if (firstLine) desc = firstLine;
    }
    if (!desc) return '（未在 SKILL.md 中找到说明）';
    // Keep concise first sentence (up to ~75 chars)
    desc = desc.replace(/\s+/g, ' ').trim();
    const sentEnd = desc.search(/[。！？!?.](?:\s|$)/);
    if (sentEnd > 8 && sentEnd < 80) return desc.slice(0, sentEnd + 1);
    return desc.length > 72 ? desc.slice(0, 72) + '…' : desc;
  } catch {
    return '（无法读取 SKILL.md）';
  }
}

function detectGithub(folder, dirPath, group) {
  if (lockUrls.has(folder)) return lockUrls.get(folder);
  const gitCfg = path.join(dirPath, '.git', 'config');
  if (fs.existsSync(gitCfg)) {
    try {
      const raw = fs.readFileSync(gitCfg, 'utf8');
      const m = raw.match(/url\s*=\s*(?:https?:\/\/github\.com\/|git@github\.com:)([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)/);
      if (m) return `https://github.com/${m[1].replace(/\.git$/, '')}`;
    } catch {}
  }
  if (group && groupsMeta[group] && groupsMeta[group].github && folder !== 'lark-mcp') {
    return groupsMeta[group].github;
  }
  return '';
}

const PACK_SET = new Set(['axton-obsidian-visual-skills', 'obsidian-skills']);
const entries = fs.readdirSync(SKILLS_DIR, { withFileTypes: true });
const nextList = [];
let added = 0;
let removed = 0;

const currentNames = new Set();
for (const ent of entries) {
  if (ent.name.startsWith('.')) continue;
  const fullPath = path.join(SKILLS_DIR, ent.name);
  let lstat;
  try {
    lstat = fs.lstatSync(fullPath);
  } catch {
    continue;
  }
  const isLink = lstat.isSymbolicLink();
  let isDir = lstat.isDirectory();
  let broken = false;
  let linkTarget = '';

  if (isLink) {
    try {
      linkTarget = fs.readlinkSync(fullPath);
      const st = fs.statSync(fullPath);
      isDir = st.isDirectory();
    } catch {
      broken = true;
      isDir = true;
    }
  }
  if (!isDir) continue;
  currentNames.add(ent.name);

  const prev = existingMap.get(ent.name);
  const group = detectGroup(ent.name);
  const status = broken ? 'broken' : (PACK_SET.has(ent.name) ? 'pack' : 'normal');

  if (prev) {
    nextList.push({
      ...prev,
      isLink,
      linkTarget,
      status,
      group: prev.group !== undefined ? prev.group : group,
      description: broken ? '【失效链接】软链接指向的目标目录已不存在，建议直接清理。' : prev.description
    });
  } else {
    added++;
    nextList.push({
      folder: ent.name,
      name: ent.name,
      description: broken ? '【失效链接】软链接指向的目标目录已不存在，建议直接清理。' : extractShortDesc(fullPath),
      isLink,
      status,
      group,
      linkTarget,
      github: broken ? '' : detectGithub(ent.name, fullPath, group),
      category: group ? '' : '待分类',
      selfBuilt: false
    });
  }
}

for (const prevName of existingMap.keys()) {
  if (!currentNames.has(prevName)) removed++;
}

nextList.sort((a, b) => a.folder.localeCompare(b.folder, 'en', { sensitivity: 'base' }));

const newJson = JSON.stringify(nextList).replace(/<\/script>/gi, '<\\/script>');
html = html.replace(sMatch[0], `const SKILLS = ${newJson};`);
fs.writeFileSync(HTML_PATH, html, 'utf8');
console.log(`[HTML] Updated ${HTML_PATH} -> total: ${nextList.length} (+${added} added, -${removed} removed)`);
