// A roaster's website as typed by hand: "seycoffee.com", "www.sey.com/shop",
// "https://seycoffee.com/". Pure module: no React, no Expo.

// The address to open: as typed when it already has a scheme, else https.
export function websiteUrl(typed: string): string {
  const s = typed.trim();
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`;
}

// The address to show: no scheme, no leading "www.", no trailing slash.
export function websiteLabel(typed: string): string {
  return typed.trim().replace(/^[a-z][a-z0-9+.-]*:\/\//i, "").replace(/^www\./i, "").replace(/\/+$/, "");
}
