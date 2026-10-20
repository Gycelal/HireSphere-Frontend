import { useEffect, useRef } from 'react';

/**
 * ChatPanel  —  Generic, reusable chat UI shell.
 *
 * Props
 * ─────
 * title          string              Panel heading text
 * subtitle       string?             Small muted line under the title
 * onClose        () => void?         If provided, shows an × close button
 *
 * messages       Message[]           Ordered list of bubbles to render
 *   Message {
 *     id         string | number     Unique key
 *     role       'user' | 'assistant'
 *     content    string              Plain text — NEVER rendered as HTML
 *     extra      ReactNode?          Optional slot rendered below the bubble
 *                                   (e.g. proposal card with Apply/Dismiss)
 *   }
 *
 * inputValue     string              Controlled textarea value
 * onInputChange  (value: string) => void
 * onSend         () => void          Called when Send is clicked / Ctrl+Enter
 * sendDisabled   boolean             Disables the Send button
 * maxInputLength number?             Character cap shown as a counter (default 2000)
 *
 * isLoading      boolean             Shows typing indicator
 * error          string?             Non-fatal error banner (null to hide)
 * onDismissError () => void?         × button on the error banner
 *
 * emptyState     ReactNode?          Shown in the message area when messages=[]
 * headerExtra    ReactNode?          Extra content rendered in the panel header
 * footer         ReactNode?          Extra content rendered below the input row
 */
export default function ChatPanel({
  title = 'Assistant',
  subtitle,
  onClose,

  messages = [],
  inputValue = '',
  onInputChange,
  onSend,
  sendDisabled = false,
  maxInputLength = 2000,

  isLoading = false,
  error,
  onDismissError,

  emptyState,
  headerExtra,
  footer,
}) {
  const bottomRef    = useRef(null);
  const scrollAreaRef = useRef(null);

  // Scroll the message container to bottom — NOT the page
  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [messages, isLoading]);

  function handleKeyDown(e) {
    // Ctrl+Enter or Cmd+Enter → send
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      if (!sendDisabled && !isLoading) onSend?.();
    }
  }

  const remaining = maxInputLength - inputValue.length;
  const overLimit = remaining < 0;

  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-160px)] bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-2xl overflow-hidden shadow-sm">

      {/* ── Header ── */}
      <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 dark:border-gray-800 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm shrink-0">
        <div className="w-8 h-8 rounded-lg bg-violet-100 dark:bg-violet-950/70 flex items-center justify-center shrink-0">
          <span className="material-symbols-outlined text-[1.05rem] text-violet-600 dark:text-violet-400">smart_toy</span>
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-900 dark:text-white truncate">{title}</p>
          {subtitle && (
            <p className="text-[0.68rem] text-gray-400 dark:text-gray-500 truncate">{subtitle}</p>
          )}
        </div>

        {headerExtra}

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            title="Close panel"
            className="w-7 h-7 flex items-center justify-center rounded-lg text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-600 dark:hover:text-gray-300 transition-colors duration-150 cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[1.05rem]">close</span>
          </button>
        )}
      </div>

      {/* ── Message area ── */}
      <div ref={scrollAreaRef} className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3 min-h-0">

        {/* Error banner */}
        {error && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-xs text-red-700 dark:text-red-300 shrink-0">
            <span className="material-symbols-outlined text-[1.1rem] text-red-500 shrink-0 mt-px">error</span>
            <p className="leading-relaxed flex-1">{error}</p>
            {onDismissError && (
              <button
                type="button"
                onClick={onDismissError}
                title="Dismiss"
                className="text-red-400 hover:text-red-600 transition-colors cursor-pointer shrink-0"
              >
                <span className="material-symbols-outlined text-[1rem]">close</span>
              </button>
            )}
          </div>
        )}

        {/* Empty state */}
        {messages.length === 0 && !isLoading && !error && emptyState && (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-8 select-none">
            {emptyState}
          </div>
        )}

        {/* Bubbles */}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col gap-1.5 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`
                max-w-[88%] px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap break-words
                ${msg.role === 'user'
                  ? 'bg-violet-600 text-white rounded-br-sm shadow-sm shadow-violet-500/20'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-bl-sm'
                }
              `}
            >
              {/* Plain-text only — never dangerouslySetInnerHTML */}
              {msg.content}
            </div>

            {/* Optional extra slot (e.g. proposal card, message actions) */}
            {msg.extra && (
              <div className="max-w-[96%] w-full">
                {msg.extra}
              </div>
            )}
          </div>
        ))}

        {/* Typing indicator */}
        {isLoading && (
          <div className="flex items-start gap-2">
            <div className="w-7 h-7 rounded-full bg-violet-100 dark:bg-violet-950/60 flex items-center justify-center shrink-0 mt-0.5">
              <span className="material-symbols-outlined text-[0.9rem] text-violet-500 animate-spin">progress_activity</span>
            </div>
            <div className="bg-gray-100 dark:bg-gray-800 rounded-2xl rounded-bl-sm px-3.5 py-2.5 flex items-center gap-1">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="w-1.5 h-1.5 rounded-full bg-gray-400 dark:bg-gray-500 animate-bounce"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Input area ── */}
      <div className="shrink-0 border-t border-gray-100 dark:border-gray-800 bg-white/90 dark:bg-gray-900/90 backdrop-blur-sm px-3 py-3 flex flex-col gap-2">
        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={inputValue}
            onChange={(e) => onInputChange?.(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your instruction… (Ctrl+Enter to send)"
            disabled={isLoading}
            className={`
              flex-1 resize-none rounded-xl px-3.5 py-2.5 text-sm leading-relaxed
              bg-gray-50 dark:bg-gray-800/60
              border transition-colors duration-150
              text-gray-900 dark:text-gray-100
              placeholder:text-gray-400 dark:placeholder:text-gray-500
              outline-none
              disabled:opacity-60 disabled:cursor-not-allowed
              ${overLimit
                ? 'border-red-400 dark:border-red-500 focus:border-red-500 focus:ring-2 focus:ring-red-500/20'
                : 'border-gray-200 dark:border-gray-700 focus:border-violet-500 dark:focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20 dark:focus:ring-violet-400/20'
              }
            `}
          />

          <button
            type="button"
            onClick={onSend}
            disabled={sendDisabled || isLoading || overLimit}
            title="Send (Ctrl+Enter)"
            className="w-10 h-10 flex items-center justify-center rounded-xl shrink-0
              bg-violet-600 hover:bg-violet-700 active:scale-95
              text-white shadow-sm shadow-violet-500/25
              transition-all duration-150
              disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100
              cursor-pointer"
          >
            <span className="material-symbols-outlined text-[1.15rem]">send</span>
          </button>
        </div>

        {/* Character counter */}
        <div className="flex items-center justify-end px-0.5">
          <span className={`text-[0.68rem] font-medium tabular-nums ${
            overLimit
              ? 'text-red-500 dark:text-red-400'
              : remaining < 200
                ? 'text-amber-500 dark:text-amber-400'
                : 'text-gray-400 dark:text-gray-500'
          }`}>
            {inputValue.length} / {maxInputLength}
          </span>
        </div>

        {footer}
      </div>
    </div>
  );
}
