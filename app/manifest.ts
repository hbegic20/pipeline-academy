import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "StackQuest",
    short_name: "StackQuest",
    description: "Learn how software systems work by watching them run in 3D.",
    start_url: "/",
    display: "standalone",
    background_color: "#0e1620",
    theme_color: "#0e1620",
    icons: [],
  };
}
