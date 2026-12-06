import React from 'react';
import { Job } from '../types';
import { X, MapPin, Clock, Briefcase, ChevronRight, CheckCircle2, ArrowUpRight, Share2 } from 'lucide-react';

interface JobDetailModalProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
  onApply: (job: Job) => void;
  isApplied: boolean;
}

export default function JobDetailModal({ job, isOpen, onClose, onApply, isApplied }: JobDetailModalProps) {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen || !job) return null;

  const isLogoUrl = /^(https?:\/\/|data:image\/)/i.test(job.companyLogo || '');

  return (
    <div id="job-detail-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 sm:p-6">
      {/* Background overlay click closer */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Main modal body */}
      <div 
        id="job-detail-modal"
        className="relative flex flex-col max-h-[90vh] w-full max-w-2xl bg-white rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header toolbar */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-xs font-semibold text-slate-500 tracking-wide uppercase font-mono">Job Details & Specifications</span>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/50 hover:text-slate-700 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 custom-scrollbar">
          {/* Main Title card */}
          <div className="mb-6">
            <div className="flex items-center gap-4 mb-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-100 border border-slate-200 text-3xl overflow-hidden">
                {isLogoUrl ? (
                  <img
                    src={job.companyLogo}
                    alt={job.company}
                    className="h-full w-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  job.companyLogo || '💼'
                )}
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-700 leading-tight">{job.company}</h3>
                <div className="flex items-center gap-3 text-sm text-slate-500 mt-1">
                  <span className="flex items-center gap-1">
                    <MapPin className="h-4 w-4 text-slate-400" />
                    {job.location}
                  </span>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center gap-1 font-medium text-emerald-600">
                    {job.salary}
                  </span>
                </div>
              </div>
            </div>

            <h1 className="font-display text-2xl font-bold text-slate-900 leading-snug">
              {job.title}
            </h1>

            <div className="flex flex-wrap items-center gap-2 mt-3">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                Category: {job.category}
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-150">
                {job.type}
              </span>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                100% Remote Opportunity
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="mb-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-2 font-mono">Job Overview</h2>
            <p className="text-slate-600 text-sm leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-xl border border-slate-100">
              {job.description}
            </p>
          </div>

          {/* Key Requirements */}
          <div className="mb-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3 font-mono">Core Qualifications</h2>
            <ul className="space-y-2.5">
              {job.requirements.map((req, index) => (
                <li key={index} className="flex items-start gap-3 text-slate-600 text-sm">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Responsibilities */}
          <div className="mb-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3 font-mono">Key Responsibilities</h2>
            <ul className="space-y-2.5">
              {job.responsibilities.map((resp, index) => (
                <li key={index} className="flex items-start gap-3 text-slate-600 text-sm">
                  <ChevronRight className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5" />
                  <span>{resp}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Benefits */}
          <div className="mb-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-3 font-mono">Compensation & Perks</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {job.benefits.map((benefit, index) => (
                <div key={index} className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-100 bg-white shadow-xs">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 text-sm">
                    ✦
                  </span>
                  <span className="text-slate-700 text-xs font-semibold">{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="border-t border-slate-100 p-6 bg-slate-50/70">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Clock className="h-4 w-4" />
              <span>Posted {job.postedDate} • Click redirect secure token verification.</span>
            </div>
            
            <div className="flex gap-3 w-full sm:w-auto">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="flex items-center justify-center gap-1.5 px-3 py-3 text-slate-500 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:text-slate-700 transition-all shadow-xs cursor-pointer"
                title="Share Job"
              >
                <Share2 className="h-4 w-4" />
                {copied && <span className="text-xs font-semibold text-emerald-600">Copied!</span>}
              </button>
              
              <button
                id="modal-btn-apply"
                onClick={() => onApply(job)}
                className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold rounded-xl transition-all shadow-md cursor-pointer ${
                  isApplied
                    ? 'bg-slate-100 text-slate-500 border border-slate-200'
                    : 'bg-emerald-600 text-white border border-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 shadow-emerald-200'
                }`}
              >
                {isApplied ? (
                  'Applied (Tracked on Dashboard)'
                ) : (
                  <>
                    Apply Now
                    <ArrowUpRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
