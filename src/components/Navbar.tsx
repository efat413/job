import React, { useState, useEffect } from 'react';
import { Activity, Briefcase, User as UserIcon, Sliders, LogOut, LogIn } from 'lucide-react';
import { SessionUser, SiteSettings } from '../types';

interface NavbarProps {
  activeTab?: string;
  setActiveTab?: (tab: 'jobs' | 'dashboard' | 'profile') => void;
  siteSettings: SiteSettings;
  currentUser: SessionUser | null;
  isAdmin: boolean;
  onOpenAuthModal: () => void;
  onOpenAdminStudio: () => void;
  onSignOut: () => void;
}

export default function Navbar({
  setActiveTab,
  siteSettings,
  currentUser,
  isAdmin,
  onOpenAuthModal,
  onOpenAdminStudio,
  onSignOut,
}: NavbarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [siteSettings.logoUrl]);

  const userLabel =
    currentUser?.name ||
    currentUser?.email?.split('@')[0] ||
    'Account';

  return (
    <header id="app-navbar" className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl h-16 items-center justify-between px-4 sm:px-6 lg:px-8 gap-3">
        
        {/* Logo and Brand */}
        <div className="flex items-center gap-2.5 cursor-pointer min-w-0" onClick={() => setActiveTab?.('jobs')}>
          <div className="relative h-10 w-10 rounded-xl overflow-hidden shadow-sm border border-slate-200 flex-shrink-0 bg-white flex items-center justify-center">
            {!imgError && siteSettings.logoUrl ? (
              <img 
                src={siteSettings.logoUrl} 
                alt={`${siteSettings.brandFirst} ${siteSettings.brandSecond} Logo`} 
                className="h-full w-full object-contain"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
              />
            ) : (
              <Briefcase className="h-5 w-5 text-emerald-600" />
            )}
          </div>
          <div className="truncate">
            <h1 className="font-display text-lg sm:text-2xl font-bold tracking-tight text-[#011d3c] truncate">
              {siteSettings.brandFirst}{' '}
              {siteSettings.brandSecond && (
                <span className="text-[#01b787]">{siteSettings.brandSecond}</span>
              )}
            </h1>
          </div>
        </div>

        {/* Action Widgets & User Auth Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Quick Info Badge */}
          {siteSettings.navBadgeText && (
            <div className="hidden lg:flex h-9 items-center gap-1.5 bg-emerald-50 border border-emerald-100 rounded-full px-3 py-1.5 text-xs font-medium text-emerald-800">
              <Activity className="h-3.5 w-3.5 text-emerald-600 animate-pulse" />
              <span>{siteSettings.navBadgeText}</span>
            </div>
          )}

          {/* Customization Panel Button (only visible after admin signs in) */}
          {isAdmin && (
            <button
              id="btn-open-admin-studio"
              onClick={onOpenAdminStudio}
              className="flex items-center gap-1.5 h-9 bg-[#011d3c] hover:bg-slate-800 text-white rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-colors cursor-pointer border border-slate-700"
            >
              <Sliders className="h-3.5 w-3.5 text-[#01b787]" />
              <span>Customize Site</span>
            </button>
          )}

          {/* User Login / Registration or Account Chip */}
          {currentUser ? (
            <div className="flex items-center gap-1.5">
              <button
                id="btn-user-account"
                onClick={onOpenAuthModal}
                className="flex items-center gap-1.5 h-9 bg-slate-100 hover:bg-slate-200/80 text-slate-800 border border-slate-200 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer max-w-[160px]"
                title={currentUser.email || 'Account'}
              >
                <UserIcon className="h-3.5 w-3.5 text-[#01b787] shrink-0" />
                <span className="truncate">{userLabel}</span>
              </button>
              <button
                id="btn-user-signout"
                onClick={onSignOut}
                className="flex items-center justify-center h-9 w-9 sm:w-auto sm:px-3 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-colors cursor-pointer"
                title="Sign Out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden md:inline ml-1.5">Logout</span>
              </button>
            </div>
          ) : (
            <button
              id="btn-user-login"
              onClick={onOpenAuthModal}
              className="flex items-center gap-1.5 h-9 bg-[#011d3c] hover:bg-slate-800 text-white rounded-full px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-colors cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5 text-[#01b787]" />
              <span>Login / Register</span>
            </button>
          )}
        </div>

      </div>
    </header>
  );
}
