import { assetUrl } from '../utils/assetUrl';

export interface OwnerProfile {
  brand: string;
  navBrand: string;
  fullName: string;
  vietnameseName: string;
  containerCode: string;
  avatarUrl: string;
  location: { en: string; vi: string };
  timezone: string;
  email: string;
  phone: string;
  phoneHref: string;
  linkedinUrl: string;
  githubUrl: string;
  cvUrl: string;
}

/**
 * Active portrait: james-portrait-black-blazer.png
 */
export const OWNER_PROFILE: OwnerProfile = {
  brand: 'Huỳnh Thiện Nhân (Tian)',
  navBrand: 'Huỳnh Thiện Nhân (Tian)',
  fullName: 'Huỳnh Thiện Nhân (Tian)',
  vietnameseName: 'Huỳnh Thiện Nhân (Tian)',
  containerCode: 'TIAN-2026',
  avatarUrl: assetUrl('/assets/james-portrait-black-blazer.png'),
  location: {
    en: 'Ho Chi Minh City, Vietnam',
    vi: 'TP. Hồ Chí Minh, Việt Nam',
  },
  timezone: 'UTC+7',
  email: 'thientiannhan@gmail.com',
  phone: '',
  phoneHref: '',
  linkedinUrl: 'https://www.linkedin.com/in/thien-tian-nhan/',
  githubUrl: 'https://github.com/thientiannhan',
  cvUrl: '',
};
