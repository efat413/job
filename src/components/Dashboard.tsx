import React, { useState } from 'react';
import { Application, ApplicationStatus, JobType } from '../types';
import { CATEGORIES, CPC_URL } from '../data/jobs';
import { 
  BarChart3, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  Calendar, 
  Plus, 
  Trash2, 
  Edit3, 
  FileText, 
  Globe, 
  ExternalLink, 
  SlidersHorizontal,
  ChevronDown,
  Info
} from 'lucide-react';

interface DashboardProps {
  applications: Application[];
  onUpdateStatus: (id: string, status: ApplicationStatus) => void;
  onUpdateNotes: (id: string, notes: string) => void;
  onDeleteApplication: (id: string) => void;
  onAddApplication: (app: Omit<Application, 'id' | 'appliedDate'>) => void;
  cpcClickCount: number;
  cpcLog: string[];
}

export default function Dashboard({ 
  applications, 
  onUpdateStatus, 
  onUpdateNotes, 
  onDeleteApplication, 
  onAddApplication,
  cpcClickCount,
  cpcLog
}: DashboardProps) {
  
  // Local state for modal to add a manual/custom job application
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCompany, setNewCompany] = useState('');
  const [newCategory, setNewCategory] = useState(CATEGORIES[0]);
  const [newSalary, setNewSalary] = useState('$5,400 - $7,000 / mo');
  const [newNotes, setNewNotes] = useState('');
  const [newStatus, setNewStatus] = useState<ApplicationStatus>('Applied');
  const [newLink, setNewLink] = useState(CPC_URL);

  // Filter local view state
  const [viewFilter, setViewFilter] = useState<ApplicationStatus | 'All'>('All');

  // Counts of applications in various stages
  const countByStatus = (status: ApplicationStatus) => {
    return applications.filter(a => a.status === status).length;
  };

  const filteredApplications = viewFilter === 'All' 
    ? applications 
    : applications.filter(a => a.status === viewFilter);

  // Handle manual additions
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newCompany.trim()) {
      alert('Please fill out the Job Title and Company fields.');
      return;
    }

    onAddApplication({
      jobTitle: newTitle,
      company: newCompany,
      category: newCategory,
      salary: newSalary,
      notes: newNotes,
      status: newStatus,
      cpcLink: newLink
    });

    // Reset fields
    setNewTitle('');
    setNewCompany('');
    setNewNotes('');
    setNewLink(CPC_URL);
    setIsAddOpen(false);
  };

  // Helper colors for status badges
  const getStatusBadgeStyle = (status: ApplicationStatus) => {
    switch (status) {
      case 'Applied':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Reviewing':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'Interviewing':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Offer':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'Rejected':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Archived':
        return 'bg-slate-100 text-slate-600 border-slate-300';
      default:
        return 'bg-slate-50 text-slate-500';
    }
  };

  return (
    <div id="dashboard-workspace" className="space-y-6">
      
      {/* Visual Analytics Widgets Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">Total Tracked</span>
            <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600"><Clock className="h-4 w-4" /></span>
          </div>
          <p className="text-3xl font-display font-bold text-slate-900">{applications.length}</p>
          <span className="text-[11px] font-medium text-emerald-600 mt-1 block">Active pipelines</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">Interviews</span>
            <span className="p-1.5 rounded-lg bg-amber-50 text-amber-600"><Calendar className="h-4 w-4" /></span>
          </div>
          <p className="text-3xl font-display font-bold text-slate-900">{countByStatus('Interviewing')}</p>
          <span className="text-[11px] font-medium text-amber-600 mt-1 block">Meetings scheduled</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">Offers</span>
            <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600"><CheckCircle2 className="h-4 w-4" /></span>
          </div>
          <p className="text-3xl font-display font-bold text-slate-900">{countByStatus('Offer')}</p>
          <span className="text-[11px] font-bold text-emerald-600 mt-1 block">Congratulations! 🎉</span>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider font-mono">CPC Sync Pings</span>
            <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600 animate-pulse"><Globe className="h-4 w-4" /></span>
          </div>
          <p className="text-3xl font-display font-bold text-slate-900">{cpcClickCount}</p>
          <span className="text-[11px] font-medium text-indigo-600 mt-1 block">Tracking active</span>
        </div>
      </div>

      {/* CPC Backend Integration & Logging Panel */}
      <div id="cpc-telemetry-panel" className="bg-slate-900 rounded-2xl p-5 text-slate-100 border border-slate-800 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-slate-100">CPC Backend Redirect Tracker</h3>
              <p className="text-xs text-slate-400">Integrated seamlessly with AssistedTogether CPC URL endpoints.</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span>
            SYNC STATUS: ACTIVE
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
          <div className="md:col-span-2 space-y-2 bg-slate-950/80 p-3.5 rounded-xl border border-slate-800">
            <div className="flex justify-between border-b border-slate-800 pb-1.5 text-[11px] text-slate-500 font-bold">
              <span>Target Endpoints</span>
              <span className="text-emerald-400">Secure Token Connected</span>
            </div>
            <div className="truncate text-slate-300">
              <span className="text-indigo-400">CPC Link:</span> {CPC_URL}
            </div>
            <div className="text-[11px] text-slate-400 leading-relaxed">
              When users hit <strong>Apply</strong> or <strong>Secured Portal</strong>, the click registers with this verified CPC token and updates their dashboard record simultaneously.
            </div>
          </div>

          <div className="bg-slate-950/80 p-3.5 rounded-xl border border-slate-800 flex flex-col justify-between">
            <div className="text-[11px] text-slate-500 font-bold border-b border-slate-800 pb-1.5">Telemetry log</div>
            <div className="flex-1 overflow-y-auto max-h-[60px] custom-scrollbar space-y-1 mt-2 text-[10px] text-slate-400">
              {cpcLog.length === 0 ? (
                <span className="text-slate-600">No clicks registered this session. Apply to trigger.</span>
              ) : (
                cpcLog.map((log, i) => (
                  <div key={i} className="flex items-center gap-1">
                    <span className="text-emerald-500">✓</span>
                    <span className="truncate">{log}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Board Work Area */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        {/* Board Actions Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 border-b border-slate-100 bg-slate-50/50">
          <div className="flex flex-wrap items-center gap-1.5">
            <button 
              onClick={() => setViewFilter('All')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                viewFilter === 'All' 
                  ? 'bg-emerald-600 text-white border-emerald-600' 
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              All ({applications.length})
            </button>
            <button 
              onClick={() => setViewFilter('Applied')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                viewFilter === 'Applied' 
                  ? 'bg-blue-600 text-white border-blue-600' 
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Applied ({countByStatus('Applied')})
            </button>
            <button 
              onClick={() => setViewFilter('Reviewing')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                viewFilter === 'Reviewing' 
                  ? 'bg-purple-600 text-white border-purple-600' 
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Reviewing ({countByStatus('Reviewing')})
            </button>
            <button 
              onClick={() => setViewFilter('Interviewing')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                viewFilter === 'Interviewing' 
                  ? 'bg-amber-600 text-white border-amber-600' 
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Interviewing ({countByStatus('Interviewing')})
            </button>
            <button 
              onClick={() => setViewFilter('Offer')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                viewFilter === 'Offer' 
                  ? 'bg-emerald-600 text-white border-emerald-600' 
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Offer ({countByStatus('Offer')})
            </button>
          </div>

          <button
            id="btn-add-application"
            onClick={() => setIsAddOpen(true)}
            className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 rounded-xl transition-all shadow-md shadow-emerald-100 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            Add Application
          </button>
        </div>

        {/* Board Applications List */}
        <div className="divide-y divide-slate-100 p-0">
          {filteredApplications.length === 0 ? (
            <div className="text-center py-16 px-4">
              <FileText className="h-12 w-12 text-slate-300 mx-auto mb-3" />
              <h3 className="font-display font-bold text-slate-700">No applications found</h3>
              <p className="text-slate-400 text-xs mt-1 max-w-sm mx-auto">
                {viewFilter === 'All' 
                  ? "You haven't applied for any remote career positions yet. Find a job in the catalog and click Apply!" 
                  : `You don't currently have any job applications tagged as "${viewFilter}".`}
              </p>
            </div>
          ) : (
            filteredApplications.map((app) => (
              <div 
                key={app.id} 
                id={`app-item-${app.id}`}
                className="p-5 hover:bg-slate-50/70 transition-all flex flex-col md:flex-row md:items-start justify-between gap-4"
              >
                {/* Info and Titles */}
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-display font-bold text-slate-900 text-base">{app.jobTitle}</h4>
                    <span className="text-slate-300">•</span>
                    <span className="font-semibold text-slate-600 text-sm">{app.company}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                      {app.category}
                    </span>
                    {app.salary && (
                      <span className="font-medium text-slate-700">
                        Est: {app.salary}
                      </span>
                    )}
                    <span>•</span>
                    <span className="flex items-center gap-1 font-medium text-slate-400">
                      <Calendar className="h-3.5 w-3.5" />
                      Tracked {app.appliedDate}
                    </span>
                  </div>

                  {/* Notes Field */}
                  <div className="mt-3 bg-white border border-slate-150 p-3 rounded-xl shadow-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <Edit3 className="h-3 w-3 text-slate-400" />
                        Candidate Notes
                      </span>
                    </div>
                    <textarea
                      id={`notes-textarea-${app.id}`}
                      value={app.notes}
                      onChange={(e) => onUpdateNotes(app.id, e.target.value)}
                      placeholder="Add personal interview schedule, followup reminders, or contact details..."
                      className="w-full text-xs text-slate-600 bg-transparent border-0 focus:ring-0 p-0 h-10 resize-none font-sans"
                    />
                  </div>
                </div>

                {/* Status Modifiers and Action Buttons */}
                <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-start gap-3 border-t md:border-t-0 border-slate-100 pt-3 md:pt-0 shrink-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-400">Stage:</span>
                    
                    <div className="relative inline-block text-left">
                      <select
                        id={`status-select-${app.id}`}
                        value={app.status}
                        onChange={(e) => onUpdateStatus(app.id, e.target.value as ApplicationStatus)}
                        className={`text-xs font-bold px-3 py-1.5 pr-8 rounded-xl border shadow-2xs appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500/30 ${getStatusBadgeStyle(app.status)}`}
                      >
                        <option value="Applied">Applied</option>
                        <option value="Reviewing">Reviewing</option>
                        <option value="Interviewing">Interviewing</option>
                        <option value="Offer">Offered 🎉</option>
                        <option value="Rejected">Rejected</option>
                        <option value="Archived">Archived</option>
                      </select>
                      <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-slate-400 pointer-events-none" />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {app.cpcLink && (
                      <a
                        href={app.cpcLink}
                        target="_blank"
                        rel="noreferrer"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-colors"
                        title="Open CPC Link"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                    <button
                      id={`btn-delete-app-${app.id}`}
                      onClick={() => onDeleteApplication(app.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-400 hover:text-red-600 hover:border-red-200 hover:bg-red-50/50 transition-colors"
                      title="Remove Tracker"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

              </div>
            ))
          )}
        </div>
      </div>

      {/* Manual Add Custom Job Application Modal Backdrop */}
      {isAddOpen && (
        <div id="add-modal-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4">
          <div className="absolute inset-0" onClick={() => setIsAddOpen(false)} />
          
          <div 
            id="add-modal"
            className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-200"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4 bg-slate-50">
              <h3 className="font-display font-bold text-slate-900">Track Custom Job Opportunity</h3>
              <button 
                onClick={() => setIsAddOpen(false)} 
                className="text-slate-400 hover:text-slate-600"
              >
                <XCircle className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Job Title *</label>
                <input
                  id="input-add-title"
                  type="text"
                  required
                  placeholder="e.g. Lead Devops Architect"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-sm px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Company Name *</label>
                  <input
                    id="input-add-company"
                    type="text"
                    required
                    placeholder="e.g. Acme Corp"
                    value={newCompany}
                    onChange={(e) => setNewCompany(e.target.value)}
                    className="w-full text-sm px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Monthly Salary Range</label>
                  <input
                    id="input-add-salary"
                    type="text"
                    placeholder="e.g. $5,000 - $7,000 / mo"
                    value={newSalary}
                    onChange={(e) => setNewSalary(e.target.value)}
                    className="w-full text-sm px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Category</label>
                  <select
                    id="input-add-category"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full text-sm px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50 appearance-none cursor-pointer"
                  >
                    {CATEGORIES.map((cat, i) => (
                      <option key={i} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Initial Status</label>
                  <select
                    id="input-add-status"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as ApplicationStatus)}
                    className="w-full text-sm px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50 appearance-none cursor-pointer"
                  >
                    <option value="Applied">Applied</option>
                    <option value="Reviewing">Reviewing</option>
                    <option value="Interviewing">Interviewing</option>
                    <option value="Offer">Offered 🎉</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Action CPC Referral URL</label>
                <input
                  id="input-add-link"
                  type="text"
                  placeholder="Insert CPC tracking link"
                  value={newLink}
                  onChange={(e) => setNewLink(e.target.value)}
                  className="w-full text-xs font-mono px-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1 font-mono">Personal Notes</label>
                <textarea
                  id="input-add-notes"
                  placeholder="Interview times, contacts, or follow-up plans..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full text-sm px-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 bg-slate-50 h-20 resize-none"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddOpen(false)}
                  className="flex-1 py-3 text-sm font-semibold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  id="btn-submit-manual-app"
                  type="submit"
                  className="flex-1 py-3 text-sm font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-colors"
                >
                  Save Opportunity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
