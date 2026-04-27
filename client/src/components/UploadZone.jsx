import { useState, useCallback } from "react";
import { useDropzone } from "react-dropzone";
import { HiCloudUpload, HiDocumentText, HiCheckCircle } from "react-icons/hi";
import { CgSpinner } from "react-icons/cg";
import { uploadDocument } from "../utils/api";

function UploadZone({ sessionId, onDocumentUploaded, compact = false }) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const onDrop = useCallback(
    async (acceptedFiles) => {
      if (acceptedFiles.length === 0) return;

      setError(null);
      setSuccess(null);

      for (const file of acceptedFiles) {
        try {
          setUploading(true);
          setProgress(0);

          const result = await uploadDocument(sessionId, file, (pct) => {
            setProgress(pct);
          });

          setSuccess(`${file.name} uploaded successfully!`);
          onDocumentUploaded(result.document);

          setTimeout(() => setSuccess(null), 3000);
        } catch (err) {
          setError(err.message || "Upload failed");
        } finally {
          setUploading(false);
          setProgress(0);
        }
      }
    },
    [sessionId, onDocumentUploaded]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxSize: 20 * 1024 * 1024,
    disabled: uploading,
    onDropRejected: (rejections) => {
      const msg = rejections[0]?.errors[0]?.message || "Invalid file";
      setError(msg);
    },
  });

  if (compact) {
    return (
      <div
        {...getRootProps()}
        className={`upload-zone-border rounded-xl p-4 text-center cursor-pointer transition-all ${
          isDragActive ? "drag-active" : ""
        } ${uploading ? "opacity-60 cursor-wait" : ""}`}
      >
        <input {...getInputProps()} />
        {uploading ? (
          <div className="flex items-center justify-center gap-2 text-brand-400">
            <CgSpinner className="animate-spin" size={18} />
            <span className="text-sm">Uploading... {progress}%</span>
          </div>
        ) : (
          <div className="flex items-center justify-center gap-2 text-surface-400">
            <HiCloudUpload size={18} />
            <span className="text-sm">Drop PDF or click to upload</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg animate-fade-in">
      <div
        {...getRootProps()}
        className={`upload-zone-border rounded-2xl p-12 text-center cursor-pointer transition-all relative overflow-hidden ${
          isDragActive ? "drag-active" : ""
        } ${uploading ? "opacity-80 cursor-wait" : ""}`}
      >
        <input {...getInputProps()} />

        {/* Background gradient effect */}
        <div className="absolute inset-0 bg-gradient-to-br from-brand-500/5 to-transparent pointer-events-none" />

        <div className="relative">
          <div
            className={`w-16 h-16 mx-auto mb-4 rounded-2xl flex items-center justify-center transition-all ${
              isDragActive
                ? "bg-brand-500/20 scale-110"
                : "bg-surface-800/80"
            } ${uploading ? "animate-pulse-soft" : ""}`}
          >
            {uploading ? (
              <CgSpinner className="animate-spin text-brand-400" size={32} />
            ) : success ? (
              <HiCheckCircle className="text-emerald-400" size={32} />
            ) : (
              <HiCloudUpload
                className={isDragActive ? "text-brand-400" : "text-surface-400"}
                size={32}
              />
            )}
          </div>

          {uploading ? (
            <>
              <p className="text-lg font-semibold text-surface-200 mb-1">
                Uploading & Processing...
              </p>
              <p className="text-sm text-surface-400 mb-4">
                Chunking document and generating embeddings
              </p>
              {/* Progress bar */}
              <div className="w-full max-w-xs mx-auto h-2 bg-surface-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-brand-500 to-brand-400 rounded-full transition-all duration-300"
                  style={{ width: `${Math.max(progress, 10)}%` }}
                />
              </div>
              <p className="text-xs text-surface-500 mt-2">{progress}%</p>
            </>
          ) : success ? (
            <>
              <p className="text-lg font-semibold text-emerald-300 mb-1">
                Upload Successful!
              </p>
              <p className="text-sm text-surface-400">{success}</p>
            </>
          ) : (
            <>
              <p className="text-lg font-semibold text-surface-200 mb-1">
                {isDragActive
                  ? "Drop your PDF here"
                  : "Drag & drop your PDF"}
              </p>
              <p className="text-sm text-surface-400 mb-4">
                or click to browse files
              </p>
              <div className="flex items-center justify-center gap-4 text-xs text-surface-500">
                <div className="flex items-center gap-1">
                  <HiDocumentText size={14} />
                  <span>PDF only</span>
                </div>
                <span>•</span>
                <span>Max 20MB</span>
              </div>
            </>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-3 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm text-center animate-fade-in">
          {error}
        </div>
      )}
    </div>
  );
}

export default UploadZone;
