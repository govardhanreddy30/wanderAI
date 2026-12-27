import React, { useState } from 'react';
import { ANDROID_FILES, AndroidCodeFile } from '../data/androidCodeData';
import { FileCode, Copy, Check, ShieldCheck, FolderGit2, Sparkles, Terminal } from 'lucide-react';

export const CodeExplorerView: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<AndroidCodeFile>(ANDROID_FILES[0]);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(selectedFile.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-4 text-xs text-slate-800">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <div className="flex items-center gap-2">
            <FolderGit2 className="w-5 h-5 text-indigo-600" />
            <h2 className="font-bold text-sm text-slate-900">Android Java & Cloud Architecture Files</h2>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Production-ready clean architecture: UI → ViewModel → Repository → Secure Backend / Cloud Function → Google Gemini
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full font-bold text-[10px] flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-600" />
            Auth Untouched & Preserved
          </span>
        </div>
      </div>

      {/* Main File Selector + Code Viewer */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
        {/* File List */}
        <div className="md:col-span-4 space-y-1.5 max-h-[500px] overflow-y-auto pr-1">
          {ANDROID_FILES.map((file) => {
            const isSelected = selectedFile.filename === file.filename;
            return (
              <button
                key={file.filename}
                onClick={() => setSelectedFile(file)}
                className={`w-full p-2.5 rounded-xl text-left transition-all border cursor-pointer ${
                  isSelected
                    ? "bg-indigo-50/80 border-indigo-300 shadow-xs"
                    : "bg-slate-50 border-slate-200 hover:bg-slate-100"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[11px] text-slate-900 truncate">
                    {file.filename}
                  </span>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-slate-200 text-slate-700">
                    {file.category}
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 line-clamp-1 mt-0.5">
                  {file.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Code Previewer */}
        <div className="md:col-span-8 bg-slate-900 text-slate-200 rounded-xl overflow-hidden border border-slate-800 flex flex-col">
          <div className="px-4 py-2.5 bg-slate-950/80 border-b border-slate-800 flex items-center justify-between text-[11px]">
            <div className="flex items-center gap-2 font-mono text-slate-300">
              <FileCode className="w-3.5 h-3.5 text-indigo-400" />
              <span>{selectedFile.filename}</span>
            </div>

            <button
              onClick={handleCopy}
              className="flex items-center gap-1 px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-bold transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-white" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3 text-white" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          <div className="p-3.5 overflow-x-auto font-mono text-[11px] leading-relaxed max-h-[460px] text-slate-300">
            <pre>{selectedFile.code}</pre>
          </div>
        </div>
      </div>
    </div>
  );
};
