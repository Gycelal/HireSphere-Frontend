import { useCallback, useEffect, useRef, useState } from 'react';
import { privateApi } from '../../../services/api';
import ChatPanel from '../../common/ui/ChatPanel';
import textToHtml from '../../../utils/textToHtml';

const MAX_HISTORY = 10;
const MAX_INPUT   = 2000;

// helpers 
let _msgId = 0;
function nextId() { return `${Date.now()}-${++_msgId}`; }

// ApproveRejectBar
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

/**
 * CoverLetterAssistant
 *
 * Props
 * ─────
 * jobId          number | string   — sent as job_id in every request
 * selectedResume object            — saved resume ({ id }) or local resume ({ source: 'local', file })
 * editorHtml     string            — current editor HTML
 * editorText     string            — current editor plain text (sent to backend)
 * messages       Message[]         — persisted conversation history from ApplicationContext
 * setMessages    (updater) => void — updates persisted conversation history
 * onPreview      (html: string) => void  — immediately loads proposal into editor for preview
 * onApprove      () => void        — commits the previewed content (clears pending state in page)
 * onReject       (snapshotHtml: string) => void  — restores original content
 * onClose        () => void        — close the panel
 */

export default function CoverLetterAssistant({
  jobId,
  selectedResume,
  editorHtml,
  editorText,
  messages = [],
  setMessages,
  onPreview,
  onApprove,
  onReject,
  onClose,
}) {
  const [inputValue,      setInputValue]      = useState('');
  const [isLoading,       setIsLoading]       = useState(false);
  const [error,           setError]           = useState(null);
  // pendingProposal: { msgId, snapshotHtml }
  const [pendingProposal, setPendingProposal] = useState(null);

  // Abort controller for in-flight request
  const abortRef    = useRef(null);
  // Track mount status to ignore stale responses
  const mountedRef  = useRef(true);

  // Reset transient UI state when job/resume context changes (keep persisted messages)
  useEffect(() => {
    setInputValue('');
    setIsLoading(false);
    setError(null);
    setPendingProposal(null);
    abortRef.current?.abort();
  }, [jobId, selectedResume]);

  // Mark unmounted so stale responses are dropped
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
    };
  }, []);

  //send
  const handleSend = useCallback(async () => {
    const instruction = inputValue.trim();
    if (!instruction) return;
    if (instruction.length > MAX_INPUT) return;
    if (isLoading) return;

    const isLocalResume = selectedResume?.source === 'local';
    if (isLocalResume ? !selectedResume?.file : !selectedResume?.id) {
      setError('No resume selected. Please select a resume first.');
      return;
    }

    // Snapshot the editor HTML at send time (for reject rollback)
    const snapshotHtml = editorHtml;

    // Append user bubble immediately
    const userMsgId = nextId();
    setMessages((prev) => [...prev, { id: userMsgId, role: 'user', content: instruction }]);
    setInputValue('');
    setError(null);
    setIsLoading(true);

    // Build capped history slice (latest 10 prior exchanges) from persisted messages
    const historySlice = messages
      .slice(-MAX_HISTORY)
      .map(({ role, content }) => ({ role, content }));
    const currentLetter = (editorText || '').slice(0, 15000);

    let payload;
    if (isLocalResume) {
      payload = new FormData();
      payload.append('job_id', Number(jobId));
      payload.append('resume_file', selectedResume.file);
      payload.append('message', instruction);
      payload.append('current_cover_letter', currentLetter);
      payload.append('history', JSON.stringify(historySlice));
    } else {
      payload = {
        job_id:               Number(jobId),
        resume_id:            Number(selectedResume.id),
        message:              instruction,
        current_cover_letter: currentLetter,
        history:              historySlice,
      };
    }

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

    } catch (err) {
      if (err.name === 'CanceledError' || err.name === 'AbortError') {
        setMessages((prev) => prev.filter((m) => m.id !== userMsgId));
        return;
      }
      if (!mountedRef.current) return;

      setInputValue(instruction);
      setMessages((prev) => prev.filter((m) => m.id !== userMsgId));
      setError(err.response?.data?.detail || "Failed to get a response. Please try again.");
    } finally {
      if (mountedRef.current) setIsLoading(false);
    }
  }, [inputValue, isLoading, jobId, selectedResume, editorHtml, editorText, messages, setMessages, onPreview]);

  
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
