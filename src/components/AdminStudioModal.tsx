import React, { useState, useEffect } from 'react';
import { AuthStatus, Job, JobType, SessionUser, SiteSettings } from '../types';
import { MOCK_JOBS } from '../data/jobs';
import {
  deleteOfferById,
  saveSiteSettings,
  syncStarterOffers,
  upsertOffer,
} from '../lib/api';
import {
  X,
  Plus,
  Pencil,
  Trash2,
  Save,
  Globe,
  Briefcase,
  Tag,
  Cloud,
  Search,
  Sparkles,
  Eye,
  EyeOff,
  RotateCcw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  UploadCloud,
  ShieldCheck,
  Star,
  Layers,
  KeyRound,
  Database,
} from 'lucide-react';

export type StudioTab = 'offers' | 'branding' | 'categories' | 'cloudflare';

interface AdminStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: StudioTab;
  initialEditJob?: Job | null;
  currentUser: SessionUser;
  authToken: string;
  authStatus: AuthStatus;
  siteSettings: SiteSettings;
  defaultSiteSettings: SiteSettings;
  allJobs: Job[];
  cloudOfferIds: Set<string>;
  onDataChanged: () => Promise<void> | void;
  onNotify: (msg: string) => void;
}

const EMPTY_JOB_FORM = (defaultCategory: string, defaultSmartLink: string): Omit<Job, 'id'> => ({
  title: '',
  company: '',
  companyLogo: '💼',
  category: defaultCategory || 'software / qa / dba',
  salary: '$3,500 - $5,500 / mo',
  type: 'Full-time',
  location: 'Remote (Worldwide)',
  postedDate: 'Just now',
  description: '',
  requirements: ['Strong communication skills', 'Reliable internet connection'],
  responsibilities: ['Collaborate with global remote team', 'Deliver weekly project milestones'],
  benefits: ['100% remote flexibility', 'Competitive monthly compensation'],
  cpcLink: defaultSmartLink,
  isPublished: true,
  isFeatured: false,
});

const EMOJI_PRESETS = ['💼', '🚀', '💻', '🌐', '📊', '🎓', '🎨', '🛡️', '⚡', '📱', '✍️', '🏥'];

function sanitizeClientUrl(raw: string): string {
  const s = raw.trim();
  if (!s) return '';
  if (/^https?:\/\//i.test(s)) return s;
  return '';
}

export default function AdminStudioModal({
  isOpen,
  onClose,
  initialTab = 'offers',
  initialEditJob = null,
  currentUser,
  authToken,
  authStatus,
  siteSettings,
  defaultSiteSettings,
  allJobs,
  cloudOfferIds,
  onDataChanged,
  onNotify,
}: AdminStudioModalProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>(initialTab);
  const [saving, setSaving] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Branding & Settings Form State
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [newSectorInput, setNewSectorInput] = useState('');

  // Offers Form State
  const [offerSearch, setOfferSearch] = useState('');
  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [isOfferFormOpen, setIsOfferFormOpen] = useState(false);
  const [offerForm, setOfferForm] = useState<Omit<Job, 'id'>>(
    EMPTY_JOB_FORM(siteSettings.categories[0] || 'software / qa / dba', siteSettings.defaultSmartLink)
  );
  const [reqText, setReqText] = useState('');
  const [respText, setRespText] = useState('');
  const [benText, setBenText] = useState('');

  useEffect(() => {
    if (isOpen) {
      setSettingsDraft(siteSettings);
      setActiveTab(initialTab);
      setStatusError(null);
      if (initialEditJob) {
        startEditingOffer(initialEditJob);
      } else {
        setIsOfferFormOpen(false);
        setEditingOfferId(null);
      }
    }
  }, [isOpen, initialTab, initialEditJob, siteSettings]);

  if (!isOpen) return null;

  const startEditingOffer = (job: Job) => {
    setActiveTab('offers');
    setEditingOfferId(job.id ? job.id : null);
    setOfferForm({
      title: job.title,
      company: job.company,
      companyLogo: job.companyLogo || '💼',
      category: job.category,
      salary: job.salary,
      type: job.type,
      location: job.location,
      postedDate: job.postedDate,
      description: job.description,
      requirements: job.requirements || [],
      responsibilities: job.responsibilities || [],
      benefits: job.benefits || [],
      cpcLink: job.cpcLink || siteSettings.defaultSmartLink,
      isPublished: job.isPublished !== false,
      isFeatured: Boolean(job.isFeatured),
    });
    setReqText((job.requirements || []).join('\n'));
    setRespText((job.responsibilities || []).join('\n'));
    setBenText((job.benefits || []).join('\n'));
    setIsOfferFormOpen(true);
    setStatusError(null);
  };

  const startNewOffer = () => {
    const fresh = EMPTY_JOB_FORM(
      settingsDraft.categories[0] || 'software / qa / dba',
      settingsDraft.defaultSmartLink
    );
    setEditingOfferId(null);
    setOfferForm(fresh);
    setReqText(fresh.requirements.join('\n'));
    setRespText(fresh.responsibilities.join('\n'));
    setBenText(fresh.benefits.join('\n'));
    setIsOfferFormOpen(true);
    setStatusError(null);
  };

  const persistSiteSettings = async (nextSettings: SiteSettings, successMsg: string) => {
    setSaving(true);
    setStatusError(null);
    try {
      const cleanPayload: SiteSettings = {
        ...nextSettings,
        logoUrl: sanitizeClientUrl(nextSettings.logoUrl),
        defaultSmartLink: sanitizeClientUrl(nextSettings.defaultSmartLink),
      };
      await saveSiteSettings(cleanPayload, authToken);
      await onDataChanged();
      onNotify(successMsg);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to save site settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusError(null);

    try {
      const parsedLines = (raw: string) =>
        raw
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean);

      const safeLink = sanitizeClientUrl(offerForm.cpcLink) || sanitizeClientUrl(settingsDraft.defaultSmartLink);

      const res = await upsertOffer(
        {
          ...(editingOfferId ? { id: editingOfferId } : {}),
          ...offerForm,
          cpcLink: safeLink,
          requirements: parsedLines(reqText),
          responsibilities: parsedLines(respText),
          benefits: parsedLines(benText),
        },
        authToken
      );

      // Unhide if previously hidden starter offer
      if (res.offer?.id && settingsDraft.hiddenOfferIds.includes(res.offer.id)) {
        const updatedHidden = settingsDraft.hiddenOfferIds.filter((id) => id !== res.offer.id);
        await saveSiteSettings({ ...settingsDraft, hiddenOfferIds: updatedHidden }, authToken);
      }

      await onDataChanged();
      onNotify(editingOfferId ? `Updated "${offerForm.title}"!` : `Published "${offerForm.title}"!`);
      setIsOfferFormOpen(false);
      setEditingOfferId(null);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Could not save offer.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleOfferPublish = async (job: Job) => {
    setSaving(true);
    setStatusError(null);
    try {
      const nextPublished = job.isPublished === false;
      await upsertOffer(
        {
          ...job,
          id: job.id,
          isPublished: nextPublished,
        },
        authToken
      );
      await onDataChanged();
      onNotify(nextPublished ? `Published "${job.title}".` : `Moved "${job.title}" to drafts.`);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to update offer status.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOffer = async (job: Job) => {
    setSaving(true);
    setStatusError(null);
    const isStarter = MOCK_JOBS.some((m) => m.id === job.id);

    try {
      if (cloudOfferIds.has(job.id)) {
        await deleteOfferById(job.id, authToken);
      }
      if (isStarter && !settingsDraft.hiddenOfferIds.includes(job.id)) {
        const nextHidden = [...settingsDraft.hiddenOfferIds, job.id].slice(0, 100);
        const nextSettings = { ...settingsDraft, hiddenOfferIds: nextHidden };
        setSettingsDraft(nextSettings);
        await saveSiteSettings(nextSettings, authToken);
      }
      await onDataChanged();
      onNotify(`Removed "${job.title}" from listings.`);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to remove offer.');
    } finally {
      setSaving(false);
    }
  };

  const handleImportStarterOffers = async () => {
    setSaving(true);
    setStatusError(null);
    try {
      const toSync = MOCK_JOBS.filter(
        (starter) =>
          !cloudOfferIds.has(starter.id) && !settingsDraft.hiddenOfferIds.includes(starter.id)
      ).map((starter) => ({
        ...starter,
        cpcLink: settingsDraft.defaultSmartLink || starter.cpcLink,
        isPublished: true,
        isFeatured: false,
      }));

      if (toSync.length === 0) {
        onNotify('All starter offers are already synced in your database.');
        setSaving(false);
        return;
      }

      const res = await syncStarterOffers(toSync, authToken);
      await onDataChanged();
      onNotify(`Synced ${res.inserted} starter offers to database!`);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to sync starter offers.');
    } finally {
      setSaving(false);
    }
  };

  // KPI Metrics
  const publishedCount = allJobs.filter((j) => j.isPublished !== false).length;
  const draftCount = allJobs.filter((j) => j.isPublished === false).length;
  const featuredCount = allJobs.filter((j) => Boolean(j.isFeatured)).length;
  const cloudCount = cloudOfferIds.size;

  const filteredOffers = allJobs.filter((j) => {
    const q = offerSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      j.title.toLowerCase().includes(q) ||
      j.company.toLowerCase().includes(q) ||
      j.category.toLowerCase().includes(q)
    );
  });

  const navItems: { id: StudioTab; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'offers', label: 'Manage Offers', desc: 'Add, edit & feature jobs', icon: Briefcase },
    { id: 'branding', label: 'Website & Hero', desc: 'Brand, texts & live preview', icon: Globe },
    { id: 'categories', label: 'Links & Sectors', desc: 'Smart link & categories', icon: Tag },
    { id: 'cloudflare', label: 'Cloudflare & DB', desc: 'D1 & secret status', icon: Cloud },
  ];

  const isOfferLogoUrl = /^(https?:\/\/|data:image\/)/i.test(offerForm.companyLogo || '');

  return (
    <div id="admin-studio-backdrop" className="fixed inset-0 z-50 flex items-center justify-center bg-[#011d3c]/70 backdrop-blur-xs p-2 sm:p-5">
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative flex flex-col lg:flex-row w-full max-w-6xl h-[92vh] bg-slate-50 rounded-3xl shadow-2xl border border-slate-200 overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200">
        
        {/* LEFT SIDEBAR (Desktop) / TOP HEADER (Mobile) — Theme Deep Navy #011d3c + Grid */}
        <aside className="relative bg-[#011d3c] text-white lg:w-68 shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-800 overflow-hidden">
          <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:22px_22px] pointer-events-none" />

          {/* Studio Header */}
          <div className="relative z-10 flex items-center justify-between px-5 py-4 lg:py-5 border-b border-white/10">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#01b787]/20 text-[#01b787] border border-[#01b787]/35">
                <Sparkles className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-sm sm:text-base font-bold leading-tight text-white truncate">
                  {settingsDraft.brandFirst}{' '}
                  <span className="text-[#01b787]">Studio</span>
                </h2>
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Admin Control Panel
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="relative z-10 flex lg:flex-col gap-1.5 p-3 overflow-x-auto lg:overflow-x-visible lg:flex-1">
            {navItems.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setStatusError(null);
                  }}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-left whitespace-nowrap lg:whitespace-normal transition-all cursor-pointer shrink-0 ${
                    active
                      ? 'bg-[#01b787] text-white shadow-lg shadow-emerald-950/30'
                      : 'text-slate-300 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-white' : 'text-[#01b787]'}`} />
                  <div>
                    <span className="block text-xs font-bold leading-tight">{tab.label}</span>
                    <span className={`hidden lg:block text-[10px] mt-0.5 ${active ? 'text-emerald-50' : 'text-slate-400'}`}>
                      {tab.desc}
                    </span>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Signed-in Admin Card in Sidebar Footer (Desktop) */}
          <div className="relative z-10 hidden lg:block p-4 m-3 rounded-2xl bg-white/5 border border-white/10 space-y-2">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#01b787] animate-pulse" />
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-300 font-bold">
                Authenticated Session
              </span>
            </div>
            <p className="text-xs font-semibold text-white truncate">{currentUser.email}</p>
            <p className="text-[10px] text-slate-400">
              {authStatus.adminConfigured ? 'Cloudflare Secret / Owner Active' : 'Preview Session'}
            </p>
          </div>
        </aside>

        {/* RIGHT MAIN CONTENT */}
        <div className="flex-1 flex flex-col min-w-0 min-h-0">
          {/* Desktop Top Workspace Bar */}
          <div className="flex items-center justify-between px-5 sm:px-7 py-4 bg-white border-b border-slate-200 shrink-0">
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#011d3c]">
                {navItems.find((n) => n.id === activeTab)?.label}
              </h3>
              <p className="text-xs text-slate-500">
                Changes save straight to your Cloudflare D1 / SQLite database and go live immediately.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="hidden lg:flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
              Close
            </button>
          </div>

          {/* Error Banner */}
          {statusError && (
            <div className="mx-5 sm:mx-7 mt-4 flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl p-3 shrink-0">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{statusError}</span>
            </div>
          )}

          {/* Scrollable Tab Workspace */}
          <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-6 custom-scrollbar">
            
            {/* TAB 1: OFFERS MANAGER */}
            {activeTab === 'offers' && (
              <>
                {/* KPI Summary Row */}
                {!isOfferFormOpen && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        Live Offers
                      </span>
                      <span className="font-display text-2xl font-extrabold text-[#011d3c] mt-1 block">
                        {publishedCount}
                      </span>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        Saved in DB
                      </span>
                      <span className="font-display text-2xl font-extrabold text-[#01b787] mt-1 block">
                        {cloudCount}
                      </span>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        Featured
                      </span>
                      <span className="font-display text-2xl font-extrabold text-amber-600 mt-1 block">
                        {featuredCount}
                      </span>
                    </div>
                    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs">
                      <span className="block text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        Drafts
                      </span>
                      <span className="font-display text-2xl font-extrabold text-slate-500 mt-1 block">
                        {draftCount}
                      </span>
                    </div>
                  </div>
                )}

                {isOfferFormOpen ? (
                  <form onSubmit={handleSaveOffer} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-2xs">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                      <h3 className="font-display text-base font-bold text-[#011d3c]">
                        {editingOfferId ? 'Edit Offer Details' : 'Create New Offer'}
                      </h3>
                      <button
                        type="button"
                        onClick={() => setIsOfferFormOpen(false)}
                        className="text-xs font-semibold text-slate-600 hover:text-[#011d3c] px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                      >
                        Back to Offers List
                      </button>
                    </div>

                    {/* Live Mini Card Preview */}
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-12 w-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-2xl shrink-0 overflow-hidden">
                          {isOfferLogoUrl ? (
                            <img
                              src={offerForm.companyLogo}
                              alt="Preview"
                              className="h-full w-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          ) : (
                            offerForm.companyLogo || '💼'
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-700 truncate">
                              {offerForm.company || 'Company Name'}
                            </span>
                            {offerForm.isFeatured && (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800">
                                <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                                Featured
                              </span>
                            )}
                          </div>
                          <p className="font-display text-sm font-bold text-[#011d3c] truncate">
                            {offerForm.title || 'New Offer Title'}
                          </p>
                          <p className="text-xs font-semibold text-[#01b787]">
                            {offerForm.salary || '$3,500 - $5,500 / mo'}
                          </p>
                        </div>
                      </div>
                      <span className="hidden sm:inline-block px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-600 shrink-0">
                        {offerForm.type}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                          Offer / Job Title *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={150}
                          value={offerForm.title}
                          onChange={(e) => setOfferForm({ ...offerForm, title: e.target.value })}
                          placeholder="e.g. Remote Senior Product Designer"
                          className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                          Company / Partner Name *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={100}
                          value={offerForm.company}
                          onChange={(e) => setOfferForm({ ...offerForm, company: e.target.value })}
                          placeholder="e.g. CloudCraft Studio"
                          className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                          Logo (Emoji or Image URL)
                        </label>
                        <div className="space-y-1.5">
                          <input
                            type="text"
                            required
                            maxLength={500}
                            value={offerForm.companyLogo}
                            onChange={(e) => setOfferForm({ ...offerForm, companyLogo: e.target.value })}
                            placeholder="💼 or https://..."
                            className="w-full text-sm px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                          />
                          <div className="flex flex-wrap gap-1">
                            {EMOJI_PRESETS.map((em) => (
                              <button
                                key={em}
                                type="button"
                                onClick={() => setOfferForm({ ...offerForm, companyLogo: em })}
                                className="h-7 w-7 rounded-lg border border-slate-200 hover:bg-emerald-50 hover:border-emerald-200 text-sm flex items-center justify-center cursor-pointer"
                              >
                                {em}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                          Category *
                        </label>
                        <select
                          value={offerForm.category}
                          onChange={(e) => setOfferForm({ ...offerForm, category: e.target.value })}
                          className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                        >
                          {settingsDraft.categories.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                          {!settingsDraft.categories.includes(offerForm.category) && (
                            <option value={offerForm.category}>{offerForm.category}</option>
                          )}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                          Monthly Salary / Compensation *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={100}
                          value={offerForm.salary}
                          onChange={(e) => setOfferForm({ ...offerForm, salary: e.target.value })}
                          placeholder="e.g. $4,500 - $6,500 / mo"
                          className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                          Job Type *
                        </label>
                        <select
                          value={offerForm.type}
                          onChange={(e) => setOfferForm({ ...offerForm, type: e.target.value as JobType })}
                          className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                        >
                          <option value="Full-time">Full-time</option>
                          <option value="Part-time">Part-time</option>
                          <option value="Contract">Contract</option>
                          <option value="Freelance">Freelance</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                          Location *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={120}
                          value={offerForm.location}
                          onChange={(e) => setOfferForm({ ...offerForm, location: e.target.value })}
                          placeholder="e.g. Remote (Global / Worldwide)"
                          className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                          Posted Label *
                        </label>
                        <input
                          type="text"
                          required
                          maxLength={60}
                          value={offerForm.postedDate}
                          onChange={(e) => setOfferForm({ ...offerForm, postedDate: e.target.value })}
                          placeholder="e.g. Just now, 2 hours ago"
                          className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                          Offer Smart Link URL
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setOfferForm({ ...offerForm, cpcLink: settingsDraft.defaultSmartLink })
                          }
                          className="text-[11px] font-semibold text-[#01b787] hover:underline cursor-pointer"
                        >
                          Use Site Default Link
                        </button>
                      </div>
                      <input
                        type="url"
                        maxLength={500}
                        value={offerForm.cpcLink}
                        onChange={(e) => setOfferForm({ ...offerForm, cpcLink: e.target.value })}
                        placeholder="https://..."
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787] font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                        Overview Description *
                      </label>
                      <textarea
                        required
                        rows={3}
                        maxLength={4000}
                        value={offerForm.description}
                        onChange={(e) => setOfferForm({ ...offerForm, description: e.target.value })}
                        placeholder="Describe the role, responsibilities, and ideal candidate..."
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                          Requirements (1 per line)
                        </label>
                        <textarea
                          rows={4}
                          value={reqText}
                          onChange={(e) => setReqText(e.target.value)}
                          className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                          Responsibilities (1 per line)
                        </label>
                        <textarea
                          rows={4}
                          value={respText}
                          onChange={(e) => setRespText(e.target.value)}
                          className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                          Benefits (1 per line)
                        </label>
                        <textarea
                          rows={4}
                          value={benText}
                          onChange={(e) => setBenText(e.target.value)}
                          className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-6 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={offerForm.isPublished !== false}
                          onChange={(e) => setOfferForm({ ...offerForm, isPublished: e.target.checked })}
                          className="h-4 w-4 accent-[#01b787] rounded"
                        />
                        Published (Visible to public visitors)
                      </label>

                      <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(offerForm.isFeatured)}
                          onChange={(e) => setOfferForm({ ...offerForm, isFeatured: e.target.checked })}
                          className="h-4 w-4 accent-amber-500 rounded"
                        />
                        Featured Offer (Pin near top with badge)
                      </label>
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setIsOfferFormOpen(false)}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={saving}
                        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#01b787] hover:bg-emerald-600 text-white text-xs font-bold shadow-sm disabled:opacity-60 cursor-pointer"
                      >
                        <Save className="h-4 w-4" />
                        {saving ? 'Saving...' : editingOfferId ? 'Update Offer' : 'Publish Offer'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search offers by title, company, or category..."
                          value={offerSearch}
                          onChange={(e) => setOfferSearch(e.target.value)}
                          className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={saving}
                          onClick={handleImportStarterOffers}
                          className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                          title="Save built-in starter offers into D1 / SQLite"
                        >
                          <UploadCloud className="h-4 w-4 text-[#01b787]" />
                          Sync Starter Offers
                        </button>
                        {settingsDraft.hiddenOfferIds.length > 0 && (
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              persistSiteSettings(
                                { ...settingsDraft, hiddenOfferIds: [] },
                                'Restored all hidden starter offers.'
                              )
                            }
                            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Restore Hidden ({settingsDraft.hiddenOfferIds.length})
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={startNewOffer}
                          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#01b787] hover:bg-emerald-600 text-white text-xs font-bold shadow-sm cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                          Add New Offer
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-2xs">
                      {filteredOffers.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                          No offers match your search. Click "Add New Offer" to create one.
                        </div>
                      ) : (
                        filteredOffers.map((job) => {
                          const isCloud = cloudOfferIds.has(job.id);
                          const isDraft = job.isPublished === false;
                          const isLogoImg = /^(https?:\/\/|data:image\/)/i.test(job.companyLogo || '');
                          return (
                            <div
                              key={job.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-slate-50/80 transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="h-10 w-10 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-lg shrink-0 overflow-hidden">
                                  {isLogoImg ? (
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
                                <div className="min-w-0 space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-display font-bold text-sm text-[#011d3c] truncate">
                                      {job.title}
                                    </span>
                                    {job.isFeatured && (
                                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800">
                                        Featured
                                      </span>
                                    )}
                                    {isDraft ? (
                                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-200 text-slate-700">
                                        Draft
                                      </span>
                                    ) : (
                                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                        Live
                                      </span>
                                    )}
                                    <span className="px-2 py-0.5 rounded-md text-[10px] font-mono bg-slate-100 text-slate-500">
                                      {isCloud ? 'Database' : 'Starter'}
                                    </span>
                                  </div>
                                  <p className="text-xs text-slate-500 truncate">
                                    {job.company} • <span className="text-[#01b787] font-semibold">{job.salary}</span> • {job.category}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => handleToggleOfferPublish(job)}
                                  className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-[#011d3c] hover:bg-slate-100 cursor-pointer"
                                  title={isDraft ? 'Publish Offer' : 'Unpublish (Hide as Draft)'}
                                >
                                  {isDraft ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => startEditingOffer(job)}
                                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => handleDeleteOffer(job)}
                                  className="p-2 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                                  title="Delete Offer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            {/* TAB 2: WEBSITE INFO & HERO BRANDING */}
            {activeTab === 'branding' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  persistSiteSettings(settingsDraft, 'Website branding & hero updated live!');
                }}
                className="space-y-6"
              >
                {/* Live Hero Banner Preview matching site theme */}
                <div className="relative overflow-hidden bg-[#011d3c] rounded-2xl p-6 border border-slate-800 text-white shadow-md">
                  <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:20px_20px]" />
                  <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-2 max-w-xl">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[10px] font-mono uppercase tracking-wider bg-[#01b787]/15 text-[#01b787] border border-[#01b787]/30">
                        Live Hero Preview
                      </span>
                      <h4 className="font-display text-xl sm:text-2xl font-extrabold leading-tight text-white">
                        {settingsDraft.heroTitlePrefix}{' '}
                        {settingsDraft.heroTitleHighlight && (
                          <span className="text-[#01b787]">{settingsDraft.heroTitleHighlight}</span>
                        )}{' '}
                        {settingsDraft.heroTitleSuffix}
                      </h4>
                      <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                        {settingsDraft.heroSubtitle}
                      </p>
                    </div>
                    {(settingsDraft.securityCardLabel || settingsDraft.securityCardValue) && (
                      <div className="flex items-center gap-2.5 bg-slate-800/80 border border-slate-700 rounded-xl p-3 shrink-0">
                        <div className="h-9 w-9 rounded-lg bg-[#01b787] flex items-center justify-center text-white">
                          <ShieldCheck className="h-4 w-4" />
                        </div>
                        <div>
                          <span className="block text-[9px] uppercase font-mono text-slate-400">
                            {settingsDraft.securityCardLabel}
                          </span>
                          <span className="text-xs font-bold text-white">
                            {settingsDraft.securityCardValue}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Form Cards */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5 shadow-2xs">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                    Brand & Header Identity
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                        Brand Name (Navy) *
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={40}
                        value={settingsDraft.brandFirst}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, brandFirst: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                        Brand Name (Emerald Accent)
                      </label>
                      <input
                        type="text"
                        maxLength={40}
                        value={settingsDraft.brandSecond}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, brandSecond: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                        Navbar Logo & Favicon Image URL
                      </label>
                      <div className="flex items-center gap-3">
                        {settingsDraft.logoUrl && (
                          <img
                            src={settingsDraft.logoUrl}
                            alt="Logo preview"
                            className="h-10 w-10 rounded-xl object-contain border border-slate-200 bg-white shrink-0"
                            referrerPolicy="no-referrer"
                          />
                        )}
                        <input
                          type="url"
                          maxLength={500}
                          value={settingsDraft.logoUrl}
                          onChange={(e) => setSettingsDraft({ ...settingsDraft, logoUrl: e.target.value })}
                          placeholder="https://..."
                          className="flex-1 text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787] font-mono"
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                        Navbar Status Badge Text
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={settingsDraft.navBadgeText}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, navBadgeText: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-2xs">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 font-mono">
                    Hero Copy & Footer
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                        Hero Top Badge
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={settingsDraft.heroBadgeText}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, heroBadgeText: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                        Headline Prefix
                      </label>
                      <input
                        type="text"
                        maxLength={100}
                        value={settingsDraft.heroTitlePrefix}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, heroTitlePrefix: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                        Headline Emerald Highlight
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={settingsDraft.heroTitleHighlight}
                        onChange={(e) =>
                          setSettingsDraft({ ...settingsDraft, heroTitleHighlight: e.target.value })
                        }
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                        Headline Suffix
                      </label>
                      <input
                        type="text"
                        maxLength={100}
                        value={settingsDraft.heroTitleSuffix}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, heroTitleSuffix: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                      Hero Subtitle
                    </label>
                    <textarea
                      rows={2}
                      maxLength={400}
                      value={settingsDraft.heroSubtitle}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, heroSubtitle: e.target.value })}
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                        Hero Card Label
                      </label>
                      <input
                        type="text"
                        maxLength={60}
                        value={settingsDraft.securityCardLabel}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, securityCardLabel: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                        Hero Card Value
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={settingsDraft.securityCardValue}
                        onChange={(e) => setSettingsDraft({ ...settingsDraft, securityCardValue: e.target.value })}
                        className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1 font-mono">
                      Footer Copyright Text
                    </label>
                    <input
                      type="text"
                      maxLength={160}
                      value={settingsDraft.footerText}
                      onChange={(e) => setSettingsDraft({ ...settingsDraft, footerText: e.target.value })}
                      className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setSettingsDraft(defaultSiteSettings)}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Load Default Values
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#01b787] hover:bg-emerald-600 text-white text-xs font-bold shadow-sm disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Website Info'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 3: SMART LINK & CATEGORIES */}
            {activeTab === 'categories' && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3 shadow-2xs">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                    Default Global Smart Link URL (Fallback for Apply Now)
                  </label>
                  <input
                    type="url"
                    maxLength={500}
                    value={settingsDraft.defaultSmartLink}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, defaultSmartLink: e.target.value })
                    }
                    placeholder="https://..."
                    className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787] font-mono"
                  />
                  <p className="text-[11px] text-slate-500">
                    Used for starter offers and any new offer unless overridden individually. Only http/https links are allowed.
                  </p>
                </div>

                {/* Hot Sectors */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3 shadow-2xs">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                    Hot Sectors Quick Tags ({settingsDraft.hotSectors.length}/12)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {settingsDraft.hotSectors.map((sec) => (
                      <span
                        key={sec}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold"
                      >
                        {sec}
                        <button
                          type="button"
                          onClick={() =>
                            setSettingsDraft({
                              ...settingsDraft,
                              hotSectors: settingsDraft.hotSectors.filter((s) => s !== sec),
                            })
                          }
                          className="text-emerald-600 hover:text-red-600 font-bold cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add hot sector (e.g. ai / machine learning)"
                      value={newSectorInput}
                      onChange={(e) => setNewSectorInput(e.target.value)}
                      className="flex-1 text-sm px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = newSectorInput.trim();
                        if (val && !settingsDraft.hotSectors.includes(val) && settingsDraft.hotSectors.length < 12) {
                          setSettingsDraft({
                            ...settingsDraft,
                            hotSectors: [...settingsDraft.hotSectors, val],
                          });
                          setNewSectorInput('');
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-[#011d3c] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                    >
                      Add Tag
                    </button>
                  </div>
                </div>

                {/* All Dropdown Categories */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3 shadow-2xs">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 font-mono">
                    Job Categories ({settingsDraft.categories.length}/50)
                  </label>
                  <div className="max-h-56 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 custom-scrollbar">
                    {settingsDraft.categories.map((cat) => (
                      <div
                        key={cat}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700"
                      >
                        <span className="truncate">{cat}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setSettingsDraft({
                              ...settingsDraft,
                              categories: settingsDraft.categories.filter((c) => c !== cat),
                            })
                          }
                          className="text-slate-400 hover:text-red-600 font-bold cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add new job category..."
                      value={newCategoryInput}
                      onChange={(e) => setNewCategoryInput(e.target.value)}
                      className="flex-1 text-sm px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#01b787]/25 focus:border-[#01b787]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const val = newCategoryInput.trim();
                        if (val && !settingsDraft.categories.includes(val) && settingsDraft.categories.length < 50) {
                          setSettingsDraft({
                            ...settingsDraft,
                            categories: [...settingsDraft.categories, val],
                          });
                          setNewCategoryInput('');
                        }
                      }}
                      className="px-4 py-2 rounded-xl bg-[#011d3c] hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                    >
                      Add Category
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      persistSiteSettings(settingsDraft, 'Smart link & categories saved!')
                    }
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#01b787] hover:bg-emerald-600 text-white text-xs font-bold shadow-sm disabled:opacity-60 cursor-pointer"
                  >
                    <Save className="h-4 w-4" />
                    {saving ? 'Saving...' : 'Save Links & Categories'}
                  </button>
                </div>
              </div>
            )}

            {/* TAB 4: CLOUDFLARE & SECRETS DEPLOYMENT GUIDE */}
            {activeTab === 'cloudflare' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 shadow-2xs">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-[#01b787]">
                        <KeyRound className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="font-display text-sm font-bold text-[#011d3c]">
                          Admin Secrets Configuration
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Read from server environment / Cloudflare Secrets
                        </p>
                      </div>
                    </div>
                    <div className="pt-2 flex items-center gap-2 text-xs">
                      <CheckCircle2 className="h-4 w-4 text-[#01b787] shrink-0" />
                      <span className="text-slate-700">
                        {authStatus.canBootstrap
                          ? 'Preview bootstrap active. Add Secrets in Cloudflare Pages for production.'
                          : 'Admin credentials verified and locked.'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2 shadow-2xs">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-[#011d3c]">
                        <Database className="h-4 w-4" />
                      </div>
                      <div>
                        <h4 className="font-display text-sm font-bold text-[#011d3c]">
                          Cloudflare D1 Binding
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Functions route: <code className="font-mono">/functions/api/[[path]].ts</code>
                        </p>
                      </div>
                    </div>
                    <div className="pt-2 flex items-center gap-2 text-xs">
                      <Layers className="h-4 w-4 text-[#01b787] shrink-0" />
                      <span className="text-slate-700">
                        Required D1 Binding Variable Name: <code className="font-mono font-bold text-[#011d3c]">DB</code>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4 shadow-2xs">
                  <h4 className="font-display text-sm font-bold text-[#011d3c]">
                    Cloudflare Pages Deployment Checklist
                  </h4>
                  <ol className="space-y-3 text-xs text-slate-600 leading-relaxed list-decimal list-inside">
                    <li>
                      Push this repository to <strong>GitHub</strong> and connect it to <strong>Cloudflare Pages</strong>{' '}
                      (Build command: <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">npm run build</code>,
                      Output directory: <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">dist</code>).
                    </li>
                    <li>
                      Create a Cloudflare D1 database named <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">remote-career-db</code>{' '}
                      and run <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">schema.sql</code> in the D1 Console (or via Wrangler).
                    </li>
                    <li>
                      In Cloudflare Pages <strong>Settings → Functions → D1 database bindings</strong>, add binding name{' '}
                      <code className="font-mono bg-slate-100 px-1.5 py-0.5 rounded font-bold">DB</code> pointing to your D1 database.
                    </li>
                    <li>
                      In Cloudflare Pages <strong>Settings → Environment variables</strong>, add these encrypted Secrets:
                      <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px] text-[#011d3c]">
                          ADMIN_EMAIL
                        </div>
                        <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px] text-[#011d3c]">
                          ADMIN_PASSWORD
                        </div>
                        <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 font-mono text-[11px] text-[#011d3c]">
                          SESSION_SECRET
                        </div>
                      </div>
                    </li>
                  </ol>
                  <a
                    href="https://dash.cloudflare.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#01b787] hover:underline"
                  >
                    Open Cloudflare Dashboard
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
