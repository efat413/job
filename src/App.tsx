import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { AuthStatus, Job, SessionUser, SiteSettings } from './types';
import { MOCK_JOBS, CATEGORIES, CPC_URL } from './data/jobs';
import {
  deleteOfferById,
  fetchAuthStatus,
  fetchOffers,
  fetchSiteSettings,
  saveSiteSettings,
} from './lib/api';
import Navbar from './components/Navbar';
import JobCard from './components/JobCard';
import JobDetailModal from './components/JobDetailModal';
import ApplyFlowModal from './components/ApplyFlowModal';
import AuthModal from './components/AuthModal';
import AdminStudioModal, { StudioTab } from './components/AdminStudioModal';
import { Application } from './types';
import {
  Search,
  SlidersHorizontal,
  Sparkles,
  Info,
  ShieldCheck,
  Plus,
  Pencil,
  Sliders,
} from 'lucide-react';

const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandFirst: 'Remote',
  brandSecond: 'Career',
  logoUrl: 'https://lh3.googleusercontent.com/d/1lwHphzZD_Fcl5jKPj68FghB7hBvRAZK0',
  navBadgeText: 'Verified Remote Jobs',
  showDownloadHtmlButton: false,
  heroBadgeText: 'Your Secured Remote Hub',
  heroTitlePrefix: 'Secure Your Next Fully',
  heroTitleHighlight: 'Remote Career',
  heroTitleSuffix: 'Opportunity',
  heroSubtitle: `Browse verified remote-first job publications spanning ${CATEGORIES.length} structured categories. Apply securely with live progress monitoring.`,
  securityCardLabel: 'Portal Security',
  securityCardValue: '100% Verified Jobs',
  defaultSmartLink: CPC_URL,
  footerText: 'Remote Career © 2026',
  hotSectors: [
    'software / qa / dba',
    'accounting + finance',
    'customer service',
    'engineering',
    'writing / editing',
  ],
  categories: CATEGORIES,
  hiddenOfferIds: [],
  isPublic: true,
};

const INITIAL_APPLICATIONS: Application[] = [
  {
    id: 'app-seed-1',
    jobId: 'job-25',
    jobTitle: 'Remote QA Engineering Lead',
    company: 'CodeShield Systems',
    category: 'software / qa / dba',
    salary: '$7,900 - $10,800 / mo',
    status: 'Interviewing',
    appliedDate: '2026-07-18',
    notes: 'Interview round 1 completed.',
    cpcLink: CPC_URL,
  },
];

function parseSalaryRange(salaryStr: string): { min: number; max: number } {
  if (!salaryStr) return { min: 0, max: 0 };

  const matches = salaryStr.match(/\$?\d+(?:,\d{3})*(?:\.\d+)?\s*[kK]?/g);
  if (!matches || matches.length === 0) return { min: 0, max: 0 };

  const parsedNumbers = matches
    .map((str) => {
      const isK = /[kK]/.test(str);
      const num = parseFloat(str.replace(/[^0-9.]/g, ''));
      if (isNaN(num)) return 0;
      if (isK) return num * 1000;
      return num;
    })
    .filter((n) => n > 0);

  if (parsedNumbers.length === 0) return { min: 0, max: 0 };

  const largeNumbers = parsedNumbers.filter((n) => n >= 500);
  const targets = largeNumbers.length > 0 ? largeNumbers : parsedNumbers;

  const min = Math.min(...targets);
  const max = Math.max(...targets);
  return { min, max };
}

function getTimestampMillis(val: unknown): number {
  if (typeof val === 'string') {
    const ms = Date.parse(val);
    return Number.isFinite(ms) ? ms : 0;
  }
  return 0;
}

export default function App() {
  // In-memory auth session (never persisted in browser storage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>({
    adminConfigured: false,
    canBootstrap: false,
  });

  // Dynamic Database Site Settings & Offers
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [cloudOffers, setCloudOffers] = useState<Job[]>([]);

  // Local visitor application & bookmark states
  const [applications, setApplications] = useState<Application[]>(() => {
    try {
      const saved = localStorage.getItem('remote_hub_apps');
      return saved ? JSON.parse(saved) : INITIAL_APPLICATIONS;
    } catch {
      return INITIAL_APPLICATIONS;
    }
  });

  const [savedJobs, setSavedJobs] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('remote_hub_saved_ids');
      return saved ? JSON.parse(saved) : ['job-25', 'job-1'];
    } catch {
      return ['job-25', 'job-1'];
    }
  });

  // UI & Modal States
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [applyModalJob, setApplyModalJob] = useState<Job | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);

  // Auth & Admin Studio Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isAdminStudioOpen, setIsAdminStudioOpen] = useState(false);
  const [studioInitialTab, setStudioInitialTab] = useState<StudioTab>('offers');
  const [studioEditJob, setStudioEditJob] = useState<Job | null>(null);

  // Search Matrix Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedType, setSelectedType] = useState<string>('All');
  const [salaryExpectation, setSalaryExpectation] = useState<number>(0);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const isAdmin = currentUser?.role === 'admin';

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  useEffect(() => {
    try {
      localStorage.setItem('remote_hub_apps', JSON.stringify(applications));
    } catch {
      // ignore storage errors
    }
  }, [applications]);

  useEffect(() => {
    try {
      localStorage.setItem('remote_hub_saved_ids', JSON.stringify(savedJobs));
    } catch {
      // ignore storage errors
    }
  }, [savedJobs]);

  const loadWorkspaceData = useCallback(async (tokenOverride?: string | null) => {
    const activeToken = tokenOverride !== undefined ? tokenOverride : authToken;
    try {
      const [statusRes, settingsRes, offersRes] = await Promise.all([
        fetchAuthStatus(),
        fetchSiteSettings(),
        fetchOffers(activeToken),
      ]);
      setAuthStatus(statusRes);
      if (settingsRes.settings) {
        const data = settingsRes.settings;
        setSiteSettings({
          ...DEFAULT_SITE_SETTINGS,
          ...data,
          hotSectors: Array.isArray(data.hotSectors) ? data.hotSectors : DEFAULT_SITE_SETTINGS.hotSectors,
          categories:
            Array.isArray(data.categories) && data.categories.length > 0
              ? data.categories
              : DEFAULT_SITE_SETTINGS.categories,
          hiddenOfferIds: Array.isArray(data.hiddenOfferIds) ? data.hiddenOfferIds : [],
        });
      }
      setCloudOffers(Array.isArray(offersRes.offers) ? offersRes.offers : []);
    } catch (err) {
      console.error('Failed to load remote career data:', err);
    }
  }, [authToken]);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Dynamically sync document title and favicon with siteSettings
  useEffect(() => {
    const fullBrand = [siteSettings.brandFirst, siteSettings.brandSecond].filter(Boolean).join(' ').trim();
    if (fullBrand) {
      document.title = fullBrand;
    }
    if (siteSettings.logoUrl) {
      const iconLink = document.querySelector("link[rel='icon']") as HTMLLinkElement | null;
      if (iconLink) {
        iconLink.href = siteSettings.logoUrl;
      }
    }
  }, [siteSettings.brandFirst, siteSettings.brandSecond, siteSettings.logoUrl]);

  // Combine database offers with starter offers (overriding matching IDs, hiding deleted starters)
  const cloudOfferIds = useMemo(() => new Set(cloudOffers.map((o) => o.id)), [cloudOffers]);

  const allOffers = useMemo(() => {
    const hiddenSet = new Set(siteSettings.hiddenOfferIds || []);
    const sortedCloud = [...cloudOffers].sort((a, b) => {
      if (Boolean(a.isFeatured) !== Boolean(b.isFeatured)) {
        return a.isFeatured ? -1 : 1;
      }
      return getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt);
    });

    const visibleStarters = MOCK_JOBS.filter(
      (job) => !cloudOfferIds.has(job.id) && !hiddenSet.has(job.id)
    ).map((job) => ({
      ...job,
      cpcLink: siteSettings.defaultSmartLink || job.cpcLink,
      isPublished: true,
    }));

    const combined = [...sortedCloud, ...visibleStarters];
    return isAdmin ? combined : combined.filter((job) => job.isPublished !== false);
  }, [cloudOffers, cloudOfferIds, siteSettings.hiddenOfferIds, siteSettings.defaultSmartLink, isAdmin]);

  // Trigger Apply sequence (Smart Link Redirect & CV Upload Flow)
  const handleApply = (job: Job) => {
    const targetUrl = job.cpcLink || siteSettings.defaultSmartLink || CPC_URL;
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
    setApplyModalJob(job);
    setIsApplyModalOpen(true);
  };

  // Final CV submission callback
  const handleFinalSubmitApplication = (job: Job, cvFileName: string) => {
    const now = new Date();
    const targetUrl = job.cpcLink || siteSettings.defaultSmartLink || CPC_URL;
    const exists = applications.some((app) => app.jobId === job.id);
    if (!exists) {
      const newApp: Application = {
        id: `app-${Date.now()}`,
        jobId: job.id,
        jobTitle: job.title,
        company: job.company,
        category: job.category,
        salary: job.salary,
        status: 'Applied',
        appliedDate: now.toISOString().split('T')[0],
        notes: `CV Attached: ${cvFileName} • Applied via Smart Link (${targetUrl})`,
        cpcLink: targetUrl,
      };
      setApplications((prev) => [newApp, ...prev]);
    }

    setIsApplyModalOpen(false);
    showToast(`CV "${cvFileName}" submitted successfully for "${job.title}"!`);
  };

  // Save / Bookmark toggling
  const handleToggleSave = (job: Job) => {
    if (savedJobs.includes(job.id)) {
      setSavedJobs((prev) => prev.filter((id) => id !== job.id));
      showToast(`"${job.title}" removed from bookmarks.`);
    } else {
      setSavedJobs((prev) => [...prev, job.id]);
      showToast(`"${job.title}" saved to bookmarks.`);
    }
  };

  // Inline Admin Card Delete
  const handleAdminDeleteOffer = async (job: Job) => {
    if (!isAdmin || !authToken) return;
    const isStarter = MOCK_JOBS.some((m) => m.id === job.id);

    try {
      if (cloudOfferIds.has(job.id)) {
        await deleteOfferById(job.id, authToken);
      }
      if (isStarter && !siteSettings.hiddenOfferIds.includes(job.id)) {
        const nextHidden = [...siteSettings.hiddenOfferIds, job.id].slice(0, 100);
        await saveSiteSettings(
          {
            ...siteSettings,
            hiddenOfferIds: nextHidden,
          },
          authToken
        );
      }
      await loadWorkspaceData();
      showToast(`Removed "${job.title}".`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to remove offer.');
    }
  };

  const handleLoginSuccess = async (token: string, user: SessionUser) => {
    setAuthToken(token);
    setCurrentUser(user);
    await loadWorkspaceData(token);
    if (user.role === 'admin') {
      showToast('Signed in! Customization controls are now active.');
    } else {
      showToast(`Welcome, ${user.name || user.email}!`);
    }
  };

  const handleSignOut = async () => {
    setAuthToken(null);
    setCurrentUser(null);
    setIsAdminStudioOpen(false);
    await loadWorkspaceData(null);
    showToast('Signed out successfully.');
  };

  // Filtering logic
  const filteredJobs = allOffers.filter((job) => {
    const text = searchQuery.toLowerCase().trim();
    const matchesText =
      text === '' ||
      job.title.toLowerCase().includes(text) ||
      job.company.toLowerCase().includes(text) ||
      job.description.toLowerCase().includes(text) ||
      job.requirements.some((r) => r.toLowerCase().includes(text));

    const matchesCategory = selectedCategory === 'All' || job.category === selectedCategory;
    const matchesType = selectedType === 'All' || job.type === selectedType;

    let matchesSalary = true;
    if (salaryExpectation > 0) {
      const { max } = parseSalaryRange(job.salary);
      if (max > 0) {
        matchesSalary = max >= salaryExpectation;
      }
    }

    return matchesText && matchesCategory && matchesType && matchesSalary;
  });

  const activeCategories = siteSettings.categories.length > 0 ? siteSettings.categories : CATEGORIES;

  return (
    <div id="remote-hub-app" className="min-h-screen flex flex-col bg-slate-50 text-slate-800 pb-16 md:pb-0">
      {/* Global Navigation Header */}
      <Navbar
        siteSettings={siteSettings}
        currentUser={currentUser}
        isAdmin={isAdmin}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenAdminStudio={() => {
          setStudioInitialTab('offers');
          setStudioEditJob(null);
          setIsAdminStudioOpen(true);
        }}
        onSignOut={handleSignOut}
      />

      {/* Floating Global Notification Alert */}
      {toastMessage && (
        <div
          id="global-toast"
          className="fixed top-20 right-6 z-50 max-w-md bg-[#011d3c] text-white rounded-2xl p-4 shadow-2xl border border-slate-700 animate-in slide-in-from-top-6 duration-200"
        >
          <div className="flex gap-3 items-start">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#01b787]/20 text-[#01b787] text-xs mt-0.5 shrink-0 font-bold">
              ✓
            </span>
            <div>
              <p className="text-xs font-semibold leading-relaxed">{toastMessage}</p>
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-6 md:py-10">
        <div className="space-y-6">
          {/* Admin Active Toolbar (Visible only when admin signs in) */}
          {isAdmin && (
            <div className="bg-[#011d3c] text-white rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border border-slate-800 shadow-sm">
              <div className="flex items-center gap-2.5 text-xs">
                <span className="flex h-2.5 w-2.5 rounded-full bg-[#01b787] animate-pulse" />
                <span className="font-bold">Admin Mode Active</span>
                <span className="text-slate-400 hidden sm:inline">•</span>
                <span className="text-slate-300 hidden sm:inline">
                  Customize site content, add offers, or update links directly.
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStudioInitialTab('branding');
                    setStudioEditJob(null);
                    setIsAdminStudioOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5 text-[#01b787]" />
                  Edit Site Info
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudioInitialTab('categories');
                    setStudioEditJob(null);
                    setIsAdminStudioOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                >
                  <Sliders className="h-3.5 w-3.5 text-[#01b787]" />
                  Links & Categories
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStudioInitialTab('offers');
                    setStudioEditJob({
                      id: '',
                      title: '',
                      company: '',
                      companyLogo: '💼',
                      category: activeCategories[0] || 'software / qa / dba',
                      salary: '$3,500 - $5,500 / mo',
                      type: 'Full-time',
                      location: 'Remote (Worldwide)',
                      postedDate: 'Just now',
                      description: '',
                      requirements: ['Strong communication skills', 'Reliable internet connection'],
                      responsibilities: ['Collaborate with remote team', 'Deliver weekly objectives'],
                      benefits: ['100% remote flexibility', 'Competitive monthly salary'],
                      cpcLink: siteSettings.defaultSmartLink,
                      isPublished: true,
                      isFeatured: false,
                    });
                    setIsAdminStudioOpen(true);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#01b787] hover:bg-emerald-500 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Offer
                </button>
              </div>
            </div>
          )}

          {/* Visual Hero Banner card */}
          <div className="relative overflow-hidden bg-[#011d3c] rounded-3xl p-6 sm:p-10 border border-slate-800 text-white shadow-xl shadow-slate-100">
            <div className="absolute inset-0 opacity-10 bg-[linear-gradient(to_right,#808080_1px,transparent_1px),linear-gradient(to_bottom,#808080_1px,transparent_1px)] bg-[size:24px_24px]"></div>

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setStudioInitialTab('branding');
                  setStudioEditJob(null);
                  setIsAdminStudioOpen(true);
                }}
                className="absolute top-4 right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-emerald-300 cursor-pointer"
              >
                <Pencil className="h-3 w-3" />
                Customize Hero
              </button>
            )}

            <div className="relative max-w-2xl space-y-3 z-10">
              {siteSettings.heroBadgeText && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#01b787]/15 text-[#01b787] border border-[#01b787]/30">
                  <Sparkles className="h-3.5 w-3.5" />
                  {siteSettings.heroBadgeText}
                </span>
              )}

              <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
                {siteSettings.heroTitlePrefix}{' '}
                {siteSettings.heroTitleHighlight && (
                  <span className="text-[#01b787]">{siteSettings.heroTitleHighlight}</span>
                )}{' '}
                {siteSettings.heroTitleSuffix}
              </h2>

              {siteSettings.heroSubtitle && (
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed max-w-xl">
                  {siteSettings.heroSubtitle}
                </p>
              )}
            </div>

            {/* Float badge design element */}
            {(siteSettings.securityCardLabel || siteSettings.securityCardValue) && (
              <div className="hidden lg:flex absolute bottom-8 right-8 bg-slate-800/80 backdrop-blur-md border border-slate-700/60 rounded-2xl p-4 gap-3 items-center">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#01b787] text-white">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <span className="block text-[10px] uppercase font-mono tracking-wider text-slate-400">
                    {siteSettings.securityCardLabel}
                  </span>
                  <span className="text-sm font-bold text-slate-100">
                    {siteSettings.securityCardValue}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Quick Search & Filter Toolbar */}
          <div className="bg-white border border-slate-200 p-4 rounded-2xl shadow-2xs flex flex-col md:flex-row gap-3">
            {/* Search text box */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                id="search-input"
                type="text"
                placeholder="Search jobs by title, skills, keywords, or company..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-sm pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 bg-slate-50"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 bg-slate-200 rounded-full h-4 w-4 flex items-center justify-center"
                >
                  ×
                </button>
              )}
            </div>

            {/* Category selector */}
            <div className="w-full md:w-60 relative">
              <select
                id="category-select"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 bg-slate-50 appearance-none cursor-pointer"
              >
                <option value="All">All Categories ({activeCategories.length})</option>
                {activeCategories.map((cat, i) => (
                  <option key={i} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-xs">
                ▼
              </div>
            </div>

            {/* Job type filter */}
            <div className="w-full md:w-44 relative">
              <select
                id="type-select"
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="w-full text-sm px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 bg-slate-50 appearance-none cursor-pointer"
              >
                <option value="All">All Job Types</option>
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
                <option value="Freelance">Freelance</option>
              </select>
              <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-xs">
                ▼
              </div>
            </div>

            {/* Mobile filter toggle */}
            <button
              id="btn-mobile-filters"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="md:hidden flex items-center justify-center gap-2 px-4 py-2.5 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 text-sm font-semibold cursor-pointer"
            >
              <SlidersHorizontal className="h-4 w-4" />
              Additional Filters
            </button>
          </div>

          {/* Salary filter row */}
          <div
            className={`bg-white border border-slate-200 p-4 rounded-2xl shadow-2xs space-y-3 ${
              mobileFiltersOpen ? 'block' : 'hidden md:block'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Minimum Monthly Salary Floor
                </span>
                <p className="text-xs text-slate-500">
                  Filter postings that guarantee at least the specified baseline monthly threshold.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#01b787] min-w-[120px]">
                    {salaryExpectation === 0
                      ? 'Any Monthly Salary'
                      : `$${salaryExpectation.toLocaleString()} / mo +`}
                  </span>
                  <input
                    id="salary-range"
                    type="range"
                    min="0"
                    max="12000"
                    step="500"
                    value={salaryExpectation}
                    onChange={(e) => setSalaryExpectation(Number(e.target.value))}
                    className="w-40 sm:w-48 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#01b787]"
                  />
                </div>
                <div className="flex items-center gap-1 flex-wrap">
                  {[
                    { label: 'Any', value: 0 },
                    { label: '$2k+/mo', value: 2000 },
                    { label: '$4k+/mo', value: 4000 },
                    { label: '$6k+/mo', value: 6000 },
                    { label: '$8k+/mo', value: 8000 },
                  ].map((preset) => (
                    <button
                      key={preset.value}
                      onClick={() => setSalaryExpectation(preset.value)}
                      className={`text-[11px] px-2 py-0.5 rounded-md border font-medium transition-all cursor-pointer ${
                        salaryExpectation === preset.value
                          ? 'bg-[#01b787] text-white border-[#01b787]'
                          : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Popular category quick tags */}
            {siteSettings.hotSectors.length > 0 && (
              <div className="flex items-center flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mr-2">
                  Hot Sectors:
                </span>
                {siteSettings.hotSectors.map((popCat, i) => (
                  <button
                    key={i}
                    id={`tag-hot-${i}`}
                    onClick={() => setSelectedCategory(popCat)}
                    className={`text-[11px] px-2.5 py-1 rounded-lg border transition-all cursor-pointer ${
                      selectedCategory === popCat
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {popCat}
                  </button>
                ))}
                {selectedCategory !== 'All' && (
                  <button
                    onClick={() => setSelectedCategory('All')}
                    className="text-xs text-[#01b787] font-semibold hover:underline ml-2 cursor-pointer"
                  >
                    Clear Category Filter
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Results Grid / Columns layout */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-400 uppercase tracking-wider font-mono">
                Displaying {filteredJobs.length} remote publications
              </p>
              <div className="flex items-center gap-3">
                {selectedCategory !== 'All' && (
                  <span className="text-xs font-medium text-slate-500">
                    Active category filter: <strong className="text-slate-800">"{selectedCategory}"</strong>
                  </span>
                )}
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setStudioInitialTab('offers');
                      setStudioEditJob(null);
                      setIsAdminStudioOpen(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[#01b787] hover:text-emerald-700 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Manage All Offers
                  </button>
                )}
              </div>
            </div>

            {filteredJobs.length === 0 ? (
              <div className="text-center py-20 bg-white border border-slate-200 rounded-3xl p-6 shadow-2xs">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400 mx-auto mb-4">
                  <Info className="h-6 w-6" />
                </div>
                <h3 className="font-display font-bold text-slate-700 text-base">
                  No matching remote vacancies
                </h3>
                <p className="text-slate-400 text-xs mt-1 max-w-md mx-auto">
                  Try loosening your search keywords, adjusting your salary sliders, or picking "All Categories" to locate matching listings.
                </p>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('All');
                    setSelectedType('All');
                    setSalaryExpectation(0);
                  }}
                  className="mt-4 px-4 py-2 bg-[#011d3c] text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredJobs.map((job) => {
                  const isApplied = applications.some((app) => app.jobId === job.id);
                  const isSaved = savedJobs.includes(job.id);
                  return (
                    <JobCard
                      key={job.id}
                      job={job}
                      onViewDetails={(j) => {
                        setSelectedJob(j);
                        setIsDetailOpen(true);
                      }}
                      onApply={handleApply}
                      isApplied={isApplied}
                      isSaved={isSaved}
                      onToggleSave={handleToggleSave}
                      isAdmin={isAdmin}
                      onEdit={(j) => {
                        setStudioInitialTab('offers');
                        setStudioEditJob(j);
                        setIsAdminStudioOpen(true);
                      }}
                      onDelete={handleAdminDeleteOffer}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Detail drawer Modal overlay */}
      <JobDetailModal
        job={selectedJob}
        isOpen={isDetailOpen}
        onClose={() => {
          setSelectedJob(null);
          setIsDetailOpen(false);
        }}
        onApply={handleApply}
        isApplied={selectedJob ? applications.some((app) => app.jobId === selectedJob.id) : false}
      />

      {/* Apply Multi-Step Flow Modal (CV Upload + Confirmation Popup Box) */}
      <ApplyFlowModal
        isOpen={isApplyModalOpen}
        job={applyModalJob}
        onClose={() => {
          setIsApplyModalOpen(false);
          setApplyModalJob(null);
        }}
        onFinalSubmit={handleFinalSubmitApplication}
        smartLink={applyModalJob?.cpcLink || siteSettings.defaultSmartLink || CPC_URL}
      />

      {/* User Login & Registration Modal (Admin signs in here with secret email & password) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        currentUser={currentUser}
        authStatus={authStatus}
        onLoginSuccess={handleLoginSuccess}
        onSignOut={handleSignOut}
        onOpenStudio={() => {
          setStudioInitialTab('offers');
          setStudioEditJob(null);
          setIsAdminStudioOpen(true);
        }}
      />

      {/* Theme-Matched Admin Studio Modal */}
      {isAdmin && currentUser && authToken && (
        <AdminStudioModal
          isOpen={isAdminStudioOpen}
          onClose={() => {
            setIsAdminStudioOpen(false);
            setStudioEditJob(null);
          }}
          initialTab={studioInitialTab}
          initialEditJob={studioEditJob}
          currentUser={currentUser}
          authToken={authToken}
          authStatus={authStatus}
          siteSettings={siteSettings}
          defaultSiteSettings={DEFAULT_SITE_SETTINGS}
          allJobs={allOffers}
          cloudOfferIds={cloudOfferIds}
          onDataChanged={() => loadWorkspaceData()}
          onNotify={showToast}
        />
      )}

      {/* Styled Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 mt-12 text-slate-400 text-xs font-medium text-center">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-center gap-3">
          <p>{siteSettings.footerText || 'Remote Career © 2026'}</p>
          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setStudioInitialTab('branding');
                setStudioEditJob(null);
                setIsAdminStudioOpen(true);
              }}
              className="text-[11px] font-semibold text-[#01b787] hover:underline cursor-pointer"
            >
              Edit Footer
            </button>
          )}
        </div>
      </footer>
    </div>
  );
}
