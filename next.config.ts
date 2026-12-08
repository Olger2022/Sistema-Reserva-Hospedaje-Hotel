import type { NextConfig } from "next";
import http from "node:http";

// Node 27 sets null prototype on IncomingMessage.headers; Next.js 16.5.1 calls headers.hasOwnProperty()
const serverProto = http.Server.prototype as unknown as {
  __hcPatchedEmit?: boolean;
  emit: (event: string, ...args: unknown[]) => boolean;
};
if (!serverProto.__hcPatchedEmit) {
  serverProto.__hcPatchedEmit = true;
  const origEmit = serverProto.emit;
  serverProto.emit = function (event: string, ...args: unknown[]) {
    if (event === "request") {
      const req = args[0] as { headers?: Record<string, unknown> } | undefined;
      if (req?.headers && Object.getPrototypeOf(req.headers) === null) {
        Object.setPrototypeOf(req.headers, Object.prototype);
      }
    }
    return origEmit.apply(this, [event, ...args]);
  };
}

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "plus.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(self)",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
