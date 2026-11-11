import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com", pathname: "/vi/**" },
      { protocol: "https", hostname: "pbs.twimg.com", pathname: "/amplify_video_thumb/**" },
    ],
  },
};

export default nextConfig;
