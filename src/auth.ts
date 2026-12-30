import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { verifyTotpCode } from "@/lib/auth/totp";
import { decryptSensitive } from "@/lib/security";
import { getPermissionsForRoleSlug } from "@/lib/auth/rbac";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  totpCode: z.string().optional(),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  adapter: PrismaAdapter(prisma) as never,
  session: {
    strategy: "jwt",
    maxAge: 60 * 60 * 24 * 7, // 7 days
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            allowDangerousEmailAccountLinking: true,
          }),
        ]
      : []),
    Credentials({
      name: "Credenciales",
      credentials: {
        email: { label: "Correo", type: "email" },
        password: { label: "Contraseña", type: "password" },
        totpCode: { label: "Codigo 2FA", type: "text" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          throw new Error("INVALID_CREDENTIALS");
        }

        const email = parsed.data.email.toLowerCase().trim();
        const user = await prisma.user.findUnique({
          where: { email },
          include: { role: true },
        });

        if (!user || !user.passwordHash) {
          throw new Error("INVALID_CREDENTIALS");
        }

        if (!user.isActive) {
          throw new Error("ACCOUNT_DISABLED");
        }

        if (user.lockedUntil && user.lockedUntil > new Date()) {
          throw new Error("ACCOUNT_LOCKED");
        }

        const validPassword = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );

        if (!validPassword) {
          const attempts = user.failedLoginAttempts + 1;
          const lockUntil =
            attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
          await prisma.user.update({
            where: { id: user.id },
            data: {
              failedLoginAttempts: attempts,
              lockedUntil: lockUntil,
            },
          });
          throw new Error(lockUntil ? "ACCOUNT_LOCKED" : "INVALID_CREDENTIALS");
        }

        if (!user.emailVerified) {
          throw new Error("EMAIL_NOT_VERIFIED");
        }

        // Check 2FA if enabled
        if (user.twoFactorEnabled && user.twoFactorSecret) {
          const code = parsed.data.totpCode?.trim();
          if (!code) {
            throw new Error("2FA_REQUIRED");
          }
          const secret = decryptSensitive(user.twoFactorSecret);
          if (!verifyTotpCode(secret, code)) {
            throw new Error("INVALID_2FA");
          }
        }

        // Reset failed login counter
        await prisma.user.update({
          where: { id: user.id },
          data: {
            failedLoginAttempts: 0,
            lockedUntil: null,
          },
        });

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.image,
          roleSlug: user.role?.slug ?? "GUEST",
          roleName: user.role?.name ?? "Cliente (Huesped)",
          tokenVersion: user.tokenVersion,
          twoFactorEnabled: user.twoFactorEnabled,
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" && user.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email },
          include: { role: true },
        });
        if (dbUser && !dbUser.roleId) {
          const guestRole = await prisma.role.findUnique({
            where: { slug: "GUEST" },
          });
          if (guestRole) {
            await prisma.user.update({
              where: { id: dbUser.id },
              data: {
                roleId: guestRole.id,
                emailVerified: dbUser.emailVerified ?? new Date(),
              },
            });
          }
        }
      }
      return true;
    },
    async jwt({ token, user, trigger }) {
      if (user) {
        token.sub = user.id;
        token.roleSlug = (user as { roleSlug?: string }).roleSlug ?? "GUEST";
        token.roleName =
          (user as { roleName?: string }).roleName ?? "Cliente (Huesped)";
        token.tokenVersion =
          (user as { tokenVersion?: number }).tokenVersion ?? 0;
        token.twoFactorEnabled =
          (user as { twoFactorEnabled?: boolean }).twoFactorEnabled ?? false;
      }

      if (token.sub && (trigger === "update" || !token.roleSlug || !token.permissions)) {
        const dbUser = await prisma.user.findUnique({
          where: { id: token.sub },
          include: { role: true },
        });
        if (dbUser) {
          // Enforce global logout via tokenVersion
          if (
            typeof token.tokenVersion === "number" &&
            dbUser.tokenVersion !== token.tokenVersion &&
            !user
          ) {
            return { ...token, invalidated: true };
          }
          const slug = dbUser.role?.slug ?? "GUEST";
          token.roleSlug = slug;
          token.roleName = dbUser.role?.name ?? "Cliente (Huesped)";
          token.tokenVersion = dbUser.tokenVersion;
          token.twoFactorEnabled = dbUser.twoFactorEnabled;
          token.permissions = await getPermissionsForRoleSlug(slug);
        }
      } else if (token.sub) {
        // Lightweight tokenVersion check for "logout all devices"
        const dbUser = await prisma.user.findUnique({
          where: { id: token.sub },
          select: { tokenVersion: true, isActive: true },
        });
        if (
          !dbUser ||
          !dbUser.isActive ||
          (typeof token.tokenVersion === "number" &&
            dbUser.tokenVersion !== token.tokenVersion)
        ) {
          return { ...token, invalidated: true };
        }
      }

      return token;
    },
    async session({ session, token }) {
      if ((token as { invalidated?: boolean }).invalidated) {
        return { ...session, user: undefined } as never;
      }
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.roleSlug = (token.roleSlug as string) ?? "GUEST";
        session.user.roleName =
          (token.roleName as string) ?? "Cliente (Huesped)";
        session.user.twoFactorEnabled = Boolean(token.twoFactorEnabled);
        session.user.permissions = (token.permissions as string[]) ?? [];
      }
      return session;
    },
  },
  events: {
    async signIn({ user }) {
      if (user?.id) {
        await prisma.auditLog.create({
          data: {
            userId: user.id,
            action: "LOGIN",
            module: "auth",
            entityType: "User",
            entityId: user.id,
            details: `Inicio de sesion exitoso (${user.email})`,
          },
        });
      }
    },
  },
});
