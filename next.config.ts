import type { NextConfig } from "next";

type UploadsPattern = {
  protocol: "http" | "https";
  hostname: string;
  pathname: "/uploads/**";
  port?: string;
};

function uploadsRemotePatterns(): UploadsPattern[] {
  const patterns: UploadsPattern[] = [];
  const seen = new Set<string>();

  const add = (
    protocol: "http" | "https",
    hostname: string,
    port?: string,
  ) => {
    const key = `${protocol}://${hostname}:${port ?? ""}`;
    if (!hostname || seen.has(key)) return;
    seen.add(key);
    patterns.push({
      protocol,
      hostname,
      pathname: "/uploads/**",
      ...(port ? { port } : {}),
    });
  };

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (apiBase) {
    try {
      const parsed = new URL(apiBase);
      add(
        parsed.protocol === "https:" ? "https" : "http",
        parsed.hostname,
        parsed.port || undefined,
      );
    } catch {
      // ignore invalid NEXT_PUBLIC_API_BASE_URL
    }
  }

  const imageHost = process.env.NEXT_PUBLIC_IMAGE_HOST;
  if (imageHost) {
    add("http", imageHost);
    add("https", imageHost);
  }

  return patterns;
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: uploadsRemotePatterns(),
  },
  async rewrites() {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL?.replace(/\/$/, "");
    if (!apiBase) return [];
    return [
      {
        source: "/uploads/:path*",
        destination: `${apiBase}/uploads/:path*`,
      },
    ];
  },
  reactStrictMode: true,
};

export default nextConfig;
