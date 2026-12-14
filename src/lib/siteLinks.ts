// Public links that are not environment configuration and are safe to import
// from client components.

// Canonical Google Maps listing for the studio. The place ID pins the actual
// Kadam Production business card (5QVF+Q8M, Gaurav Path Road), so the address
// opens the exact location instead of searching for the street name.
export const GOOGLE_MAPS_PLACE_URL =
  'https://www.google.com/maps/search/?api=1&query=Kadam+Production&query_place_id=ChIJsdjwLetN4DsR3FE6b-76AR4';

// The operations app. Each login shortcut opens the app login page with the
// matching tab already selected.
export const APP_LOGIN_URL = 'https://app.kadamproduction.in/login';

export function appLoginUrl(tab: 'staff' | 'admin' = 'staff') {
  return `${APP_LOGIN_URL}?tab=${tab}`;
}
