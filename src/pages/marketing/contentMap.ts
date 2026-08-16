import type { MarketingPageId } from './pages';
import seoManifest from './seoManifest.json';

import routers from './content/routers.html?raw';
import guides from './content/guides.html?raw';
import privacy from './content/privacy.html?raw';
import offer from './content/offer.html?raw';
import openwrt_routers from './content/openwrt-routers.html?raw';
import keenetic from './content/keenetic.html?raw';
import netis from './content/netis.html?raw';
import xiaomi_ax3000t_xmir from './content/xiaomi-ax3000t-xmir.html?raw';
import podkop from './content/podkop.html?raw';
import forkop from './content/forkop.html?raw';
import zapret from './content/zapret.html?raw';
import youtube_8k from './content/youtube-8k.html?raw';
import happ_android_tv from './content/happ-android-tv.html?raw';

const RAW_BY_ID: Record<MarketingPageId, string> = {
  routers,
  guides,
  privacy,
  offer,
  'openwrt-routers': openwrt_routers,
  keenetic,
  netis,
  'xiaomi-ax3000t-xmir': xiaomi_ax3000t_xmir,
  podkop,
  forkop,
  zapret,
  'youtube-8k': youtube_8k,
  'happ-android-tv': happ_android_tv,
};

export const MARKETING_CONTENT: Record<MarketingPageId, string> = { ...RAW_BY_ID };

export const MARKETING_TITLES = Object.fromEntries(
  (Object.keys(seoManifest.pages) as MarketingPageId[]).map((id) => [
    id,
    seoManifest.pages[id as keyof typeof seoManifest.pages].title,
  ]),
) as Record<MarketingPageId, string>;

export const MARKETING_DESCRIPTIONS = Object.fromEntries(
  (Object.keys(seoManifest.pages) as MarketingPageId[]).map((id) => [
    id,
    seoManifest.pages[id as keyof typeof seoManifest.pages].description,
  ]),
) as Record<MarketingPageId, string>;

export const MARKETING_SLUGS = Object.keys(MARKETING_CONTENT) as MarketingPageId[];

export { seoManifest };
