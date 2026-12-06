// Opens the app's Facebook Page. On the phone the https link is handed to
// Android/iOS, which route it into the installed Facebook app when app links are
// enabled and into the browser otherwise. The web build is one static file with
// no linker, so the link opens in a new tab instead of navigating away from the
// running game.
import { Linking, Platform } from 'react-native';
import { getFacebookPageUrl } from './facebookConfig';

/** Resolves true when a browser or the Facebook app took the link. */
export async function openFacebookPage() {
  const url = getFacebookPageUrl();
  if (!url) {
    return false;
  }

  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined' && typeof window.open === 'function') {
        window.open(url, '_blank', 'noopener,noreferrer');
        return true;
      }
    }

    await Linking.openURL(url);
    return true;
  } catch {
    return false;
  }
}
