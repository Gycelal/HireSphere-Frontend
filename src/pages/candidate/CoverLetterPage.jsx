import { useCallback, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import ApplyBottomBar from '../../components/candidate/apply/ApplyBottomBar';
import CoverLetterAssistant from '../../components/candidate/apply/CoverLetterAssistant';
import CoverLetterEditor from '../../components/candidate/apply/CoverLetterEditor';
import { privateApi } from '../../services/api';

// plain-text / AI response → Tiptap HTML
function normaliseToHtml(raw) {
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

export default function CoverLetterPage() {
  const { jobId }  = useParams();
  const navigate   = useNavigate();
  const location   = useLocation();

  // Route state received from AI Analysis page
  const job            = location.state?.job            || null;
  const selectedResume = location.state?.selectedResume || null;
  const aiAnalysis     = location.state?.aiAnalysis     || null;

  // ── editor state (source of truth) ────────────────────────────────────────
  const [editorState, setEditorState] = useState({
    html: '', text: '', wordCount: 0, charCount: 0,
  });
  // Drives content injection into Tiptap via initialContent prop
  const [generatedContent, setGeneratedContent] = useState('');
  // Tracks whether an AI proposal is currently being previewed in the editor
  const [pendingProposal, setPendingProposal] = useState(null); // { snapshotHtml }

  const [isGenerating,  setIsGenerating]  = useState(false);
  const [generateError, setGenerateError] = useState(null);

  // ── assistant panel ────────────────────────────────────────────────────────
  const [assistantOpen, setAssistantOpen] = useState(false);

  const handleEditorUpdate = useCallback((data) => {
    setEditorState(data);
  }, []);

  // ── one-shot generation ───────────────────────────────────────────────────
  const handleGenerate = useCallback(async () => {
    setIsGenerating(true);
    setGenerateError(null);
    try {
      const res = await privateApi.post('candidate/ai/generate-cover-letter/', {
        job_id:    jobId,
        resume_id: selectedResume?.id,
      });
      setGeneratedContent(normaliseToHtml(res?.data?.cover_letter || ''));
    } catch (err) {
      setGenerateError(
        err.response?.data?.detail || 'Failed to generate cover letter. Please try again.'
      );
    } finally {
      setIsGenerating(false);
    }
  }, [jobId, selectedResume]);

  // ── assistant proposal handlers ───────────────────────────────────────────
  // Called immediately when AI returns an update — previews in editor
  const handlePreview = useCallback((html) => {
    setPendingProposal({ snapshotHtml: editorState.html });
    setGeneratedContent(html);
  }, [editorState.html]);

  // User approved — content is already in the editor, just clear pending state
  const handleApprove = useCallback(() => {
    setPendingProposal(null);
  }, []);

  // User rejected — restore original content
  const handleReject = useCallback((snapshotHtml) => {
    setGeneratedContent(snapshotHtml);
    setPendingProposal(null);
  }, []);

  const recruiterInfo = job?.recruiter;
  const companyName   =
    recruiterInfo?.company_or_brand_name ||
    (recruiterInfo?.first_name
      ? `${recruiterInfo.first_name} ${recruiterInfo.last_name || ''}`
      : 'Company');

  const hasContent = editorState.text.trim().length > 0;

  return (
    <div className="min-h-[calc(100vh-140px)] py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full flex flex-col gap-8">

      {/* ── Top Navigation & Header ── */}
      <div className="flex flex-col gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors duration-200 w-fit font-medium cursor-pointer"
        >
          <span className="material-symbols-outlined text-[1.15rem]">arrow_back</span>
          Back to AI Analysis
        </button>

        {/* Header Banner */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-950/70 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[1.3rem]">edit_document</span>
              </div>
              <div>
                <span className="text-[0.7rem] font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400">
                  Application Process • Step 3
                </span>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                  Add a Cover Letter
                </h1>
              </div>
            </div>
          </div>

          {/* Job Target Context */}
          {job && (
            <div className="mt-4 pt-4 border-t border-gray-100 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-800 dark:text-gray-200">Applying for:</span>
                <span className="text-violet-600 dark:text-violet-400 font-bold">{job.title}</span>
                <span className="text-gray-400">•</span>
                <span className="text-gray-600 dark:text-gray-400 font-medium">{companyName}</span>
              </div>
              {job.location && (
                <div className="flex items-center gap-1 text-gray-500 dark:text-gray-400">
                  <span className="material-symbols-outlined text-[1rem] text-violet-500">location_on</span>
                  <span>{job.location}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Editor + Assistant split layout ── */}
      <div className={`flex gap-5 items-start transition-all duration-300 ${assistantOpen ? 'flex-col lg:flex-row' : 'flex-col'}`}>

        {/* Editor card */}
        <div className={`bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 sm:p-6 shadow-sm flex flex-col gap-5 transition-all duration-300 ${assistantOpen ? 'w-full lg:flex-1 min-w-0' : 'w-full'}`}>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100 dark:border-gray-800">

            {/* AI action buttons */}
            <div className="flex flex-col gap-1.5">
              <span className="text-[0.68rem] font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500 pl-0.5">
                Start with AI
              </span>
              <div className="inline-flex items-stretch rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-0.5 gap-0.5">

                {/* Generate draft */}
                <button
                  type="button"
                  id="generate-cover-letter-btn"
                  disabled={isGenerating}
                  onClick={handleGenerate}
                  title="Instantly generate a complete cover letter tailored to this job"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] text-sm font-semibold
                    text-white bg-gradient-to-r from-violet-600 to-purple-600
                    hover:from-violet-700 hover:to-purple-700
                    active:scale-[0.98] transition-all duration-150 shadow-sm shadow-violet-500/25 cursor-pointer
                    disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isGenerating ? (
                    <>
                      <span className="material-symbols-outlined text-[1.05rem] animate-spin">progress_activity</span>
                      <span>Generating…</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[1.05rem]">auto_awesome</span>
                      <span>Generate draft</span>
                    </>
                  )}
                </button>

                {/* Write with assistant — toggles the panel */}
                <button
                  type="button"
                  id="open-assistant-btn"
                  onClick={() => setAssistantOpen((prev) => !prev)}
                  title="Frame your cover letter through a guided AI conversation"
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[10px] text-sm font-medium
                    active:scale-[0.98] transition-all duration-150 cursor-pointer
                    ${assistantOpen
                      ? 'bg-white dark:bg-gray-700/70 text-violet-700 dark:text-violet-300 shadow-sm'
                      : 'text-gray-600 dark:text-gray-400 hover:text-violet-700 dark:hover:text-violet-300 hover:bg-white dark:hover:bg-gray-700/50'
                    }`}
                >
                  <span className="material-symbols-outlined text-[1.05rem]">chat</span>
                  <span>Write with assistant</span>
                </button>
              </div>
            </div>

            {/* Word / Char counter */}
            <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 font-medium">
              <span>{editorState.wordCount} words</span>
              <span>•</span>
              <span>{editorState.charCount} characters</span>
            </div>
          </div>

          {/* Generate error banner */}
          {generateError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 text-xs text-red-700 dark:text-red-300">
              <span className="material-symbols-outlined text-[1.15rem] text-red-500 shrink-0">error</span>
              <p className="leading-relaxed">{generateError}</p>
              <button
                type="button"
                onClick={() => setGenerateError(null)}
                className="ml-auto shrink-0 text-red-400 hover:text-red-600 transition-colors cursor-pointer"
                title="Dismiss"
              >
                <span className="material-symbols-outlined text-[1rem]">close</span>
              </button>
            </div>
          )}

          {/* Editor */}
          <CoverLetterEditor
            onUpdate={handleEditorUpdate}
            initialContent={generatedContent}
            isGenerating={isGenerating}
            isPending={!!pendingProposal}
          />
        </div>

        {/* Assistant panel — same height as editor card */}
        {assistantOpen && (
          <div className="w-full lg:w-[380px] xl:w-[420px] shrink-0 self-stretch"
            style={{ minHeight: '520px' }}>
            <div className="h-full" style={{ minHeight: '520px' }}>
              <CoverLetterAssistant
                jobId={jobId}
                resumeId={selectedResume?.id}
                editorHtml={editorState.html}
                editorText={editorState.text}
                onPreview={handlePreview}
                onApprove={handleApprove}
                onReject={handleReject}
                onClose={() => setAssistantOpen(false)}
              />
            </div>
          </div>
        )}
      </div>

      <ApplyBottomBar
        icon="edit_document"
        title="Cover Letter"
        subtitle={hasContent ? `${editorState.wordCount} words drafted` : 'Optional • Can be skipped'}
        isActive={hasContent}
      >
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl text-sm font-semibold
            text-gray-600 dark:text-gray-300
            border border-gray-200 dark:border-gray-700
            hover:bg-gray-50 dark:hover:bg-gray-800
            transition-all duration-200 cursor-pointer"
        >
          Cancel
        </button>

        <button
          type="button"
          id="save-cover-letter-btn"
          onClick={() => {
            navigate(`/candidate/jobs/${jobId}/review`, {
              state: {
                jobId,
                selectedResume,
                job,
                aiAnalysis,
                coverLetter: editorState.html,
              },
            });
          }}
          className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white
            bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700
            active:scale-[0.98] transition-all duration-200 shadow-md shadow-violet-500/25 dark:shadow-violet-950/50 cursor-pointer"
        >
          <span>Review Application</span>
          <span className="material-symbols-outlined text-[1.1rem]">arrow_forward</span>
        </button>
      </ApplyBottomBar>
    </div>
  );
}
