import type { NextConfig } from "next";

type UploadsPattern = {
  protocol: "http" | "https";
  hostname: string;
  pathname: string;
  port?: string;
};

// Маски путей, по которым лежат наши загрузки:
// - "/uploads/**" — раздача с диска бэкендом (старые ссылки);
// - "/storage/v1/object/public/uploads/**" — объекты в бакете Supabase Storage.
const UPLOAD_PATHNAMES = [
  "/uploads/**",
  "/storage/v1/object/public/uploads/**",
] as const;

function uploadsRemotePatterns(): UploadsPattern[] {
  const patterns: UploadsPattern[] = [];
  const seen = new Set<string>();

  const add = (
    protocol: "http" | "https",
    hostname: string,
    pathname: string,
    port?: string,
  ) => {
    const key = `${protocol}://${hostname}:${port ?? ""}${pathname}`;
    if (!hostname || seen.has(key)) return;
    seen.add(key);
    patterns.push({
      protocol,
      hostname,
      pathname,
      ...(port ? { port } : {}),
    });
  };

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (apiBase) {
    try {
      const parsed = new URL(apiBase);
      const protocol = parsed.protocol === "https:" ? "https" : "http";
      for (const pathname of UPLOAD_PATHNAMES) {
        add(protocol, parsed.hostname, pathname, parsed.port || undefined);
      }
    } catch {
      // ignore invalid NEXT_PUBLIC_API_BASE_URL
    }
  }

  const imageHost = process.env.NEXT_PUBLIC_IMAGE_HOST;
  if (imageHost) {
    add("https", imageHost, UPLOAD_PATHNAMES[1]);
    add("http", imageHost, UPLOAD_PATHNAMES[0]);
  }

  return patterns;
}

function apiOrigin(): string | null {
  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!apiBase) return null;
  try {
    return new URL(apiBase).origin;
  } catch {
    return null;
  }
}

/** Origin хоста картинок (Supabase Storage) для CSP img-src. */
function imageOriginHost(): string | null {
  const host = process.env.NEXT_PUBLIC_IMAGE_HOST?.trim();
  if (!host) return null;
  return host.startsWith("http") ? host : `https://${host}`;
}

function contentSecurityPolicy(): string {
  const isDev = process.env.NODE_ENV !== "production";
  const origin = apiOrigin();
  const imageOrigin = imageOriginHost();

  const scriptSrc = isDev
    ? "'self' 'unsafe-inline' 'unsafe-eval'"
    : "'self' 'unsafe-inline'";

  const imgSrc = ["'self'", "data:", "blob:", origin, imageOrigin]
    .filter(Boolean)
    .join(" ");
  const connectSrc = ["'self'", origin].filter(Boolean).join(" ");

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imgSrc}`,
    "font-src 'self' data:",
    `connect-src ${connectSrc}`,
    "frame-src 'self' blob:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ];

  if (!isDev) {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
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
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: contentSecurityPolicy(),
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  reactStrictMode: true,
};

export default nextConfig;
