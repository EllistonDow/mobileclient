export type SiteConfig = {
  id: string;
  name: string;
  proxyUrl: string;
  mediaBaseUrl?: string;
  signupUrl?: string;
  theme?: {
    primary?: string;
    background?: string;
  };
};

const resolveProxyUrl = () => {
  const fromEnv = process.env.EXPO_PUBLIC_MAGENTO_PROXY_URL;
  if (fromEnv && fromEnv.trim().length > 0) {
    return fromEnv.replace(/\/$/, '');
  }
  return 'http://localhost:8787';
};

const sites: Record<string, SiteConfig> = {
  ntca: {
    id: 'ntca',
    name: 'Nuclear Tattoo Medical Supply Canada',
    proxyUrl: resolveProxyUrl(),
    mediaBaseUrl: 'https://www.nucleartattooca.com/media',
    signupUrl: 'https://www.nucleartattooca.com/customer/account/create/',
    theme: {
      primary: '#38bdf8',
      background: '#0f172a',
    },
  },
};

const envSiteId = process.env.EXPO_PUBLIC_SITE_ID ?? 'ntca';
export const activeSiteId = sites[envSiteId] ? envSiteId : 'ntca';
export const activeSite = sites[activeSiteId];
export const siteRegistry = sites;
