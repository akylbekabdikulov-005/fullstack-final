export type UserRole = 'USER' | 'ADMIN';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface FeedbackRequest {
  email: string;
  name: string;
  rating: number;
  reviewText: string;
  referralSource: string;
  platform?: string;
  website?: string; // honeypot, must stay empty
}

export interface Feedback {
  id: string;
  userId: string | null;
  userName: string;
  userEmail: string;
  rating: number;
  reviewText: string;
  referralSource: string;
  gameSlug: string | null;
  platform: string | null;
  createdAt: string;
}

export interface DailyMetric {
  date: string;
  count: number;
}

export interface DownloadEvent {
  id: string;
  downloadedAt: string;
  ipAddress: string;
  gameSlug: string | null;
  platform: string | null;
}

export interface AdminStats {
  totalDownloads: number;
  totalFeedback: number;
  averageRating: number;
  dailyDownloads: DailyMetric[];
  referralBreakdown: Record<string, number>;
  downloadsByPlatform: Record<string, number>;
  recentDownloads: DownloadEvent[];
  recentFeedback: Feedback[];
}


// ---- The game (backend GET /api/v1/game; media paths are already full URLs) ----

export interface CatalogImage {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Pre-generated variants: `<src without .webp>-<w>.webp` (see tools/media.mjs). */
  widths?: number[];
}

export interface CatalogVideo {
  title: string;
  type: 'file' | 'youtube';
  src?: string; // type=file
  id?: string; // type=youtube
  poster?: CatalogImage;
}

export interface CatalogDownload {
  /** Used in the download URL: /api/v1/download/<id> (the backend counts the click and redirects). */
  id: string;
  platform: string;
  file: string;
  version: string;
  sizeBytes: number;
  sha256?: string; // filled from the GitHub Release (asset digest) when the game follows one
  note?: string;
}

export interface CatalogGame {
  slug: string;
  title: string;
  tagline: string;
  status: string;
  genres: string[];
  platforms: string[];
  description: string[];
  features?: { title: string; description: string }[];
  cover: CatalogImage;
  screenshots: CatalogImage[];
  videos: CatalogVideo[];
  play?: { src: string; aspect?: string };
  downloads?: CatalogDownload[];
  updates?: { date: string; title: string; description: string }[];
  releaseTag?: string;
  releasedAt?: string;
  requirements?: Record<string, Record<string, string>>;
}

/** The whole site: the studio and its one game. */
export interface Site {
  studio: { name: string; tagline: string };
  game: CatalogGame;
}
