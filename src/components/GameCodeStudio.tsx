import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Download,
  FileCode2,
  FilePlus2,
  FolderOpen,
  Maximize2,
  Minimize2,
  PanelLeft,
  PanelRight,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Search,
  Send,
  Terminal,
  Trash2,
  WrapText,
  X,
} from 'lucide-react';
import { AppLanguage, DevGameLanguage } from '../types';
import { DEV_GAME_LANGUAGES, getDevGameLanguageMeta } from './DevGamesMarketplace';

const STORAGE_KEY_PREFIX = 'uwallet_game_ide_projects_v1_';
const MAX_STORE_CODE_CHARS = 60000;

interface IdeFile {
  id: string;
  name: string;
  content: string;
}

interface IdeProject {
  id: string;
  name: string;
  language: DevGameLanguage;
  files: IdeFile[];
  activeFileId: string;
  openTabIds: string[];
  updatedAt: string;
}

interface ConsoleEntry {
  id: string;
  level: 'log' | 'warn' | 'error' | 'info';
  text: string;
  time: string;
}

export interface StudioPublishDraft {
  title: string;
  language: DevGameLanguage;
  sourceCode: string;
}

interface GameCodeStudioProps {
  currentMemberUid: string;
  lang: AppLanguage;
  onPublishToStore: (draft: StudioPublishDraft) => void;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function defaultFilesForLanguage(language: DevGameLanguage): IdeFile[] {
  if (language === 'html_js' || language === 'typescript') {
    return [
      { id: makeId('f'), name: 'index.html', content: '' },
      { id: makeId('f'), name: 'style.css', content: '' },
      { id: makeId('f'), name: 'game.js', content: '' },
    ];
  }
  const meta = getDevGameLanguageMeta(language);
  const ext = meta.ext || '.txt';
  return [{ id: makeId('f'), name: `main${ext}`, content: '' }];
}

function createEmptyProject(name: string, language: DevGameLanguage): IdeProject {
  const files = defaultFilesForLanguage(language);
  return {
    id: makeId('proj'),
    name: name.trim().slice(0, 80) || 'my-game',
    language,
    files,
    activeFileId: files[0].id,
    openTabIds: files.map((f) => f.id),
    updatedAt: new Date().toISOString(),
  };
}

function loadProjects(storageKey: string): IdeProject[] {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (p): p is IdeProject =>
          Boolean(p) &&
          typeof p.id === 'string' &&
          typeof p.name === 'string' &&
          typeof p.language === 'string' &&
          Array.isArray(p.files) &&
          p.files.length > 0
      )
      .map((p) => {
        const safeFiles = p.files.filter(
          (f) => f && typeof f.id === 'string' && typeof f.name === 'string'
        );
        const activeId = safeFiles.some((f) => f.id === p.activeFileId)
          ? p.activeFileId
          : safeFiles[0].id;
        const openTabs = Array.isArray(p.openTabIds)
          ? p.openTabIds.filter((tid) => safeFiles.some((f) => f.id === tid))
          : [activeId];
        return {
          ...p,
          files: safeFiles.map((f) => ({
            id: f.id,
            name: f.name,
            content: typeof f.content === 'string' ? f.content : '',
          })),
          activeFileId: activeId,
          openTabIds: openTabs.length > 0 ? openTabs : [activeId],
          updatedAt: typeof p.updatedAt === 'string' ? p.updatedAt : new Date().toISOString(),
        };
      });
  } catch {
    return [];
  }
}

function saveProjects(storageKey: string, projects: IdeProject[]): boolean {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(projects));
    return true;
  } catch {
    return false;
  }
}

function getFileBadge(fileName: string): { label: string; colorClass: string } {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  switch (ext) {
    case 'html':
    case 'htm':
      return { label: 'HTML', colorClass: 'text-orange-400' };
    case 'css':
      return { label: 'CSS', colorClass: 'text-sky-400' };
    case 'js':
    case 'mjs':
      return { label: 'JS', colorClass: 'text-yellow-300' };
    case 'ts':
      return { label: 'TS', colorClass: 'text-blue-400' };
    case 'py':
      return { label: 'PY', colorClass: 'text-emerald-400' };
    case 'lua':
      return { label: 'LUA', colorClass: 'text-violet-400' };
    case 'gd':
      return { label: 'GD', colorClass: 'text-cyan-400' };
    case 'cs':
      return { label: 'C#', colorClass: 'text-fuchsia-400' };
    case 'cpp':
    case 'c':
    case 'h':
      return { label: 'C++', colorClass: 'text-rose-400' };
    case 'json':
      return { label: 'JSON', colorClass: 'text-amber-300' };
    default:
      return { label: 'TXT', colorClass: 'text-zinc-400' };
  }
}

function isWebProject(language: DevGameLanguage, files: IdeFile[]): boolean {
  if (language === 'html_js' || language === 'typescript') return true;
  return files.some((f) => /\.(html?|htm)$/i.test(f.name));
}

function safeFileSlug(title: string): string {
  const clean = title
    .trim()
    .replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48);
  return clean || 'game';
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const CONSOLE_BRIDGE_SCRIPT = `<script>(function(){
  function send(level, args){
    try{
      var parts=[];
      for(var i=0;i<args.length;i++){
        var a=args[i];
        if(a instanceof Error){parts.push(a.message||String(a));}
        else if(typeof a==='object'&&a!==null){try{parts.push(JSON.stringify(a));}catch(e){parts.push(String(a));}}
        else{parts.push(String(a));}
      }
      parent.postMessage({__uwalletIdeConsole:true,level:level,text:parts.join(' ').slice(0,500)},'*');
    }catch(e){}
  }
  ['log','warn','error','info'].forEach(function(lv){
    var orig=console[lv];
    console[lv]=function(){send(lv,arguments);if(orig)orig.apply(console,arguments);};
  });
  addEventListener('error',function(e){send('error',[e.message+(e.lineno?' (line '+e.lineno+')':'')]);});
  addEventListener('unhandledrejection',function(e){send('error',['Promise: '+(e.reason&&e.reason.message?e.reason.message:e.reason)]);});
})();<\/script>`;

function bundleProjectForExport(project: IdeProject): {
  code: string;
  extension: string;
  isHtmlBundle: boolean;
} {
  if (isWebProject(project.language, project.files)) {
    const htmlFile =
      project.files.find((f) => /^index\.html?$/i.test(f.name)) ??
      project.files.find((f) => /\.html?$/i.test(f.name));
    const cssFiles = project.files.filter((f) => /\.css$/i.test(f.name) && f.content.trim());
    const jsFiles = project.files.filter(
      (f) => /\.(js|mjs|ts)$/i.test(f.name) && f.content.trim()
    );

    const styleBlock = cssFiles
      .map((f) => `<style>\n/* ${f.name} */\n${f.content}\n</style>`)
      .join('\n');
    const scriptBlock = jsFiles
      .map((f) => `<script>\n// ${f.name}\n${f.content.replace(/<\/script>/gi, '<\\/script>')}\n</script>`)
      .join('\n');

    const rawHtml = htmlFile?.content.trim() ?? '';
    if (!rawHtml && !styleBlock && !scriptBlock) {
      return { code: '', extension: '.html', isHtmlBundle: true };
    }

    if (/<!doctype|<html/i.test(rawHtml)) {
      let merged = rawHtml;
      if (styleBlock) {
        merged = /<\/head>/i.test(merged)
          ? merged.replace(/<\/head>/i, `${styleBlock}\n</head>`)
          : `${styleBlock}\n${merged}`;
      }
      if (scriptBlock) {
        merged = /<\/body>/i.test(merged)
          ? merged.replace(/<\/body>/i, `${scriptBlock}\n</body>`)
          : `${merged}\n${scriptBlock}`;
      }
      return { code: merged, extension: '.html', isHtmlBundle: true };
    }

    const wrapped = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8" />\n<meta name="viewport" content="width=device-width,initial-scale=1" />\n<title>${project.name.replace(/[<>&"]/g, '')}</title>\n${styleBlock}\n</head>\n<body>\n${rawHtml}\n${scriptBlock}\n</body>\n</html>`;
    return { code: wrapped, extension: '.html', isHtmlBundle: true };
  }

  // Non-web single/multi-file project export
  const meta = getDevGameLanguageMeta(project.language);
  const nonEmpty = project.files.filter((f) => f.content.trim());
  if (nonEmpty.length === 0) {
    return { code: '', extension: meta.ext || '.txt', isHtmlBundle: false };
  }
  if (nonEmpty.length === 1) {
    const extMatch = nonEmpty[0].name.match(/(\.[a-z0-9]+)$/i);
    return {
      code: nonEmpty[0].content,
      extension: extMatch ? extMatch[1] : meta.ext || '.txt',
      isHtmlBundle: false,
    };
  }
  const combined = nonEmpty
    .map((f) => `// ===== ${f.name} =====\n${f.content}`)
    .join('\n\n');
  return { code: combined, extension: '.txt', isHtmlBundle: false };
}

function buildPreviewSrcDoc(bundledHtml: string): string {
  if (!bundledHtml.trim()) {
    return `<!DOCTYPE html><html><body style="margin:0;background:#09090b;color:#71717a;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;font-size:13px;">Write code and click Run to preview your game.</body></html>`;
  }
  if (/<head[^>]*>/i.test(bundledHtml)) {
    return bundledHtml.replace(/<head[^>]*>/i, (m) => `${m}${CONSOLE_BRIDGE_SCRIPT}`);
  }
  return `<!DOCTYPE html><html><head>${CONSOLE_BRIDGE_SCRIPT}</head><body>${bundledHtml}</body></html>`;
}

// Pure-React safe syntax highlighter (zero dangerouslySetInnerHTML)
const KEYWORDS_SET = new Set([
  'const', 'let', 'var', 'function', 'return', 'if', 'else', 'for', 'while', 'do',
  'switch', 'case', 'break', 'continue', 'new', 'class', 'extends', 'import', 'export',
  'from', 'async', 'await', 'try', 'catch', 'finally', 'throw', 'true', 'false', 'null',
  'undefined', 'this', 'super', 'typeof', 'in', 'of', 'def', 'elif', 'lambda', 'pass',
  'None', 'True', 'False', 'and', 'or', 'not', 'local', 'then', 'end', 'elseif', 'repeat',
  'until', 'func', 'extends', 'signal', 'var', 'public', 'private', 'void', 'int', 'float',
  'double', 'bool', 'string', 'char', 'auto', 'struct', 'using', 'namespace', 'include',
]);

const TOKEN_REGEX =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|<!--[\s\S]*?-->|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|<\/?[a-zA-Z][a-zA-Z0-9-]*|\b\d+(?:\.\d+)?\b|\b[a-zA-Z_][a-zA-Z0-9_]*\b)/g;

function renderHighlightedLine(line: string, fileName: string): React.ReactNode {
  if (!line) return '\u00A0';
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  const isHashCommentLang = ext === 'py' || ext === 'gd';
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  TOKEN_REGEX.lastIndex = 0;

  while ((match = TOKEN_REGEX.exec(line)) !== null) {
    if (match.index > lastIndex) {
      parts.push(line.slice(lastIndex, match.index));
    }
    const token = match[0];
    let cls = '';
    if (
      token.startsWith('//') ||
      token.startsWith('/*') ||
      token.startsWith('<!--') ||
      (isHashCommentLang && token.startsWith('#'))
    ) {
      cls = 'text-[#6A9955] italic';
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith('`')
    ) {
      cls = 'text-[#CE9178]';
    } else if (token.startsWith('<')) {
      cls = 'text-[#569CD6]';
    } else if (/^\d/.test(token)) {
      cls = 'text-[#B5CEA8]';
    } else if (KEYWORDS_SET.has(token)) {
      cls = 'text-[#C586C0] font-medium';
    }

    if (cls) {
      parts.push(
        <span key={match.index} className={cls}>
          {token}
        </span>
      );
    } else {
      parts.push(token);
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts;
}

export function GameCodeStudio({
  currentMemberUid,
  lang,
  onPublishToStore,
}: GameCodeStudioProps) {
  const isEn = lang === 'en';
  const storageKey = `${STORAGE_KEY_PREFIX}${currentMemberUid || 'guest'}`;

  const [projects, setProjects] = useState<IdeProject[]>(() => {
    const loaded = loadProjects(storageKey);
    if (loaded.length > 0) return loaded;
    const starter = createEmptyProject('my-game', 'html_js');
    return [starter];
  });
  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    const loaded = loadProjects(storageKey);
    return loaded.length > 0 ? loaded[0].id : projects[0]?.id ?? '';
  });
  const [isDirty, setIsDirty] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [saveFlash, setSaveFlash] = useState(false);

  // Workbench UI state
  const [showExplorer, setShowExplorer] = useState(true);
  const [showPreview, setShowPreview] = useState(true);
  const [showConsole, setShowConsole] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [wordWrap, setWordWrap] = useState(false);
  const [fontSize, setFontSize] = useState(13);
  const [mobilePane, setMobilePane] = useState<'editor' | 'preview'>('editor');

  // Cursor / Find state
  const [cursorPos, setCursorPos] = useState({ line: 1, col: 1 });
  const [showFind, setShowFind] = useState(false);
  const [findQuery, setFindQuery] = useState('');

  // Project / File modals
  const [showNewProjectModal, setShowNewProjectModal] = useState(false);
  const [newProjName, setNewProjName] = useState('');
  const [newProjLang, setNewProjLang] = useState<DevGameLanguage>('html_js');
  const [showNewFileInput, setShowNewFileInput] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [renamingFileId, setRenamingFileId] = useState<string | null>(null);
  const [renameFileValue, setRenameFileValue] = useState('');
  const [confirmDeleteProj, setConfirmDeleteProj] = useState(false);

  // Preview & Console state
  const [previewKey, setPreviewKey] = useState(0);
  const [previewSrcDoc, setPreviewSrcDoc] = useState('');
  const [consoleLogs, setConsoleLogs] = useState<ConsoleEntry[]>([]);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const projectsRef = useRef(projects);
  projectsRef.current = projects;

  // Reload projects if member switches accounts
  useEffect(() => {
    const loaded = loadProjects(storageKey);
    if (loaded.length > 0) {
      setProjects(loaded);
      setActiveProjectId(loaded[0].id);
    } else {
      const fresh = createEmptyProject('my-game', 'html_js');
      setProjects([fresh]);
      setActiveProjectId(fresh.id);
    }
    setIsDirty(false);
    setConsoleLogs([]);
  }, [storageKey]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? projects[0],
    [projects, activeProjectId]
  );

  const activeFile = useMemo(
    () =>
      activeProject?.files.find((f) => f.id === activeProject.activeFileId) ??
      activeProject?.files[0],
    [activeProject]
  );

  const bundled = useMemo(
    () =>
      activeProject
        ? bundleProjectForExport(activeProject)
        : { code: '', extension: '.html', isHtmlBundle: true },
    [activeProject]
  );

  const canLivePreview = activeProject
    ? isWebProject(activeProject.language, activeProject.files)
    : false;

  const langMeta = activeProject
    ? getDevGameLanguageMeta(activeProject.language)
    : getDevGameLanguageMeta('html_js');

  const lines = useMemo(() => (activeFile?.content ?? '').split('\n'), [activeFile?.content]);
  const highlightedLines = useMemo(
    () =>
      lines.map((line, i) => (
        <div key={i} className="leading-[1.6]">
          {renderHighlightedLine(line, activeFile?.name ?? '')}
        </div>
      )),
    [lines, activeFile?.name]
  );

  const findMatchCount = useMemo(() => {
    if (!findQuery || !activeFile?.content) return 0;
    const lower = activeFile.content.toLowerCase();
    const q = findQuery.toLowerCase();
    let count = 0;
    let idx = 0;
    while ((idx = lower.indexOf(q, idx)) !== -1) {
      count++;
      idx += q.length;
    }
    return count;
  }, [findQuery, activeFile?.content]);

  // Listen to sandboxed console messages strictly from our own iframe
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) {
        return;
      }
      const data = event.data;
      if (!data || data.__uwalletIdeConsole !== true) return;
      const level: ConsoleEntry['level'] =
        data.level === 'warn' || data.level === 'error' || data.level === 'info'
          ? data.level
          : 'log';
      const now = new Date();
      const time = now.toTimeString().slice(0, 8);
      setConsoleLogs((prev) => [
        ...prev.slice(-79),
        { id: makeId('log'), level, text: String(data.text ?? ''), time },
      ]);
      if (level === 'error') {
        setShowConsole(true);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const handleSave = (silent = false) => {
    const nowIso = new Date().toISOString();
    const updated = projectsRef.current.map((p) =>
      p.id === activeProject?.id ? { ...p, updatedAt: nowIso } : p
    );
    const ok = saveProjects(storageKey, updated);
    if (ok) {
      setProjects(updated);
      setIsDirty(false);
      setLastSavedAt(new Date().toTimeString().slice(0, 5));
      if (!silent) {
        setSaveFlash(true);
        window.setTimeout(() => setSaveFlash(false), 1400);
      }
    }
  };

  // Global Ctrl+S / Cmd+S shortcut inside IDE
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave(false);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        if (document.activeElement === textareaRef.current) {
          e.preventDefault();
          setShowFind(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProject?.id, storageKey]);

  const updateActiveFileContent = (nextContent: string) => {
    if (!activeProject || !activeFile) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id !== activeProject.id
          ? p
          : {
              ...p,
              files: p.files.map((f) =>
                f.id === activeFile.id ? { ...f, content: nextContent } : f
              ),
              updatedAt: new Date().toISOString(),
            }
      )
    );
    setIsDirty(true);
  };

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = ta.scrollTop;
      highlightRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const updateCursorMetrics = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    const before = ta.value.slice(0, ta.selectionStart);
    const split = before.split('\n');
    setCursorPos({ line: split.length, col: split[split.length - 1].length + 1 });
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = e.currentTarget;
    const value = ta.value;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;

    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        if (value.slice(lineStart, lineStart + 2) === '  ') {
          const next = value.slice(0, lineStart) + value.slice(lineStart + 2);
          updateActiveFileContent(next);
          window.requestAnimationFrame(() => {
            ta.selectionStart = Math.max(lineStart, start - 2);
            ta.selectionEnd = Math.max(lineStart, end - 2);
            updateCursorMetrics();
          });
        }
      } else {
        const next = value.slice(0, start) + '  ' + value.slice(end);
        updateActiveFileContent(next);
        window.requestAnimationFrame(() => {
          ta.selectionStart = ta.selectionEnd = start + 2;
          updateCursorMetrics();
        });
      }
    } else if (e.key === 'Enter') {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const currentLine = value.slice(lineStart, start);
      const indentMatch = currentLine.match(/^(\s*)/);
      const baseIndent = indentMatch ? indentMatch[1] : '';
      const trimmedEnd = currentLine.trimEnd();
      const extraIndent =
        trimmedEnd.endsWith('{') || trimmedEnd.endsWith(':') ? '  ' : '';
      if (baseIndent || extraIndent) {
        e.preventDefault();
        const insert = '\n' + baseIndent + extraIndent;
        const next = value.slice(0, start) + insert + value.slice(end);
        updateActiveFileContent(next);
        window.requestAnimationFrame(() => {
          ta.selectionStart = ta.selectionEnd = start + insert.length;
          updateCursorMetrics();
          syncScroll();
        });
      }
    }
  };

  const handleFindNext = () => {
    const ta = textareaRef.current;
    if (!ta || !findQuery) return;
    const lower = ta.value.toLowerCase();
    const q = findQuery.toLowerCase();
    let idx = lower.indexOf(q, ta.selectionEnd);
    if (idx === -1) idx = lower.indexOf(q, 0);
    if (idx !== -1) {
      ta.focus();
      ta.setSelectionRange(idx, idx + findQuery.length);
      updateCursorMetrics();
    }
  };

  const handleOpenFile = (fileId: string) => {
    if (!activeProject) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id !== activeProject.id
          ? p
          : {
              ...p,
              activeFileId: fileId,
              openTabIds: p.openTabIds.includes(fileId)
                ? p.openTabIds
                : [...p.openTabIds, fileId],
            }
      )
    );
  };

  const handleCloseTab = (fileId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeProject || activeProject.openTabIds.length <= 1) return;
    const nextTabs = activeProject.openTabIds.filter((id) => id !== fileId);
    const nextActive =
      activeProject.activeFileId === fileId ? nextTabs[nextTabs.length - 1] : activeProject.activeFileId;
    setProjects((prev) =>
      prev.map((p) =>
        p.id !== activeProject.id
          ? p
          : { ...p, openTabIds: nextTabs, activeFileId: nextActive }
      )
    );
  };

  const handleCreateFile = () => {
    if (!activeProject) return;
    const clean = newFileName.trim().replace(/[\\/]/g, '');
    if (!clean) return;
    if (activeProject.files.some((f) => f.name.toLowerCase() === clean.toLowerCase())) {
      setShowNewFileInput(false);
      setNewFileName('');
      return;
    }
    const newFile: IdeFile = { id: makeId('f'), name: clean.slice(0, 60), content: '' };
    setProjects((prev) => {
      const next = prev.map((p) =>
        p.id !== activeProject.id
          ? p
          : {
              ...p,
              files: [...p.files, newFile],
              activeFileId: newFile.id,
              openTabIds: [...p.openTabIds, newFile.id],
              updatedAt: new Date().toISOString(),
            }
      );
      saveProjects(storageKey, next);
      return next;
    });
    setNewFileName('');
    setShowNewFileInput(false);
    setIsDirty(false);
  };

  const handleCommitRenameFile = () => {
    if (!activeProject || !renamingFileId) return;
    const clean = renameFileValue.trim().replace(/[\\/]/g, '').slice(0, 60);
    if (clean) {
      setProjects((prev) => {
        const next = prev.map((p) =>
          p.id !== activeProject.id
            ? p
            : {
                ...p,
                files: p.files.map((f) =>
                  f.id === renamingFileId ? { ...f, name: clean } : f
                ),
                updatedAt: new Date().toISOString(),
              }
        );
        saveProjects(storageKey, next);
        return next;
      });
    }
    setRenamingFileId(null);
    setRenameFileValue('');
  };

  const handleDeleteFile = (fileId: string) => {
    if (!activeProject || activeProject.files.length <= 1) return;
    setProjects((prev) => {
      const next = prev.map((p) => {
        if (p.id !== activeProject.id) return p;
        const remaining = p.files.filter((f) => f.id !== fileId);
        const nextTabs = p.openTabIds.filter((id) => id !== fileId);
        const nextActive =
          p.activeFileId === fileId ? remaining[0].id : p.activeFileId;
        return {
          ...p,
          files: remaining,
          activeFileId: nextActive,
          openTabIds: nextTabs.length > 0 ? nextTabs : [remaining[0].id],
          updatedAt: new Date().toISOString(),
        };
      });
      saveProjects(storageKey, next);
      return next;
    });
  };

  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newProjName.trim() || `game-${projects.length + 1}`;
    const created = createEmptyProject(cleanName, newProjLang);
    setProjects((prev) => {
      const next = [created, ...prev];
      saveProjects(storageKey, next);
      return next;
    });
    setActiveProjectId(created.id);
    setNewProjName('');
    setShowNewProjectModal(false);
    setPreviewSrcDoc('');
    setConsoleLogs([]);
    setIsDirty(false);
  };

  const handleDeleteProject = () => {
    if (!activeProject) return;
    setProjects((prev) => {
      const remaining = prev.filter((p) => p.id !== activeProject.id);
      const next =
        remaining.length > 0 ? remaining : [createEmptyProject('my-game', 'html_js')];
      saveProjects(storageKey, next);
      setActiveProjectId(next[0].id);
      return next;
    });
    setConfirmDeleteProj(false);
    setPreviewSrcDoc('');
    setConsoleLogs([]);
    setIsDirty(false);
  };

  const handleRunPreview = () => {
    if (!canLivePreview) return;
    handleSave(true);
    setConsoleLogs([]);
    setPreviewSrcDoc(buildPreviewSrcDoc(bundled.code));
    setPreviewKey((k) => k + 1);
    setShowPreview(true);
    setMobilePane('preview');
  };

  const handleDownloadActiveFile = () => {
    if (!activeFile) return;
    downloadTextFile(activeFile.name, activeFile.content);
  };

  const handleDownloadBundled = () => {
    if (!activeProject) return;
    handleSave(true);
    const filename = `${safeFileSlug(activeProject.name)}${bundled.extension}`;
    downloadTextFile(filename, bundled.code);
  };

  const handleSendToStore = () => {
    if (!activeProject) return;
    handleSave(true);
    onPublishToStore({
      title: activeProject.name,
      language: activeProject.language,
      sourceCode: bundled.code.slice(0, MAX_STORE_CODE_CHARS),
    });
  };

  if (!activeProject || !activeFile) return null;

  const isOverStoreLimit = bundled.code.length > MAX_STORE_CODE_CHARS;

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#1e1e1e] text-[#d4d4d4] flex flex-col overflow-hidden'
          : 'rounded-2xl border border-[#2d2d2d] bg-[#1e1e1e] text-[#d4d4d4] overflow-hidden flex flex-col shadow-xl'
      }
      dir="ltr"
    >
      {/* === TOP WORKBENCH BAR === */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#252526] border-b border-[#333333]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="flex items-center gap-1.5 text-emerald-400 font-bold text-xs shrink-0">
            <Code2 className="w-4 h-4" />
            <span className="hidden sm:inline">{isEn ? 'Code Studio' : 'محرر الألعاب'}</span>
          </div>

          <select
            value={activeProject.id}
            onChange={(e) => {
              handleSave(true);
              setActiveProjectId(e.target.value);
              setConsoleLogs([]);
              setPreviewSrcDoc('');
            }}
            className="h-8 px-2 rounded-md bg-[#3c3c3c] border border-[#4a4a4a] text-xs font-semibold text-white focus:outline-none focus:border-emerald-500 max-w-[160px] cursor-pointer"
            aria-label="Project selector"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({getDevGameLanguageMeta(p.language).shortLabel})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowNewProjectModal(true)}
            className="h-8 px-2.5 rounded-md bg-[#323233] hover:bg-[#3e3e40] border border-[#454545] text-[11px] font-bold text-zinc-100 flex items-center gap-1 cursor-pointer"
            title={isEn ? 'New Project' : 'مشروع جديد'}
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{isEn ? 'New' : 'جديد'}</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmDeleteProj(true)}
            className="h-8 w-8 rounded-md hover:bg-red-500/20 text-zinc-400 hover:text-red-400 flex items-center justify-center cursor-pointer"
            title={isEn ? 'Delete Project' : 'حذف المشروع'}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Save */}
          <button
            type="button"
            onClick={() => handleSave(false)}
            className={`h-8 px-2.5 rounded-md text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer ${
              saveFlash
                ? 'bg-emerald-600 text-white'
                : isDirty
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
                : 'bg-[#323233] hover:bg-[#3e3e40] text-zinc-200 border border-[#454545]'
            }`}
            title="Ctrl+S"
          >
            {saveFlash ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
            <span>
              {saveFlash
                ? isEn
                  ? 'Saved'
                  : 'تم الحفظ'
                : isEn
                ? 'Save'
                : 'حفظ'}
            </span>
          </button>

          {/* Download Bundled Game */}
          <button
            type="button"
            onClick={handleDownloadBundled}
            className="h-8 px-2.5 rounded-md bg-[#323233] hover:bg-[#3e3e40] border border-[#454545] text-[11px] font-bold text-zinc-100 flex items-center gap-1 cursor-pointer"
            title={
              bundled.isHtmlBundle
                ? isEn
                  ? 'Download bundled playable .html'
                  : 'تحميل اللعبة كملف HTML واحد'
                : isEn
                ? 'Download code file'
                : 'تحميل ملف الكود'
            }
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {bundled.isHtmlBundle
                ? isEn
                  ? 'Download .html'
                  : 'تحميل'
                : isEn
                ? `Download ${bundled.extension}`
                : 'تحميل'}
            </span>
          </button>

          {/* Run Preview (Web) */}
          {canLivePreview && (
            <button
              type="button"
              onClick={handleRunPreview}
              className="h-8 px-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>{isEn ? 'Run' : 'تشغيل'}</span>
            </button>
          )}

          {/* Publish to Dev Games Store */}
          <button
            type="button"
            onClick={handleSendToStore}
            className="h-8 px-3 rounded-md bg-[#0e639c] hover:bg-[#1177bb] text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">
              {isEn ? 'Publish to Store' : 'نشر في السوق'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setShowExplorer((v) => !v)}
            className={`h-8 w-8 rounded-md flex items-center justify-center cursor-pointer ${
              showExplorer ? 'bg-[#37373d] text-white' : 'text-zinc-400 hover:bg-[#323233]'
            }`}
            title="Toggle Explorer"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          {canLivePreview && (
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className={`hidden lg:flex h-8 w-8 rounded-md items-center justify-center cursor-pointer ${
                showPreview ? 'bg-[#37373d] text-white' : 'text-zinc-400 hover:bg-[#323233]'
              }`}
              title="Toggle Preview"
            >
              <PanelRight className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowConsole((v) => !v)}
            className={`h-8 w-8 rounded-md flex items-center justify-center cursor-pointer ${
              showConsole ? 'bg-[#37373d] text-emerald-400' : 'text-zinc-400 hover:bg-[#323233]'
            }`}
            title="Toggle Console"
          >
            <Terminal className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="h-8 w-8 rounded-md text-zinc-400 hover:text-white hover:bg-[#323233] flex items-center justify-center cursor-pointer"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Pane Switcher */}
      {canLivePreview && (
        <div className="flex lg:hidden bg-[#252526] border-b border-[#333333] px-2 py-1 gap-1">
          <button
            type="button"
            onClick={() => setMobilePane('editor')}
            className={`flex-1 py-1.5 rounded text-xs font-bold cursor-pointer ${
              mobilePane === 'editor'
                ? 'bg-[#1e1e1e] text-white border border-[#454545]'
                : 'text-zinc-400'
            }`}
          >
            {isEn ? 'Editor' : 'المحرر'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (!previewSrcDoc) {
                setPreviewSrcDoc(buildPreviewSrcDoc(bundled.code));
                setPreviewKey((k) => k + 1);
              }
              setMobilePane('preview');
            }}
            className={`flex-1 py-1.5 rounded text-xs font-bold cursor-pointer ${
              mobilePane === 'preview'
                ? 'bg-[#1e1e1e] text-emerald-400 border border-[#454545]'
                : 'text-zinc-400'
            }`}
          >
            {isEn ? 'Live Preview' : 'معاينة حية'}
          </button>
        </div>
      )}

      {/* === MAIN WORKBENCH BODY === */}
      <div
        className={`flex flex-1 min-h-0 ${
          isFullscreen ? 'h-[calc(100dvh-76px)]' : 'h-[540px] sm:h-[600px]'
        }`}
      >
        {/* Explorer Sidebar */}
        {showExplorer && (
          <aside className="w-44 sm:w-52 shrink-0 bg-[#252526] border-r border-[#333333] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-3 py-2 text-[10px] font-bold tracking-wider text-zinc-400 uppercase border-b border-[#2d2d2d]">
              <span className="flex items-center gap-1">
                <FolderOpen className="w-3.5 h-3.5" />
                <span>EXPLORER</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowNewFileInput((v) => !v);
                  setNewFileName('');
                }}
                className="p-0.5 rounded hover:bg-[#3c3c3c] text-zinc-300 cursor-pointer"
                title={isEn ? 'New File' : 'ملف جديد'}
              >
                <FilePlus2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="px-2 py-1.5 flex items-center gap-1 text-[11px] font-bold text-zinc-200 border-b border-[#2d2d2d]">
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span className="truncate">{activeProject.name}</span>
            </div>

            {showNewFileInput && (
              <div className="p-2 border-b border-[#333333] bg-[#1e1e1e]">
                <input
                  type="text"
                  autoFocus
                  value={newFileName}
                  onChange={(e) => setNewFileName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleCreateFile();
                    if (e.key === 'Escape') setShowNewFileInput(false);
                  }}
                  placeholder="script.js"
                  className="w-full px-2 py-1 rounded bg-[#2d2d2d] border border-[#0e639c] text-xs text-white focus:outline-none"
                />
              </div>
            )}

            <div className="flex-1 overflow-y-auto py-1">
              {activeProject.files.map((file) => {
                const badge = getFileBadge(file.name);
                const isActive = file.id === activeFile.id;
                const isRenaming = renamingFileId === file.id;

                return (
                  <div
                    key={file.id}
                    onClick={() => !isRenaming && handleOpenFile(file.id)}
                    className={`group flex items-center justify-between gap-1 px-2.5 py-1.5 text-xs cursor-pointer ${
                      isActive
                        ? 'bg-[#37373d] text-white'
                        : 'text-zinc-300 hover:bg-[#2a2d2e]'
                    }`}
                  >
                    {isRenaming ? (
                      <input
                        type="text"
                        autoFocus
                        value={renameFileValue}
                        onChange={(e) => setRenameFileValue(e.target.value)}
                        onBlur={handleCommitRenameFile}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCommitRenameFile();
                          if (e.key === 'Escape') setRenamingFileId(null);
                        }}
                        className="w-full px-1.5 py-0.5 rounded bg-[#1e1e1e] border border-[#0e639c] text-xs text-white focus:outline-none"
                      />
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`font-mono text-[9px] font-bold w-6 shrink-0 ${badge.colorClass}`}>
                            {badge.label}
                          </span>
                          <span className="truncate">{file.name}</span>
                        </div>
                        <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRenamingFileId(file.id);
                              setRenameFileValue(file.name);
                            }}
                            className="p-0.5 rounded hover:bg-[#4a4a4a] text-zinc-400 hover:text-white cursor-pointer"
                            title="Rename"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          {activeProject.files.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteFile(file.id);
                              }}
                              className="p-0.5 rounded hover:bg-red-500/30 text-zinc-400 hover:text-red-400 cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-2 border-t border-[#333333]">
              <button
                type="button"
                onClick={handleDownloadActiveFile}
                className="w-full py-1.5 px-2 rounded bg-[#323233] hover:bg-[#3e3e40] text-[10px] font-bold text-zinc-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <FileCode2 className="w-3 h-3" />
                <span className="truncate">{activeFile.name}</span>
              </button>
            </div>
          </aside>
        )}

        {/* Editor Column */}
        <div
          className={`${
            canLivePreview && mobilePane === 'preview' ? 'hidden lg:flex' : 'flex'
          } flex-1 min-w-0 flex-col bg-[#1e1e1e]`}
        >
          {/* Open Tabs Bar */}
          <div className="flex items-center justify-between bg-[#252526] border-b border-[#333333] overflow-x-auto">
            <div className="flex items-center min-w-0">
              {activeProject.openTabIds.map((tabId) => {
                const f = activeProject.files.find((x) => x.id === tabId);
                if (!f) return null;
                const badge = getFileBadge(f.name);
                const isActive = f.id === activeFile.id;
                return (
                  <div
                    key={f.id}
                    onClick={() => handleOpenFile(f.id)}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs border-r border-[#333333] cursor-pointer shrink-0 ${
                      isActive
                        ? 'bg-[#1e1e1e] text-white border-t-2 border-t-emerald-500'
                        : 'bg-[#2d2d2d] text-zinc-400 hover:bg-[#2a2a2a]'
                    }`}
                  >
                    <span className={`font-mono text-[9px] font-bold ${badge.colorClass}`}>
                      {badge.label}
                    </span>
                    <span>{f.name}</span>
                    {isDirty && isActive && (
                      <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" />
                    )}
                    {activeProject.openTabIds.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => handleCloseTab(f.id, e)}
                        className="p-0.5 rounded hover:bg-[#454545] text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-1 px-2 shrink-0">
              <button
                type="button"
                onClick={() => setShowFind((v) => !v)}
                className="p-1 rounded text-zinc-400 hover:text-white hover:bg-[#37373d] cursor-pointer"
                title="Find (Ctrl+F)"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setWordWrap((v) => !v)}
                className={`p-1 rounded cursor-pointer ${
                  wordWrap ? 'bg-[#37373d] text-emerald-400' : 'text-zinc-400 hover:text-white hover:bg-[#37373d]'
                }`}
                title="Toggle Word Wrap"
              >
                <WrapText className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.max(11, s - 1))}
                className="px-1.5 py-0.5 rounded text-[11px] font-mono text-zinc-400 hover:text-white hover:bg-[#37373d] cursor-pointer"
                title="Decrease font"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setFontSize((s) => Math.min(20, s + 1))}
                className="px-1.5 py-0.5 rounded text-[11px] font-mono text-zinc-400 hover:text-white hover:bg-[#37373d] cursor-pointer"
                title="Increase font"
              >
                A+
              </button>
            </div>
          </div>

          {/* Inline Find Bar */}
          {showFind && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-[#252526] border-b border-[#333333]">
              <Search className="w-3.5 h-3.5 text-zinc-400" />
              <input
                type="text"
                autoFocus
                value={findQuery}
                onChange={(e) => setFindQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleFindNext();
                  if (e.key === 'Escape') setShowFind(false);
                }}
                placeholder={isEn ? 'Find in file...' : 'بحث داخل الملف...'}
                className="flex-1 bg-[#3c3c3c] border border-[#4f4f4f] rounded px-2 py-1 text-xs text-white focus:outline-none focus:border-[#0e639c]"
              />
              <span className="font-mono-num text-[11px] text-zinc-400">
                {findMatchCount}
              </span>
              <button
                type="button"
                onClick={handleFindNext}
                className="px-2 py-1 rounded bg-[#0e639c] text-white text-[11px] font-bold cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowFind(false)}
                className="p-1 text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Line Numbers + Syntax Overlay + Textarea */}
          <div className="relative flex-1 min-h-0 flex overflow-hidden font-mono" style={{ fontSize: `${fontSize}px` }}>
            <div
              ref={gutterRef}
              aria-hidden="true"
              className="w-11 shrink-0 py-3 pr-2.5 text-right select-none overflow-hidden bg-[#1e1e1e] text-[#6e7681] border-r border-[#2d2d2d]"
            >
              {lines.map((_, i) => (
                <div
                  key={i}
                  className={`leading-[1.6] ${
                    i + 1 === cursorPos.line ? 'text-white font-semibold' : ''
                  }`}
                >
                  {i + 1}
                </div>
              ))}
            </div>

            <div className="relative flex-1 min-w-0 overflow-hidden">
              <pre
                ref={highlightRef}
                aria-hidden="true"
                className={`absolute inset-0 m-0 py-3 px-3 pointer-events-none overflow-hidden text-[#d4d4d4] font-mono ${
                  wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
                }`}
                style={{ fontSize: `${fontSize}px`, tabSize: 2 }}
              >
                {highlightedLines}
              </pre>
              <textarea
                ref={textareaRef}
                value={activeFile.content}
                onChange={(e) => {
                  updateActiveFileContent(e.target.value);
                  updateCursorMetrics();
                }}
                onScroll={syncScroll}
                onClick={updateCursorMetrics}
                onKeyUp={updateCursorMetrics}
                onKeyDown={handleEditorKeyDown}
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                autoCorrect="off"
                placeholder={
                  isEn
                    ? `// Write your ${activeFile.name} code here...`
                    : `// اكتب كود ${activeFile.name} هنا...`
                }
                className={`relative w-full h-full m-0 py-3 px-3 bg-transparent text-transparent caret-white resize-none focus:outline-none overflow-auto font-mono selection:bg-[#264f78]/80 placeholder:text-[#555555] ${
                  wordWrap ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
                }`}
                style={{ fontSize: `${fontSize}px`, lineHeight: '1.6', tabSize: 2 }}
              />
            </div>
          </div>

          {/* Integrated Console Drawer */}
          {showConsole && (
            <div className="h-36 shrink-0 border-t border-[#333333] bg-[#181818] flex flex-col">
              <div className="flex items-center justify-between px-3 py-1 bg-[#252526] border-b border-[#333333] text-[11px] font-bold">
                <span className="flex items-center gap-1.5 text-zinc-200">
                  <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                  <span>CONSOLE ({consoleLogs.length})</span>
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConsoleLogs([])}
                    className="text-[10px] text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {isEn ? 'Clear' : 'مسح'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowConsole(false)}
                    className="text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-1.5 font-mono text-[11px] space-y-1">
                {consoleLogs.length === 0 ? (
                  <p className="text-zinc-500">
                    {isEn
                      ? 'Console output from your preview will appear here.'
                      : 'مخرجات console وأخطاء التشغيل ستظهر هنا.'}
                  </p>
                ) : (
                  consoleLogs.map((entry) => (
                    <div
                      key={entry.id}
                      className={`flex items-start gap-2 ${
                        entry.level === 'error'
                          ? 'text-red-400'
                          : entry.level === 'warn'
                          ? 'text-amber-300'
                          : entry.level === 'info'
                          ? 'text-sky-300'
                          : 'text-zinc-200'
                      }`}
                    >
                      <span className="text-zinc-500 shrink-0">{entry.time}</span>
                      <span className="whitespace-pre-wrap break-all">{entry.text}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Sandboxed Live Preview Split Pane */}
        {canLivePreview && (showPreview || mobilePane === 'preview') && (
          <div
            className={`${
              mobilePane === 'preview' ? 'flex w-full lg:w-[42%]' : 'hidden lg:flex lg:w-[42%]'
            } shrink-0 border-l border-[#333333] bg-[#09090b] flex-col`}
          >
            <div className="flex items-center justify-between px-3 py-1.5 bg-[#252526] border-b border-[#333333] text-[11px] font-bold">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Play className="w-3 h-3 fill-current" />
                <span>{isEn ? 'Live Sandbox Preview' : 'معاينة حية معزولة'}</span>
              </span>
              <button
                type="button"
                onClick={handleRunPreview}
                className="flex items-center gap-1 text-[11px] text-zinc-300 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{isEn ? 'Reload' : 'تحديث'}</span>
              </button>
            </div>
            <iframe
              ref={iframeRef}
              key={previewKey}
              title="Game Code Studio Live Preview"
              sandbox="allow-scripts"
              referrerPolicy="no-referrer"
              srcDoc={previewSrcDoc || buildPreviewSrcDoc('')}
              className="w-full flex-1 border-0 bg-[#09090b]"
            />
          </div>
        )}
      </div>

      {/* === VS CODE STATUS BAR === */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1 bg-[#007acc] text-white text-[11px] font-mono">
        <div className="flex items-center gap-3">
          <span className="font-bold">{langMeta.shortLabel}</span>
          <span>
            {isDirty
              ? isEn
                ? '● Unsaved'
                : '● غير محفوظ'
              : lastSavedAt
              ? `${isEn ? 'Saved' : 'محفوظ'} ${lastSavedAt}`
              : isEn
              ? 'Ready'
              : 'جاهز'}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className={isOverStoreLimit ? 'text-amber-200 font-bold' : ''}>
            {bundled.code.length.toLocaleString()} / {MAX_STORE_CODE_CHARS.toLocaleString()}
          </span>
          <span>
            Ln {cursorPos.line}, Col {cursorPos.col}
          </span>
          <span className="hidden sm:inline">Spaces: 2</span>
          <span className="hidden sm:inline">UTF-8</span>
        </div>
      </div>

      {/* === NEW PROJECT MODAL === */}
      {showNewProjectModal && (
        <div className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateProject}
            className="w-full max-w-sm rounded-2xl border border-[#333333] bg-[#252526] p-5 space-y-4 text-white shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold">
                {isEn ? 'New Game Project' : 'مشروع لعبة جديد'}
              </h3>
              <button
                type="button"
                onClick={() => setShowNewProjectModal(false)}
                className="text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-xs text-zinc-300">
                {isEn ? 'Project Name' : 'اسم المشروع'}
              </span>
              <input
                type="text"
                autoFocus
                maxLength={80}
                value={newProjName}
                onChange={(e) => setNewProjName(e.target.value)}
                placeholder="space-runner"
                className="w-full h-9 px-3 rounded-lg bg-[#1e1e1e] border border-[#454545] text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs text-zinc-300">
                {isEn ? 'Programming Language' : 'لغة البرمجة'}
              </span>
              <select
                value={newProjLang}
                onChange={(e) => setNewProjLang(e.target.value as DevGameLanguage)}
                className="w-full h-9 px-3 rounded-lg bg-[#1e1e1e] border border-[#454545] text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
              >
                {DEV_GAME_LANGUAGES.map((meta) => (
                  <option key={meta.id} value={meta.id}>
                    {isEn ? meta.en : meta.ar}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowNewProjectModal(false)}
                className="h-9 px-3 rounded-lg border border-[#454545] text-xs font-bold text-zinc-300 cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="submit"
                className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
              >
                {isEn ? 'Create Empty Project' : 'إنشاء مشروع فارغ'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* === DELETE PROJECT CONFIRM === */}
      {confirmDeleteProj && (
        <div className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl border border-[#333333] bg-[#252526] p-5 space-y-4 text-white shadow-2xl">
            <h3 className="text-sm font-bold">
              {isEn ? 'Delete Project?' : 'حذف المشروع؟'}
            </h3>
            <p className="text-xs text-zinc-300">
              {isEn
                ? `Delete "${activeProject.name}" and all its local files?`
                : `هل تريد حذف "${activeProject.name}" وجميع ملفاته المحفوظة محلياً؟`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteProj(false)}
                className="h-9 px-3 rounded-lg border border-[#454545] text-xs font-bold text-zinc-300 cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={handleDeleteProject}
                className="h-9 px-4 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-bold text-white cursor-pointer"
              >
                {isEn ? 'Delete' : 'حذف'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
