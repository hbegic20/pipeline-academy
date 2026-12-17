import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StackQuest",
    short_name: "StackQuest",
    description: "Learn how software systems work by watching them run in 3D.",
    start_url: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0e1620",
    theme_color: "#0e1620",
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png" },
      { src: "/pwa-icon/maskable-512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
