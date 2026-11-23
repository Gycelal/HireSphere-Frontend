import { useState, useRef } from "react";
import toast from "react-hot-toast";
import { privateApi } from "../../../services/api";
import { validateResumeFile } from "../../../utils/resumeUtils";

const ResumeManager = ({ savedResume, savedResumeFilename, onSuccess, readOnly = false }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const fileInputRef = useRef(null);

  const validateAndUpload = async (file) => {
    if (!validateResumeFile(file)) return;

    setIsUploading(true);
    try {
      const uuid = crypto.randomUUID();

      const formData = new FormData();
      formData.append("upload_key", uuid);
      formData.append("file", file);

      await privateApi.patch("/candidate/profile/resume/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      toast.success("Resume uploaded successfully!");
      if (onSuccess) await onSuccess();
    } catch (err) {
      toast.error(err.response?.data?.detail || "Resume upload failed. Please try again.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemove = async () => {
    setIsRemoving(true);
    try {
      await privateApi.delete("/candidate/profile/resume/");
      toast.success("Resume removed.");
      if (onSuccess) await onSuccess();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.detail || "Failed to remove resume.");
    } finally {
      setIsRemoving(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndUpload(file);
  };

  const resumeUrl = savedResume || null;
  const resumeFileName = savedResume ? (savedResumeFilename || "Candidate Resume") : null;

  return (
    <div
      onDragOver={(e) => { if (!readOnly) { e.preventDefault(); setIsDragging(true); } }}
      onDragLeave={() => { if (!readOnly) setIsDragging(false); }}
      onDrop={(e) => { if (!readOnly) handleDrop(e); }}
      className={`relative rounded-2xl border-2 border-dashed p-6 transition-all duration-200
        ${isDragging
          ? "border-violet-400 bg-violet-50 dark:bg-violet-950/30"
          : "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50"
        }`}
    >
      {savedResume ? (
        <div className="flex flex-col gap-3">
          <p className="text-[0.65rem] font-bold uppercase tracking-widest text-violet-500 dark:text-violet-400">
            Current Resume
          </p>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-violet-100 dark:bg-violet-950/60 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-violet-600 dark:text-violet-400 text-[1.3rem]">
                description
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-800 dark:text-white truncate" title={resumeFileName}>
                {resumeFileName}
              </p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                PDF / Word document
              </p>
            </div>

            <div className="flex items-center gap-0.5 shrink-0">
              <a
                href={resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="View"
                className="w-8 h-8 rounded-lg flex items-center justify-center
                  text-violet-600 dark:text-violet-400
                  hover:bg-violet-100 dark:hover:bg-violet-900/40
                  transition-colors duration-200"
              >
                <span className="material-symbols-outlined text-[1.15rem]">open_in_new</span>
              </a>

              {!readOnly && (
                <>
                  <button
                    type="button"
                    title="Change"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="w-8 h-8 rounded-lg flex items-center justify-center
                      text-violet-600 dark:text-violet-400
                      hover:bg-violet-100 dark:hover:bg-violet-900/40
                      disabled:opacity-50 disabled:cursor-not-allowed
                      transition-colors duration-200"
                  >
                    <span className="material-symbols-outlined text-[1.15rem]">drive_file_rename_outline</span>
                  </button>

                  <button
                    type="button"
                    title="Delete"
                    onClick={handleRemove}
                    disabled={isRemoving}
                    className="w-8 h-8 rounded-lg flex items-center justify-center
                      text-red-500 dark:text-red-400
                      hover:bg-red-50 dark:hover:bg-red-950/40
                      disabled:opacity-50 disabled:cursor-not-allowed
                      transition-colors duration-200"
                  >
                    <span className="material-symbols-outlined text-[1.15rem]">
                      {isRemoving ? "autorenew" : "delete"}
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 text-center py-2">
          <div className="w-12 h-12 rounded-2xl bg-violet-100 dark:bg-violet-950/60 flex items-center justify-center">
            <span className="material-symbols-outlined text-violet-500 text-[1.5rem]">
              {isUploading ? "autorenew" : (readOnly ? "description" : "upload_file")}
            </span>
          </div>
          <div>
            <p className="text-sm font-semibold text-gray-800 dark:text-white">
              {isUploading ? "Uploading…" : (readOnly ? "No Resume Uploaded" : "Upload your resume")}
            </p>
            {!readOnly && (
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                PDF or Word · Max 5 MB · Drag &amp; drop or click to browse
              </p>
            )}
          </div>
          {!isUploading && !readOnly && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold
                text-violet-700 dark:text-violet-300
                bg-violet-50 dark:bg-violet-950/60
                border border-violet-200 dark:border-violet-800
                hover:bg-violet-100 dark:hover:bg-violet-900/40 transition-all duration-200"
            >
              <span className="material-symbols-outlined text-[1rem]">folder_open</span>
              Browse File
            </button>
          )}
        </div>
      )}

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(e) => validateAndUpload(e.target.files?.[0])}
      />
    </div>
  );
};

export default ResumeManager;
