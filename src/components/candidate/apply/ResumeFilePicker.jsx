import { useState, useRef } from "react";
import { validateResumeFile } from "../../../utils/resumeUtils";

export default function ResumeFilePicker({ onFileSelected }) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);


  const selectFile = (file) => {
    if (!validateResumeFile(file)) return;

    onFileSelected?.(file);

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) selectFile(file);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => fileInputRef.current?.click()}
      className={`relative rounded-2xl border-2 border-dashed p-6 sm:p-8 transition-all duration-200 text-center cursor-pointer
        ${isDragging
          ? "border-violet-500 bg-violet-50/80 dark:bg-violet-950/40 ring-4 ring-violet-500/10"
          : "border-gray-200 dark:border-gray-800 bg-white/50 dark:bg-gray-900/50 hover:border-violet-300 dark:hover:border-violet-700/60"
        }
      `}
    >
      <div className="flex flex-col items-center justify-center gap-3 pointer-events-none">
        {/* Icon */}
        <div
          className={`w-13 h-13 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center transition-all duration-200
            ${isDragging
              ? "bg-violet-600 text-white shadow-lg shadow-violet-500/30"
              : "bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400"
            }
          `}
        >
          <span className="material-symbols-outlined text-[1.8rem]">
            {isDragging ? "file_download" : "cloud_upload"}
          </span>
        </div>

        {/* Text */}
        <div className="space-y-1">
          <p className="text-sm sm:text-base font-semibold text-gray-800 dark:text-gray-100">
            Upload a new resume
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-500 max-w-sm mx-auto">
            Drag & drop your PDF or Word document here, or browse from your device (Max 5 MB)
          </p>
        </div>

        {/* Browse Button */}
        <button
          type="button"
          tabIndex={-1}
          className="mt-2 inline-flex items-center gap-2 px-4.5 py-2.5 rounded-xl text-sm font-semibold
            text-violet-700 dark:text-violet-300
            bg-violet-50 dark:bg-violet-950/70
            border border-violet-200 dark:border-violet-800
            hover:bg-violet-100 dark:hover:bg-violet-900/50
            hover:border-violet-300 dark:hover:border-violet-700
            active:scale-[0.98] transition-all duration-200 shadow-sm"
        >
          <span className="material-symbols-outlined text-[1.15rem]">
            folder_open
          </span>
          Browse Resume
        </button>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) selectFile(file);
        }}
      />
    </div>
  );
}
