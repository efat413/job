import React from 'react';
import { Job } from '../types';
import { MapPin, Clock, ArrowUpRight, Bookmark, BookmarkCheck, Pencil, Trash2, Star } from 'lucide-react';

interface JobCardProps {
  key?: string;
  job: Job;
  onViewDetails: (job: Job) => void;
  onApply: (job: Job) => void;
  isApplied: boolean;
  isSaved: boolean;
  onToggleSave: (job: Job) => void;
  isAdmin?: boolean;
  onEdit?: (job: Job) => void;
  onDelete?: (job: Job) => void;
}

export default function JobCard({
  job,
  onViewDetails,
  onApply,
  isApplied,
  isSaved,
  onToggleSave,
  isAdmin = false,
  onEdit,
  onDelete,
}: JobCardProps) {
  const getCategoryColor = (cat: string) => {
    if (cat.includes('software') || cat.includes('engineering') || cat.includes('web')) {
      return 'bg-blue-50 text-blue-700 border-blue-100';
    }
    if (cat.includes('accounting') || cat.includes('business') || cat.includes('sales')) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-100';
    }
    if (cat.includes('marketing') || cat.includes('art') || cat.includes('design')) {
      return 'bg-pink-50 text-pink-700 border-pink-100';
    }
    if (cat.includes('medical') || cat.includes('health') || cat.includes('biotech')) {
      return 'bg-teal-50 text-teal-700 border-teal-100';
    }
    if (cat.includes('education') || cat.includes('nonprofit')) {
      return 'bg-violet-50 text-violet-700 border-violet-100';
    }
    return 'bg-slate-50 text-slate-600 border-slate-150';
  };

  const isLogoUrl = /^(https?:\/\/|data:image\/)/i.test(job.companyLogo || '');
  const isDraft = job.isPublished === false;

  return (
    <div 
      id={`job-card-${job.id}`}
      className={`group relative flex flex-col justify-between bg-white rounded-2xl border p-5 hover:border-emerald-500/40 hover:shadow-lg hover:shadow-slate-100 transition-all duration-300 ${
        isDraft
          ? 'border-dashed border-amber-300 bg-amber-50/20'
          : job.isFeatured
          ? 'border-emerald-300 ring-1 ring-emerald-500/15'
          : 'border-slate-200/80'
      }`}
    >
      <div>
        {/* Admin Quick Action Bar */}
        {isAdmin && (
          <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
            <div className="flex items-center gap-1.5">
              {isDraft ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                  Draft (Hidden)
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700">
                  Live Offer
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onEdit?.(job)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold transition-colors cursor-pointer"
                title="Edit this offer"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => onDelete?.(job)}
                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-colors cursor-pointer"
                title="Remove this offer"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        )}

        {/* Header: Company and Save button */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-slate-50 border border-slate-100 text-2xl overflow-hidden group-hover:bg-emerald-50 group-hover:border-emerald-100 transition-colors">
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
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="font-semibold text-slate-800 text-sm tracking-tight leading-tight truncate">
                  {job.company}
                </h3>
                {job.isFeatured && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 shrink-0">
                    <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                    Featured
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                <span className="truncate">{job.location}</span>
              </div>
            </div>
          </div>
          
          <button 
            onClick={() => onToggleSave(job)}
            className={`p-2 rounded-xl border transition-all shrink-0 cursor-pointer ${
              isSaved 
                ? 'bg-amber-50 border-amber-200 text-amber-500' 
                : 'bg-slate-50 border-slate-100 text-slate-400 hover:text-slate-600 hover:bg-slate-100'
            }`}
            title={isSaved ? "Saved Job" : "Save Job"}
          >
            {isSaved ? <BookmarkCheck className="h-4 w-4 fill-amber-500" /> : <Bookmark className="h-4 w-4" />}
          </button>
        </div>

        {/* Job Title */}
        <h2 className="font-display text-base font-bold text-slate-900 leading-snug hover:text-emerald-600 cursor-pointer transition-colors mb-2" onClick={() => onViewDetails(job)}>
          {job.title}
        </h2>

        {/* Category Pill and Type */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${getCategoryColor(job.category)}`}>
            {job.category}
          </span>
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600 border border-slate-150">
            {job.type}
          </span>
        </div>

        {/* Brief description snippet */}
        <p className="text-xs text-slate-500 line-clamp-2 mb-4">
          {job.description}
        </p>
      </div>

      {/* Footer Details and Buttons */}
      <div className="pt-4 border-t border-slate-100 mt-auto">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center text-emerald-600 font-semibold text-sm">
            <span>{job.salary}</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <Clock className="h-3 w-3" />
            <span>{job.postedDate}</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            id={`btn-details-${job.id}`}
            onClick={() => onViewDetails(job)}
            className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-slate-50 border border-slate-200 rounded-xl hover:bg-slate-100 active:bg-slate-200 transition-all cursor-pointer"
          >
            Details
          </button>
          
          <button
            id={`btn-apply-${job.id}`}
            onClick={() => onApply(job)}
            className={`flex items-center justify-center gap-1 px-3 py-2 text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer ${
              isApplied
                ? 'bg-slate-100 text-slate-500 border border-slate-200'
                : 'bg-emerald-600 text-white border border-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 shadow-emerald-100 hover:shadow-md'
            }`}
          >
            {isApplied ? (
              'Applied ✓'
            ) : (
              <>
                Apply Now
                <ArrowUpRight className="h-3 w-3" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
