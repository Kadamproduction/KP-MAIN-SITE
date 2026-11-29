// src/features/admin/types.ts
// Domain types shared by the admin dashboard and its HTTP client.

export interface DBImage {
  id: string;
  category: string;
  image_url: string;
  order_index: number;
  isLocal?: boolean;
  localFile?: File;
}

export interface DBVideo {
  id: string;
  title: string;
  video_url: string;
  order_index: number;
  isLocal?: boolean;
  localFile?: File;
}

export interface DBServiceImage {
  id: number;
  service_title: string;
  image_url: string;
  isLocal?: boolean;
  localFile?: File;
}

export interface DBVibrant {
  id: string;
  title: string;
  image_url: string;
  order_index: number;
  isLocal?: boolean;
  localFile?: File;
}

export interface DBSignatureProject {
  id: string;
  number: string;
  name: string;
  category: string;
  col1_img1: string;
  col1_img2: string;
  col2_img: string;
  link: string;
}

export interface DBCrewMember {
  name: string;
  role: string;
  bio: string;
  src: string;
}

export interface DBAbout {
  hero_image_url: string;
  crew: DBCrewMember[];
}

export interface SiteSettings {
  email: string;
  phone_1: string;
  phone_2: string;
  address: string;
  smtp_host?: string;
  smtp_port?: string;
  smtp_user?: string;
  smtp_pass?: string;
  from_email?: string;
}

export interface AdminCredentials {
  username: string;
  password: string;
  recoveryKey?: string;
  resetCount?: number;
  resetPeriodStart?: number | null;
}

export interface AdminBootstrapData {
  images: DBImage[];
  videos: DBVideo[];
  services: DBServiceImage[];
  vibrants: DBVibrant[];
  signatures: DBSignatureProject[];
  about?: DBAbout;
  settings?: SiteSettings;
}

/** Gallery tabs shared by the admin and the public gallery page. */
export const ADMIN_CATEGORIES = [
  "All Events",
  "Weddings",
  "Festivals",
  "Concerts",
  "Corporate",
  "Road Shows",
  "SFX & Pyrotechnics",
] as const;
