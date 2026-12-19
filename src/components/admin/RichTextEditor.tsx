'use client';

import { useEffect, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import CharacterCount from '@tiptap/extension-character-count';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  BookOpen,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline as UnderlineIcon,
  Undo2,
  Unlink,
  X,
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  onStatsChange?: (stats: { words: number; characters: number }) => void;
  placeholder?: string;
}

function ToolbarButton({
  active = false,
  disabled = false,
  title,
  onClick,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => {
        // Keep focus inside the editor when clicking toolbar buttons
        e.preventDefault();
      }}
      onClick={onClick}
      className={`inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-semibold transition-colors ${
        active
          ? 'bg-primary text-white shadow-xs'
          : 'text-gray-700 hover:bg-gray-100 hover:text-primary'
      } disabled:cursor-not-allowed disabled:opacity-35`}
    >
      {children}
    </button>
  );
}

function Divider() {
  return <span className="mx-1 h-5 w-px shrink-0 bg-gray-200" aria-hidden="true" />;
}

export default function RichTextEditor({
  value,
  onChange,
  onStatsChange,
  placeholder = 'Mulai menulis isi berita di sini... Gunakan Italic (Ctrl+I) untuk istilah asing atau daerah sesuai kaidah KBBI / EYD V.',
}: RichTextEditorProps) {
  const [showKbbiGuide, setShowKbbiGuide] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkError, setLinkError] = useState('');

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: 'https',
          HTMLAttributes: {
            rel: 'noopener noreferrer',
            target: '_blank',
          },
        },
        underline: {},
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Placeholder.configure({
        placeholder,
      }),
      CharacterCount,
    ],
    content: value,
    editorProps: {
      attributes: {
        class: 'news-prose min-h-[420px] px-6 py-6 sm:px-10 sm:py-8 focus:outline-none',
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      onChange(html);
      if (onStatsChange) {
        onStatsChange({
          words: ed.storage.characterCount?.words?.() ?? 0,
          characters: ed.storage.characterCount?.characters?.() ?? 0,
        });
      }
    },
  });

  // Sync external value changes (e.g. when edit page loads article asynchronously)
  useEffect(() => {
    if (!editor) return;
    if (value !== editor.getHTML()) {
      editor.commands.setContent(value || '', { emitUpdate: false });
      if (onStatsChange) {
        onStatsChange({
          words: editor.storage.characterCount?.words?.() ?? 0,
          characters: editor.storage.characterCount?.characters?.() ?? 0,
        });
      }
    }
  }, [editor, value, onStatsChange]);

  const openLinkEditor = () => {
    if (!editor) return;
    const prev = editor.getAttributes('link').href || '';
    setLinkUrl(prev);
    setLinkError('');
    setShowLinkInput(true);
  };

  const applyLink = () => {
    if (!editor) return;
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      setShowLinkInput(false);
      setLinkError('');
      return;
    }
    const normalized = /^https?:\/\//i.test(trimmed) || /^mailto:/i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    try {
      const parsed = new URL(normalized);
      if (!['http:', 'https:', 'mailto:'].includes(parsed.protocol)) {
        setLinkError('Tautan harus diawali https:// atau http://');
        return;
      }
      editor.chain().focus().extendMarkRange('link').setLink({ href: parsed.toString() }).run();
      setShowLinkInput(false);
      setLinkError('');
    } catch {
      setLinkError('Format tautan tidak valid.');
    }
  };

  const wordsCount = editor?.storage.characterCount?.words?.() ?? 0;
  const charsCount = editor?.storage.characterCount?.characters?.() ?? 0;

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
      {/* Pinned Google Docs / Word-style Formatting Toolbar (never overlaps editor canvas) */}
      <div className="shrink-0 border-b border-gray-200 bg-gray-50 px-3 py-2">
        <div className="flex flex-wrap items-center gap-0.5">
          {/* Undo / Redo */}
          <ToolbarButton
            title="Urungkan (Ctrl+Z)"
            disabled={!editor?.can().undo()}
            onClick={() => editor?.chain().focus().undo().run()}
          >
            <Undo2 size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Ulangi (Ctrl+Y)"
            disabled={!editor?.can().redo()}
            onClick={() => editor?.chain().focus().redo().run()}
          >
            <Redo2 size={15} />
          </ToolbarButton>

          <Divider />

          {/* Text Hierarchy */}
          <ToolbarButton
            title="Paragraf Normal"
            active={Boolean(editor?.isActive('paragraph'))}
            onClick={() => editor?.chain().focus().setParagraph().run()}
          >
            <Pilcrow size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Subjudul Besar (Heading 2)"
            active={Boolean(editor?.isActive('heading', { level: 2 }))}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
          >
            <Heading2 size={16} />
          </ToolbarButton>
          <ToolbarButton
            title="Subjudul Kecil (Heading 3)"
            active={Boolean(editor?.isActive('heading', { level: 3 }))}
            onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}
          >
            <Heading3 size={16} />
          </ToolbarButton>

          <Divider />

          {/* Inline Styling (EYD V / KBBI) */}
          <ToolbarButton
            title="Cetak Tebal / Bold (Ctrl+B)"
            active={Boolean(editor?.isActive('bold'))}
            onClick={() => editor?.chain().focus().toggleBold().run()}
          >
            <Bold size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Cetak Miring / Italic (Ctrl+I)"
            active={Boolean(editor?.isActive('italic'))}
            onClick={() => editor?.chain().focus().toggleItalic().run()}
          >
            <Italic size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Garis Bawah / Underline (Ctrl+U)"
            active={Boolean(editor?.isActive('underline'))}
            onClick={() => editor?.chain().focus().toggleUnderline().run()}
          >
            <UnderlineIcon size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Coret / Strikethrough"
            active={Boolean(editor?.isActive('strike'))}
            onClick={() => editor?.chain().focus().toggleStrike().run()}
          >
            <Strikethrough size={15} />
          </ToolbarButton>

          <Divider />

          {/* Alignment */}
          <ToolbarButton
            title="Rata Kiri"
            active={Boolean(editor?.isActive({ textAlign: 'left' }))}
            onClick={() => editor?.chain().focus().setTextAlign('left').run()}
          >
            <AlignLeft size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Rata Tengah"
            active={Boolean(editor?.isActive({ textAlign: 'center' }))}
            onClick={() => editor?.chain().focus().setTextAlign('center').run()}
          >
            <AlignCenter size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Rata Kanan"
            active={Boolean(editor?.isActive({ textAlign: 'right' }))}
            onClick={() => editor?.chain().focus().setTextAlign('right').run()}
          >
            <AlignRight size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Rata Kanan-Kiri (Justify)"
            active={Boolean(editor?.isActive({ textAlign: 'justify' }))}
            onClick={() => editor?.chain().focus().setTextAlign('justify').run()}
          >
            <AlignJustify size={15} />
          </ToolbarButton>

          <Divider />

          {/* Lists, Blockquote, Divider */}
          <ToolbarButton
            title="Daftar Butir (Bullet List)"
            active={Boolean(editor?.isActive('bulletList'))}
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
          >
            <List size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Daftar Bernomor (1, 2, 3)"
            active={Boolean(editor?.isActive('orderedList'))}
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          >
            <ListOrdered size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Kutipan Langsung (Blockquote)"
            active={Boolean(editor?.isActive('blockquote'))}
            onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          >
            <Quote size={15} />
          </ToolbarButton>
          <ToolbarButton
            title="Garis Pemisah"
            onClick={() => editor?.chain().focus().setHorizontalRule().run()}
          >
            <Minus size={15} />
          </ToolbarButton>

          <Divider />

          {/* Link & Clear Formatting */}
          <ToolbarButton
            title="Sisipkan / Edit Tautan"
            active={Boolean(editor?.isActive('link')) || showLinkInput}
            onClick={openLinkEditor}
          >
            <Link2 size={15} />
          </ToolbarButton>
          {editor?.isActive('link') && (
            <ToolbarButton
              title="Hapus Tautan"
              onClick={() => editor.chain().focus().unsetLink().run()}
            >
              <Unlink size={15} />
            </ToolbarButton>
          )}
          <ToolbarButton
            title="Bersihkan Format Teks Terpilih"
            onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
          >
            <RemoveFormatting size={15} />
          </ToolbarButton>

          {/* KBBI / EYD V Quick Guide Toggle */}
          <div className="ml-auto pl-2">
            <button
              type="button"
              onClick={() => setShowKbbiGuide((prev) => !prev)}
              className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors ${
                showKbbiGuide
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-gray-200 bg-white text-gray-600 hover:border-primary/40 hover:text-primary'
              }`}
            >
              <BookOpen size={14} />
              <span className="hidden sm:inline">Panduan KBBI / EYD V</span>
            </button>
          </div>
        </div>

        {/* Inline Link Input Bar */}
        {showLinkInput && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-primary/20 bg-white p-2.5">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => {
                setLinkUrl(e.target.value);
                setLinkError('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  applyLink();
                } else if (e.key === 'Escape') {
                  setShowLinkInput(false);
                }
              }}
              placeholder="https://contoh.com/tautan"
              className="min-w-[220px] flex-1 rounded-md border border-gray-300 px-3 py-1.5 text-xs focus:border-primary focus:outline-none"
              autoFocus
            />
            <button
              type="button"
              onClick={applyLink}
              className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary/90"
            >
              Terapkan Tautan
            </button>
            <button
              type="button"
              onClick={() => {
                setShowLinkInput(false);
                setLinkError('');
              }}
              className="rounded-md p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              aria-label="Tutup input tautan"
            >
              <X size={14} />
            </button>
            {linkError && <p className="w-full text-[11px] font-medium text-red-600">{linkError}</p>}
          </div>
        )}

        {/* Collapsible KBBI / EYD V Writing Guide */}
        {showKbbiGuide && (
          <div className="mt-2 rounded-lg border border-primary/15 bg-cream p-3.5 text-xs leading-5 text-secondary">
            <div className="mb-1.5 flex items-center justify-between">
              <p className="font-bold text-primary">Panduan Ringkas Penulisan Berita (EYD V / KBBI)</p>
              <button
                type="button"
                onClick={() => setShowKbbiGuide(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={14} />
              </button>
            </div>
            <ul className="grid list-disc grid-cols-1 gap-1.5 pl-4 sm:grid-cols-2">
              <li>
                <strong>Huruf Miring (<em>Italic</em>, Ctrl+I):</strong> Wajib untuk istilah bahasa asing atau bahasa daerah (contoh: <em>check-in</em>, <em>welcome drink</em>, <em>ballroom</em>, <em>marandang</em>) serta judul buku/media.
              </li>
              <li>
                <strong>Huruf Tebal (Bold, Ctrl+B):</strong> Untuk menegaskan bagian karangan, subjudul, atau poin penting (hindari penggunaan berlebihan di seluruh paragraf).
              </li>
              <li>
                <strong>Kata Depan vs Imbuhan &ldquo;di&rdquo;:</strong> Dipisah untuk tempat (<em>di Padang</em>, <em>di kamar</em>); disambung untuk kata kerja pasif (<em>disediakan</em>, <em>dilengkapi</em>).
              </li>
              <li>
                <strong>Perincian &amp; Kutipan:</strong> Gunakan Daftar Bernomor / Butir untuk rincian fasilitas, dan blok Kutipan untuk pernyataan langsung narasumber.
              </li>
            </ul>
          </div>
        )}
      </div>

      {/* Scrollable Document Canvas (pinned toolbar stays visible without covering text) */}
      <div className="max-h-[68vh] min-h-[440px] overflow-y-auto bg-white">
        <EditorContent editor={editor} />
      </div>

      {/* Status Footer */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-gray-100 bg-gray-50/70 px-4 py-2 text-[11px] text-gray-500">
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>Shortcut: <strong>Ctrl+B</strong> Tebal</span>
          <span><strong>Ctrl+I</strong> Miring</span>
          <span><strong>Ctrl+U</strong> Garis Bawah</span>
          <span><strong>Ctrl+Z</strong> Urungkan</span>
        </span>
        <span className="flex items-center gap-3 tabular-nums">
          <span>{wordsCount} kata</span>
          <span>{charsCount.toLocaleString('id-ID')} karakter</span>
        </span>
      </div>
    </div>
  );
}
