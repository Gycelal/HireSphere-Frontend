import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { useCallback, useEffect } from 'react';


function ToolbarBtn({ onClick, isActive, disabled, title, icon, children }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => {
        e.preventDefault(); 
        if (!disabled) onClick();
      }}
      disabled={disabled}
      title={title}
      className={`
        inline-flex items-center justify-center w-8 h-8 rounded-lg text-sm font-semibold
        transition-all duration-150 select-none cursor-pointer
        disabled:opacity-40 disabled:cursor-not-allowed
        ${isActive
          ? 'bg-violet-600 text-white shadow-sm shadow-violet-500/30'
          : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700/60 hover:text-gray-900 dark:hover:text-gray-100'
        }
      `}
    >
      {icon
        ? <span className="material-symbols-outlined text-[1.1rem] leading-none">{icon}</span>
        : <span>{children}</span>
      }
    </button>
  );
}

function Divider() {
  return <span className="w-px h-5 bg-gray-200 dark:bg-gray-700 mx-0.5 shrink-0" />;
}

export default function CoverLetterEditor({ placeholder = '', onUpdate, initialContent = '', isGenerating = false, isPending = false }) {
  const emitState = useCallback((editorInstance) => {
    if (!onUpdate) return;
    const html = editorInstance.getHTML();
    const text = editorInstance.getText();
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    onUpdate({ html, text, wordCount: words, charCount: text.length });
  }, [onUpdate]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2] },
      }),
    ],
    autofocus: 'start',
    content: initialContent || '',
    editorProps: {
      attributes: {
        class: 'cover-letter-prose',
        spellcheck: 'true',
      },
    },
    onCreate({ editor }) {
      if (!editor.isEmpty) {
        emitState(editor);
      }
    },
    onUpdate({ editor }) {
      emitState(editor);
    },
  });

  // Sync external initialContent changes (AI-generated text / reset)
  useEffect(() => {
    if (!editor) return;
    const target = initialContent ?? '';
    if (target === '' && editor.isEmpty) return;
    if (editor.getHTML() !== target) {
      editor.commands.setContent(target, { emitUpdate: false });
      emitState(editor);
    }
  }, [initialContent, editor, emitState]);

  const isEmpty = editor ? editor.isEmpty : true;

  return (
    <div className={`cover-letter-editor-root flex flex-col rounded-xl overflow-hidden transition-all duration-300
      ${ isPending
        ? 'border-2 border-amber-400 dark:border-amber-500 ring-2 ring-amber-400/20 dark:ring-amber-500/15 bg-gray-50/60 dark:bg-gray-800/40'
        : 'border border-gray-200 dark:border-gray-700 bg-gray-50/60 dark:bg-gray-800/40 focus-within:border-violet-500 dark:focus-within:border-violet-400 focus-within:ring-2 focus-within:ring-violet-500/20 dark:focus-within:ring-violet-400/20'
      }`}>

      <div className="flex items-center flex-wrap gap-0.5 px-3 py-2 border-b border-gray-200 dark:border-gray-700 bg-white/80 dark:bg-gray-900/60 backdrop-blur-sm">

        <ToolbarBtn
          title="Bold (Ctrl+B)"
          isActive={editor?.isActive('bold')}
          onClick={() => editor?.chain().focus().toggleBold().run()}
          icon="format_bold"
        />
        <ToolbarBtn
          title="Italic (Ctrl+I)"
          isActive={editor?.isActive('italic')}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          icon="format_italic"
        />
        <ToolbarBtn
          title="Strike-through"
          isActive={editor?.isActive('strike')}
          onClick={() => editor?.chain().focus().toggleStrike().run()}
          icon="strikethrough_s"
        />

        <Divider />

        <ToolbarBtn
          title="Heading 1"
          isActive={editor?.isActive('heading', { level: 1 })}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
        >
          H1
        </ToolbarBtn>
        <ToolbarBtn
          title="Heading 2"
          isActive={editor?.isActive('heading', { level: 2 })}
          onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          H2
        </ToolbarBtn>

        <Divider />

        <ToolbarBtn
          title="Bullet list"
          isActive={editor?.isActive('bulletList')}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          icon="format_list_bulleted"
        />
        <ToolbarBtn
          title="Numbered list"
          isActive={editor?.isActive('orderedList')}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          icon="format_list_numbered"
        />

        <Divider />

        <ToolbarBtn
          title="Block quote"
          isActive={editor?.isActive('blockquote')}
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
          icon="format_quote"
        />

        <ToolbarBtn
          title="Code block"
          isActive={editor?.isActive('codeBlock')}
          onClick={() => editor?.chain().focus().toggleCodeBlock().run()}
          icon="code"
        />

        <Divider />

        <ToolbarBtn
          title="Undo (Ctrl+Z)"
          disabled={!editor?.can().undo()}
          onClick={() => editor?.chain().focus().undo().run()}
          icon="undo"
        />
        <ToolbarBtn
          title="Redo (Ctrl+Y)"
          disabled={!editor?.can().redo()}
          onClick={() => editor?.chain().focus().redo().run()}
          icon="redo"
        />

        <Divider />

        <ToolbarBtn
          title="Clear formatting"
          onClick={() => editor?.chain().focus().clearNodes().unsetAllMarks().run()}
          icon="format_clear"
        />
      </div>

      <div className="relative">
        {/* Pending proposal banner */}
        {isPending && (
          <div className="flex items-center gap-2 px-3.5 py-2 bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800/40 text-xs text-amber-700 dark:text-amber-400">
            <span className="material-symbols-outlined text-[1rem] shrink-0">auto_awesome</span>
            <span className="font-medium">AI suggestion previewed — approve or reject in the assistant panel</span>
          </div>
        )}
        {isGenerating && (
          <div className="absolute inset-0 z-10 flex flex-col gap-3 p-5 sm:p-6 bg-white/80 dark:bg-gray-900/80 backdrop-blur-[2px] rounded-b-xl">
            <div className="flex items-center gap-2 mb-1">
              <span className="material-symbols-outlined text-[1.15rem] text-violet-500 animate-spin">progress_activity</span>
              <span className="text-sm font-semibold text-violet-600 dark:text-violet-400">Generating your cover letter…</span>
            </div>
            {[80, 100, 90, 65, 95, 55].map((w, i) => (
              <div
                key={i}
                className="h-3 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse"
                style={{ width: `${w}%`, animationDelay: `${i * 80}ms` }}
              />
            ))}
          </div>
        )}
        {isEmpty && placeholder && !isGenerating && (
          <p
            className="absolute top-4 left-5 sm:left-6 text-sm text-gray-400 dark:text-gray-500 pointer-events-none select-none whitespace-pre-line leading-relaxed"
            aria-hidden="true"
          >
            {placeholder}
          </p>
        )}
        <EditorContent editor={editor} />
      </div>

      {/* ── Tiptap editor styles ── */}
      <style>{`
        /* Tiptap renders .ProseMirror – set explicit theme colors so text is
           always visible regardless of the parent's computed color */
        .cover-letter-prose {
          min-height: 320px;
          padding: 1rem 1.25rem;
          font-size: 0.9375rem;
          line-height: 1.75;
          color: #111827;   /* gray-900 – light mode default */
          outline: none;
          caret-color: #7c3aed;
        }
        .dark .cover-letter-prose {
          color: #f3f4f6;   /* gray-100 – dark mode */
          caret-color: #a78bfa;
        }
        @media (min-width: 640px) {
          .cover-letter-prose { padding: 1.25rem 1.5rem; }
        }
        .cover-letter-prose p { margin-bottom: 0.65em; }
        .cover-letter-prose h1 { font-size: 1.35rem; font-weight: 700; margin-bottom: 0.5em; color: #111827; }
        .cover-letter-prose h2 { font-size: 1.15rem; font-weight: 700; margin-bottom: 0.5em; color: #111827; }
        .dark .cover-letter-prose h1,
        .dark .cover-letter-prose h2 { color: #f9fafb; }
        .cover-letter-prose ul { list-style: disc; padding-left: 1.4em; margin-bottom: 0.65em; }
        .cover-letter-prose ol { list-style: decimal; padding-left: 1.4em; margin-bottom: 0.65em; }
        .cover-letter-prose li { margin-bottom: 0.2em; }
        .cover-letter-prose blockquote {
          border-left: 3px solid #7c3aed;
          padding-left: 1em;
          margin-left: 0;
          color: #6b7280;
          font-style: italic;
          margin-bottom: 0.65em;
        }
        .dark .cover-letter-prose blockquote { color: #9ca3af; }
        .cover-letter-prose code {
          background: rgba(124,58,237,0.08);
          border-radius: 4px;
          padding: 0.15em 0.4em;
          font-size: 0.875em;
          font-family: 'Fira Mono', monospace;
          color: #7c3aed;
        }
        .dark .cover-letter-prose code {
          background: rgba(167,139,250,0.12);
          color: #a78bfa;
        }
        .cover-letter-prose pre {
          background: #1e1b4b;
          color: #c4b5fd;
          border-radius: 10px;
          padding: 1em;
          overflow-x: auto;
          margin-bottom: 0.65em;
        }
        .cover-letter-prose pre code {
          background: transparent;
          color: inherit;
          padding: 0;
          font-size: 0.875em;
        }
        .cover-letter-prose strong { font-weight: 700; }
        .cover-letter-prose em { font-style: italic; }
        .cover-letter-prose s { text-decoration: line-through; }
      `}</style>
    </div>
  );
}
