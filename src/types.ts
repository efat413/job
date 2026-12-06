export type JobType = 'Full-time' | 'Part-time' | 'Contract' | 'Freelance';

export interface Job {
  id: string;
  title: string;
  company: string;
  companyLogo: string;
  category: string;
  salary: string;
  type: JobType;
  location: string;
  postedDate: string;
  description: string;
  requirements: string[];
  responsibilities: string[];
  benefits: string[];
  cpcLink: string;
  isPublished?: boolean;
  isFeatured?: boolean;
  isCustom?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ApplicationStatus = 'Applied' | 'Reviewing' | 'Interviewing' | 'Offer' | 'Rejected' | 'Archived';

export interface Application {
  id: string;
  jobId?: string;
  jobTitle: string;
  company: string;
  category: string;
  status: ApplicationStatus;
  appliedDate: string;
  notes: string;
  salary?: string;
  cpcLink?: string;
}

export interface UserProfile {
  name: string;
  email: string;
  title: string;
  bio: string;
  skills: string[];
  resumeUrl?: string;
}

export interface SiteSettings {
  brandFirst: string;
  brandSecond: string;
  logoUrl: string;
  navBadgeText: string;
  showDownloadHtmlButton: boolean;
  heroBadgeText: string;
  heroTitlePrefix: string;
  heroTitleHighlight: string;
  heroTitleSuffix: string;
  heroSubtitle: string;
  securityCardLabel: string;
  securityCardValue: string;
  defaultSmartLink: string;
  footerText: string;
  hotSectors: string[];
  categories: string[];
  hiddenOfferIds: string[];
  isPublic: boolean;
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'user';
}

export interface AuthStatus {
  adminConfigured: boolean;
  canBootstrap: boolean;
}
