import { useCallback, useEffect, useRef, useState } from 'react';
import { privateApi } from '../../../services/api';
import ChatPanel from '../../common/ui/ChatPanel';

const MAX_HISTORY = 10;
const MAX_INPUT   = 2000;

// ── helpers ──────────────────────────────────────────────────────────────────

/** Map HTTP status / network error → user-friendly string */
function friendlyError(err) {
  if (!err.response) {
    return 'Network error. Please check your connection and try again.';
  }
  const { status, data } = err.response;
  const detail = data?.detail || data?.message || null;

  switch (status) {
    case 400:
      return detail || 'The request was invalid. Please check your input and try again.';
    case 401:
    case 403:
      return 'Authentication error. Please refresh the page and try again.';
    case 404:
      return 'The selected job or resume could not be found. Please go back and re-select.';
    case 503:
      return 'The AI service is temporarily unavailable. Please try again in a moment.';
    default:
      return detail || `Unexpected error (${status}). Please try again.`;
  }
}

/** Plain-text paragraphs → Tiptap-compatible HTML */
function textToHtml(raw) {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (trimmed.startsWith('<')) return trimmed;
  return trimmed
    .split(/\n{2,}/)
    .map((para) => {
      const inner = para.trim().replace(/\n/g, '<br>');
      return inner ? `<p>${inner}</p>` : '';
    })
    .filter(Boolean)
    .join('');
}

let _msgId = 0;
function nextId() { return ++_msgId; }

// ── ApproveRejectBar ──────────────────────────────────────────────────────────

function ApproveRejectBar({ onApprove, onReject }) {
  return (
    <div className="mt-2 flex items-center gap-2">
      <button
        type="button"
        onClick={onApprove}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
          text-white bg-violet-600 hover:bg-violet-700 active:scale-[0.97]
          transition-all duration-150 shadow-sm shadow-violet-500/20 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[0.95rem]">check_circle</span>
        Approve
      </button>
      <button
        type="button"
        onClick={onReject}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold
          text-gray-600 dark:text-gray-300
          border border-gray-200 dark:border-gray-700
          hover:bg-gray-100 dark:hover:bg-gray-800
          active:scale-[0.97] transition-all duration-150 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[0.95rem]">cancel</span>
        Reject
      </button>
    </div>
  );
}

// ── CoverLetterAssistant ──────────────────────────────────────────────────────

/**
 * CoverLetterAssistant
 *
 * Props
 * ─────
 * jobId      number | string   — sent as job_id in every request
 * resumeId   number | string   — sent as resume_id in every request
 * editorHtml string            — current editor HTML
 * editorText string            — current editor plain text (sent to backend)
 * onPreview  (html: string) => void  — immediately loads proposal into editor for preview
 * onApprove  () => void        — commits the previewed content (clears pending state in page)
 * onReject   (snapshotHtml: string) => void  — restores original content
 * onClose    () => void        — close the panel
 */
export default function CoverLetterAssistant({
  jobId,
  resumeId,
  editorHtml,
  editorText,
  onPreview,
  onApprove,
  onReject,
  onClose,
}) {
  const [messages,        setMessages]        = useState([]);
  const [inputValue,      setInputValue]      = useState('');
  const [isLoading,       setIsLoading]       = useState(false);
  const [error,           setError]           = useState(null);
  // pendingProposal: { msgId, snapshotHtml }
  const [pendingProposal, setPendingProposal] = useState(null);

  // In-memory conversation history
  const historyRef  = useRef([]);
  // Abort controller for in-flight request
  const abortRef    = useRef(null);
  // Track mount status to ignore stale responses
  const mountedRef  = useRef(true);

  // Reset everything when job/resume context changes
  useEffect(() => {
    setMessages([]);
    setInputValue('');
    setIsLoading(false);
    setError(null);
    setPendingProposal(null);
    historyRef.current = [];
    abortRef.current?.abort();
  }, [jobId, resumeId]);

  // Mark unmounted so stale responses are dropped
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  // ── send ──────────────────────────────────────────────────────────────────

  const handleSend = useCallback(async () => {
    const instruction = inputValue.trim();
    if (!instruction) return;
    if (instruction.length > MAX_INPUT) return;
    if (isLoading) return;

    // Snapshot the editor HTML at send time (for reject rollback)
    const snapshotHtml = editorHtml;

    // Append user bubble immediately
    const userMsgId = nextId();
    setMessages((prev) => [...prev, { id: userMsgId, role: 'user', content: instruction }]);
    setInputValue('');
    setError(null);
    setIsLoading(true);

    // Build capped history slice (latest 10 prior exchanges)
    const historySlice = historyRef.current.slice(-MAX_HISTORY);

    const payload = {
      job_id:               Number(jobId),
      resume_id:            Number(resumeId),
      message:              instruction,
      current_cover_letter: (editorText || '').slice(0, 15000),
      history:              historySlice,
    };

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await privateApi.post(
        'candidate/ai/cover-letter/assistant/',
        payload,
        { signal: controller.signal }
      );

      if (!mountedRef.current) return;

      const { action, assistant_message, updated_cover_letter } = res.data;

      const asstMsgId = nextId();

      if (action === 'update') {
        // Immediately preview the proposed letter in the editor
        const html = textToHtml(updated_cover_letter);
        onPreview?.(html);

        // Store pending proposal (only msgId + snapshot for rollback)
        setPendingProposal({ msgId: asstMsgId, snapshotHtml });

        setMessages((prev) => [
          ...prev,
          { id: asstMsgId, role: 'assistant', content: assistant_message },
        ]);
      } else {
        // action === 'reply' — conversational, no editor change
        setMessages((prev) => [
          ...prev,
          { id: asstMsgId, role: 'assistant', content: assistant_message },
        ]);
      }

      historyRef.current = [
        ...historyRef.current,
        { role: 'user',      content: instruction },
        { role: 'assistant', content: assistant_message },
      ];

    } catch (err) {
      if (!mountedRef.current) return;
      if (err.name === 'CanceledError' || err.name === 'AbortError') return;

      setInputValue(instruction);
      setMessages((prev) => prev.filter((m) => m.id !== userMsgId));
      setError(friendlyError(err));
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  }, [inputValue, isLoading, jobId, resumeId, editorHtml, editorText]);

  // ── approve / reject ──────────────────────────────────────────────────────

  function handleApprove() {
    if (!pendingProposal) return;
    onApprove?.();
    setPendingProposal(null);
  }

  function handleReject() {
    if (!pendingProposal) return;
    onReject?.(pendingProposal.snapshotHtml);
    setPendingProposal(null);
  }

  // ── render ────────────────────────────────────────────────────────────────

  // Inject ApproveRejectBar into the latest assistant bubble with a pending proposal
  const displayMessages = messages.map((msg) => {
    if (pendingProposal && msg.id === pendingProposal.msgId) {
      return {
        ...msg,
        extra: (
          <ApproveRejectBar
            onApprove={handleApprove}
            onReject={handleReject}
          />
        ),
      };
    }
    return msg;
  });

  const sendDisabled =
    isLoading ||
    !inputValue.trim() ||
    inputValue.length > MAX_INPUT;

  const emptyState = (
    <>
      <div className="w-12 h-12 rounded-2xl bg-violet-100 dark:bg-violet-950/60 flex items-center justify-center mb-3">
        <span className="material-symbols-outlined text-[1.6rem] text-violet-500">smart_toy</span>
      </div>
      <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-1">
        Writing Assistant
      </p>
      <p className="text-xs text-gray-400 dark:text-gray-500 max-w-[220px] leading-relaxed">
        Describe what you want to change and I'll preview the updated cover letter directly in the editor.
      </p>
    </>
  );

  return (
    <ChatPanel
      title="Writing Assistant"
      subtitle="AI-powered cover letter help"
      onClose={onClose}
      messages={displayMessages}
      inputValue={inputValue}
      onInputChange={setInputValue}
      onSend={handleSend}
      sendDisabled={sendDisabled}
      maxInputLength={MAX_INPUT}
      isLoading={isLoading}
      error={error}
      onDismissError={() => setError(null)}
      emptyState={emptyState}
    />
  );
}
