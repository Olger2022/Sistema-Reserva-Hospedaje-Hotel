import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      roleSlug: string;
      roleName: string;
      twoFactorEnabled: boolean;
      permissions: string[];
    } & DefaultSession["user"];
  }

  interface User {
    roleSlug?: string;
    roleName?: string;
    tokenVersion?: number;
    twoFactorEnabled?: boolean;
  }
}
