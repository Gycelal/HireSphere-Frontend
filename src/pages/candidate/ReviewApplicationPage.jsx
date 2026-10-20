import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { privateApi } from '../../services/api';
import ApplyBottomBar from '../../components/candidate/apply/ApplyBottomBar';

export default function ReviewApplicationPage() {
  const { jobId } = useParams();
  const navigate   = useNavigate();
  const location   = useLocation();

  // State passed through router from AIAnalysisPage or CoverLetterPage
  const job            = location.state?.job            || null;
  const selectedResume = location.state?.selectedResume || null;
  const coverLetter    = location.state?.coverLetter    || '';   // optional HTML string
  const aiAnalysis     = location.state?.aiAnalysis     || null;

  const [isSubmitting, setIsSubmitting] = useState(false);

  const recruiterInfo = job?.recruiter;
  const companyName   =
    recruiterInfo?.company_or_brand_name ||
    (recruiterInfo?.first_name
      ? `${recruiterInfo.first_name} ${recruiterInfo.last_name || ''}`
      : job?.company_name || 'Company');

  const hasCoverLetter = coverLetter && coverLetter.trim().replace(/<[^>]*>/g, '').trim().length > 0;

  // ── submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!selectedResume?.id) {
      toast.error('No resume selected. Please go back and select a resume.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        job: Number(jobId),
        resume:    selectedResume.id,
        cover_letter: hasCoverLetter ? coverLetter : '',
      };
      await privateApi.post("applications/", payload);
      toast.success('Application submitted successfully!');
      navigate('/candidate/overview', { replace: true });
    } catch (err) {
      const detail = err?.response?.data?.detail || err?.response?.data?.message;
      if (err?.response?.status === 400 && detail?.toLowerCase().includes('already')) {
        toast.error('You have already applied for this job.');
      } else {
        toast.error(detail || 'Failed to submit application. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full flex flex-col gap-8">

      {/* ── Back + Header ── */}
      <div className="flex flex-col gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors duration-200 w-fit font-medium cursor-pointer"
        >
          <span className="material-symbols-outlined text-[1.15rem]">arrow_back</span>
          Back
        </button>

        {/* Header Banner */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-950/70 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[1.3rem]">fact_check</span>
              </div>
              <div>
                <span className="text-[0.7rem] font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400">
                  Application Process • Final Step
                </span>
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white">
                  Review &amp; Submit
                </h1>
              </div>
            </div>
          </div>

          {/* Job context */}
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

      {/* ── Review Cards ── */}
      <div className="flex flex-col gap-5">

        {/* Resume Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/70 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[1.15rem]">description</span>
              </div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Resume</h2>
            </div>
            <button
              type="button"
              onClick={() =>
                navigate(`/candidate/jobs/${jobId}/apply`, {
                  state: { job },
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold
                text-violet-700 dark:text-violet-300
                bg-violet-50 dark:bg-violet-950/60
                border border-violet-200 dark:border-violet-800
                hover:bg-violet-100 dark:hover:bg-violet-900/50
                transition-all duration-200 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[0.95rem]">swap_horiz</span>
              Change
            </button>
          </div>

          {selectedResume ? (
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[1.3rem] text-gray-500 dark:text-gray-400">
                    {selectedResume.file_name?.toLowerCase().endsWith('.pdf') ? 'picture_as_pdf' : 'description'}
                  </span>
                </div>
                <div className="min-w-0">
                  <p
                    className="text-sm font-semibold text-gray-900 dark:text-white truncate max-w-xs sm:max-w-sm md:max-w-lg"
                    title={selectedResume.file_name}
                  >
                    {selectedResume.file_name}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">Ready to submit</p>
                </div>
              </div>

              {selectedResume.file_url && selectedResume.file_url !== '#' && (
                <a
                  href={selectedResume.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0
                    text-gray-700 dark:text-gray-300
                    bg-gray-50 dark:bg-gray-800/80
                    border border-gray-200 dark:border-gray-700
                    hover:bg-gray-100 dark:hover:bg-gray-700
                    transition-all duration-200"
                >
                  <span className="material-symbols-outlined text-[1rem]">open_in_new</span>
                  Preview
                </a>
              )}
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/30 border border-dashed border-red-200 dark:border-red-800 text-center">
              <p className="text-sm text-red-600 dark:text-red-400 font-medium">
                No resume selected. Please go back and select one.
              </p>
            </div>
          )}
        </div>

        {/* Cover Letter Card */}
        <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-gray-100 dark:border-gray-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/70 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[1.15rem]">edit_document</span>
              </div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">Cover Letter</h2>
              <span className="text-[0.68rem] font-semibold px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                Optional
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                navigate(`/candidate/jobs/${jobId}/ai-analysis/cover-letter`, {
                  state: { job, selectedResume, aiAnalysis },
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold
                text-violet-700 dark:text-violet-300
                bg-violet-50 dark:bg-violet-950/60
                border border-violet-200 dark:border-violet-800
                hover:bg-violet-100 dark:hover:bg-violet-900/50
                transition-all duration-200 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[0.95rem]">edit</span>
              {hasCoverLetter ? 'Edit' : 'Add'}
            </button>
          </div>

          {hasCoverLetter ? (
            <div className="rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50/60 dark:bg-gray-800/30 overflow-hidden">
              {/* Read-only rendered preview of the cover letter HTML */}
              <div
                className="cover-letter-preview px-5 py-4 text-sm text-gray-700 dark:text-gray-300 leading-relaxed max-h-48 overflow-y-auto"
                dangerouslySetInnerHTML={{ __html: coverLetter }}
              />
              <style>{`
                .cover-letter-preview p { margin-bottom: 0.5em; }
                .cover-letter-preview h1, .cover-letter-preview h2 { font-weight: 700; margin-bottom: 0.4em; }
                .cover-letter-preview ul { list-style: disc; padding-left: 1.25em; margin-bottom: 0.5em; }
                .cover-letter-preview ol { list-style: decimal; padding-left: 1.25em; margin-bottom: 0.5em; }
                .cover-letter-preview strong { font-weight: 700; }
                .cover-letter-preview em { font-style: italic; }
              `}</style>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/40 border border-dashed border-gray-200 dark:border-gray-700 text-center">
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                No cover letter added. Click <strong>Add</strong> above to write one, or submit without it.
              </p>
            </div>
          )}
        </div>

        {/* AI Score summary pill — shown only if available */}
        {aiAnalysis?.match_score != null && (
          <div className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl p-5 shadow-sm flex items-center gap-4">
            <div className="w-8 h-8 rounded-xl bg-violet-50 dark:bg-violet-950/70 text-violet-600 dark:text-violet-400 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[1.15rem]">insights</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-400 dark:text-gray-500 font-medium">AI Match Score</p>
              <p className="text-sm font-bold text-gray-900 dark:text-white">
                {aiAnalysis.match_score}% match with this role
              </p>
            </div>
          </div>
        )}
      </div>

      {/* ── Bottom Action Bar ── */}
      <ApplyBottomBar
        icon={selectedResume ? 'send' : 'error_outline'}
        title="Submitting Application For"
        subtitle={job?.title ? `${job.title} · ${companyName}` : 'No job selected'}
        isActive={Boolean(selectedResume)}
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
          Back
        </button>

        <button
          type="button"
          id="submit-application-btn"
          onClick={handleSubmit}
          disabled={isSubmitting || !selectedResume}
          className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold text-white
            transition-all duration-200 shadow-md
            ${isSubmitting || !selectedResume
              ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 dark:text-gray-500 cursor-not-allowed shadow-none opacity-60'
              : 'bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 active:scale-[0.98] shadow-violet-500/25 dark:shadow-violet-950/50 cursor-pointer'
            }`}
        >
          {isSubmitting ? (
            <>
              <span className="material-symbols-outlined text-[1.05rem] animate-spin">progress_activity</span>
              <span>Submitting…</span>
            </>
          ) : (
            <>
              <span>Submit Application</span>
              <span className="material-symbols-outlined text-[1.1rem]">send</span>
            </>
          )}
        </button>
      </ApplyBottomBar>
    </div>
  );
}
