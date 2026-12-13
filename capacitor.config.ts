import type { CapacitorConfig } from "@capacitor/cli";
const config: CapacitorConfig = {
  appId: "io.aniverse.app", appName: "AniVerse", webDir: "public",
  server: { url: process.env.CAP_URL, cleartext: false }
};
export default config;
