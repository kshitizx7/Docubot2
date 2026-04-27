import { HiDocumentText } from "react-icons/hi";
import { IoCloudUploadOutline } from "react-icons/io5";
import { useState } from "react";
import UploadZone from "./UploadZone";

function DocumentList({ sessionId, documents }) {
  const [showUpload, setShowUpload] = useState(false);

  if (!documents || documents.length === 0) return null;

  return (
    <div className="border-b border-surface-800/50 px-4 py-2 bg-surface-900/50 flex-shrink-0">
      <div className="flex items-center gap-2 overflow-x-auto custom-scrollbar pb-1">
        <span className="text-[10px] font-semibold text-surface-500 uppercase tracking-wider flex-shrink-0">
          Documents
        </span>

        {documents.map((doc) => (
          <div
            key={doc.id}
            className="flex items-center gap-1.5 px-2.5 py-1.5 bg-surface-800/50 border border-surface-700/30 rounded-lg text-xs text-surface-300 flex-shrink-0 hover:border-brand-500/30 transition-colors"
            title={`${doc.pages} pages, ${doc.chunks} chunks`}
          >
            <HiDocumentText size={14} className="text-brand-400" />
            <span className="truncate max-w-[150px]">{doc.filename}</span>
            <span className="text-[10px] text-surface-500">
              {doc.pages}p
            </span>
          </div>
        ))}

        <button
          id="add-document-btn"
          onClick={() => setShowUpload(!showUpload)}
          className="flex items-center gap-1 px-2.5 py-1.5 border border-dashed border-surface-700/50 rounded-lg text-xs text-surface-500 hover:text-brand-400 hover:border-brand-500/30 transition-colors flex-shrink-0"
        >
          <IoCloudUploadOutline size={14} />
          <span>Add</span>
        </button>
      </div>

      {showUpload && (
        <div className="mt-2 mb-1 animate-fade-in">
          <UploadZone
            sessionId={sessionId}
            onDocumentUploaded={() => setShowUpload(false)}
            compact
          />
        </div>
      )}
    </div>
  );
}

export default DocumentList;
