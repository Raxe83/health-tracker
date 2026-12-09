import { RELEASES_REPO } from './config';
import { isNewerVersion } from './version';

export type ApkRelease = { version: string; url: string; notes: string };

type GithubRelease = {
  tag_name?: string;
  body?: string | null;
  draft?: boolean;
  prerelease?: boolean;
  assets?: { name?: string; browser_download_url?: string }[];
};

/**
 * Fragt das neueste GitHub-Release ab. Gibt es eine höhere Version als `currentVersion` mit einer APK-Datei,
 * kommt sie zurück, sonst null. Netzwerkfehler und fehlendes Repository ergeben ebenfalls null.
 */
export async function fetchNewerApk(currentVersion: string): Promise<ApkRelease | null> {
  if (!RELEASES_REPO) return null;
  try {
    const res = await fetch(`https://api.github.com/repos/${RELEASES_REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) return null;
    const release = (await res.json()) as GithubRelease;
    if (!release.tag_name || release.draft || release.prerelease) return null;
    if (!isNewerVersion(release.tag_name, currentVersion)) return null;
    const apk = release.assets?.find((a) => a.name?.toLowerCase().endsWith('.apk') && a.browser_download_url);
    if (!apk?.browser_download_url) return null;
    return { version: release.tag_name.replace(/^v/, ''), url: apk.browser_download_url, notes: (release.body ?? '').trim() };
  } catch (e) {
    console.warn('APK-Release konnte nicht geprüft werden', e);
    return null;
  }
}
