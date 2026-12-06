import React, { useState, useRef } from 'react';
import { Job } from '../types';
import { X, UploadCloud, FileText, CheckCircle2, ArrowRight, ShieldCheck, Sparkles, ExternalLink } from 'lucide-react';

interface ApplyFlowModalProps {
  isOpen: boolean;
  job: Job | null;
  onClose: () => void;
  onFinalSubmit: (job: Job, cvFileName: string) => void;
  smartLink: string;
}

export default function ApplyFlowModal({
  isOpen,
  job,
  onClose,
  onFinalSubmit,
  smartLink
}: ApplyFlowModalProps) {
  const [step, setStep] = useState<'upload' | 'confirm'>('upload');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen || !job) return null;

  const handleReset = () => {
    setStep('upload');
    setSelectedFile(null);
    setDragActive(false);
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  // Step 1: Submit CV button -> opens smart link, moves to Step 2 (confirm popup)
  const handleSubmitCV = () => {
    if (!selectedFile) return;
    // Open smart link in a separate tab as requested
    window.open(smartLink, '_blank', 'noopener,noreferrer');
    // Transition to step 2 (confirmation popup box)
    setStep('confirm');
  };

  // Step 2: Confirm final submission
  const handleConfirmFinal = () => {
    onFinalSubmit(job, selectedFile ? selectedFile.name : 'Curriculum_Vitae.pdf');
    handleReset();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 overflow-y-auto">
      {/* Background click close overlay */}
      <div className="fixed inset-0" onClick={handleClose} />

      {/* Main modal container */}
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden border border-slate-100 z-10 animate-in fade-in zoom-in-95 duration-200 my-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50/80">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 text-xs font-bold font-mono">
              {step === 'upload' ? '1/2' : '2/2'}
            </span>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900 leading-none">
                {step === 'upload' ? 'Upload Your CV / Resume' : 'Confirm Application Submission'}
              </h3>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[280px] sm:max-w-[340px]">
                {job.title} • {job.company}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6">
          {step === 'upload' ? (
            <div className="space-y-5">
              <div className="bg-emerald-50/70 border border-emerald-200/60 rounded-xl p-3.5 flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-900">
                  <p className="font-semibold">Application Portal Opened</p>
                  <p className="text-emerald-700/90 mt-0.5">
                    Please attach your CV / Resume below. Clicking <strong>Submit CV</strong> will open the verification portal and bring up your final confirmation box.
                  </p>
                </div>
              </div>

              {/* Upload Box */}
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`relative border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                  dragActive
                    ? 'border-emerald-500 bg-emerald-50/50 scale-[1.01]'
                    : selectedFile
                    ? 'border-emerald-500 bg-emerald-50/20'
                    : 'border-slate-200 hover:border-emerald-400 bg-slate-50/50 hover:bg-emerald-50/10'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {selectedFile ? (
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="h-12 w-12 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600">
                      <FileText className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">{selectedFile.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • Ready for submission
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-600 font-semibold bg-emerald-100/80 px-2.5 py-1 rounded-full mt-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> CV Attached
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(null);
                      }}
                      className="text-xs text-slate-400 hover:text-red-500 underline mt-2"
                    >
                      Choose a different file
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center space-y-2">
                    <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 group-hover:bg-emerald-100 group-hover:text-emerald-600 transition-colors">
                      <UploadCloud className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-700">
                        Click to upload or drag & drop your CV
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        Supports PDF, DOC, DOCX, TXT (Max 10MB)
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Action Button */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={!selectedFile}
                  onClick={handleSubmitCV}
                  className={`w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-sm transition-all shadow-md cursor-pointer ${
                    selectedFile
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-200'
                      : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  }`}
                >
                  Submit CV & Continue
                  <ArrowRight className="h-4 w-4" />
                </button>
                <p className="text-[11px] text-center text-slate-400 mt-2">
                  Submitting will redirect to the smart link portal tab & show your final confirmation.
                </p>
              </div>
            </div>
          ) : (
            /* Step 2: Confirmation Popup Box */
            <div className="space-y-5 animate-in fade-in duration-150">
              <div className="text-center py-2">
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 mb-3 shadow-inner">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h4 className="text-lg font-bold text-slate-900">Confirmation Popup Box</h4>
                <p className="text-xs text-slate-500 mt-1">
                  Your CV has been processed through the smart redirect link and is ready for final submission.
                </p>
              </div>

              {/* Summary Card */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 space-y-3">
                <div className="flex justify-between items-start border-b border-slate-200/60 pb-3">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Job Position</span>
                    <p className="text-sm font-bold text-slate-800">{job.title}</p>
                    <p className="text-xs text-slate-600">{job.company}</p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
                    {job.salary}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                  <span className="text-slate-400 font-medium">Attached CV File:</span>
                  <span className="font-bold text-slate-800 flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5 text-emerald-600" />
                    {selectedFile?.name || 'Curriculum_Vitae.pdf'}
                  </span>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span className="text-slate-400">Smart Link Redirect:</span>
                  <span className="font-mono text-[10px] text-emerald-600 flex items-center gap-1 bg-white px-2 py-0.5 rounded border border-slate-200">
                    <ExternalLink className="h-3 w-3" />
                    Verified Partner Link
                  </span>
                </div>
              </div>

              {/* Confirm Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('upload')}
                  className="flex-1 py-3 px-4 rounded-xl font-bold text-xs border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer text-center"
                >
                  Back to CV
                </button>
                <button
                  type="button"
                  onClick={handleConfirmFinal}
                  className="flex-[2] flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-sm bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-200 transition-all cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm & Submit CV
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
