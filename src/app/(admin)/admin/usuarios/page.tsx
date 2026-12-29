"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Shield, Plus, Activity, Search } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { coincideBusqueda, formatDateEC } from "@/lib/utils";
import { traducirModuloSistema } from "@/lib/estados-es";

interface RoleMatrixItem {
  id: string;
  name: string;
  slug: string;
  rolePermissions: Array<{ permissionId: string; allowed: boolean }>;
}

interface PermissionItem {
  id: string;
  module: string;
  action: string;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<Array<{ id: string; name: string; email: string; isActive: boolean; twoFactorEnabled: boolean; role: { id: string; name: string; slug: string } | null }>>([]);
  const [roles, setRoles] = useState<Array<{ id: string; name: string; slug: string }>>([]);
  const [auditLogs, setAuditLogs] = useState<Array<{ id: string; action: string; module: string; details: string | null; ipAddress: string | null; createdAt: string; user: { name: string } | null }>>([]);
  const [matrixRoles, setMatrixRoles] = useState<RoleMatrixItem[]>([]);
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);

  const [newUser, setNewUser] = useState({ name: "", email: "", roleId: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const [busquedaUsr, setBusquedaUsr] = useState("");
  const [filtroRol, setFiltroRol] = useState("ALL");
  const [filtroModuloAudit, setFiltroModuloAudit] = useState("ALL");

  const usuariosFiltrados = useMemo(
    () =>
      users.filter((u) => {
        if (filtroRol !== "ALL" && u.role?.id !== filtroRol) return false;
        return coincideBusqueda([u.name, u.email, u.role?.name], busquedaUsr);
      }),
    [users, busquedaUsr, filtroRol]
  );

  const logsFiltrados = useMemo(
    () =>
      auditLogs.filter((l) => {
        if (filtroModuloAudit !== "ALL" && l.module !== filtroModuloAudit) return false;
        return coincideBusqueda([l.action, l.module, l.details, l.user?.name, l.ipAddress], busquedaUsr);
      }),
    [auditLogs, busquedaUsr, filtroModuloAudit]
  );

  const applyUsersData = useCallback((
    uData: {
      users?: typeof users;
      roles?: typeof roles;
      auditLogs?: typeof auditLogs;
    } | null,
    rData: {
      roles?: RoleMatrixItem[];
      permissions?: PermissionItem[];
    } | null
  ) => {
    if (uData) {
      setUsers(uData.users || []);
      setRoles(uData.roles || []);
      setAuditLogs(uData.auditLogs || []);
      const firstRoleId = uData.roles?.[0]?.id;
      if (firstRoleId) {
        setNewUser((prev) => ({ ...prev, roleId: prev.roleId || firstRoleId }));
      }
    }
    if (rData) {
      setMatrixRoles(rData.roles || []);
      setPermissions(rData.permissions || []);
    }
  }, []);

  async function load() {
    const [uRes, rRes] = await Promise.all([
      fetch("/api/admin/users"),
      fetch("/api/admin/roles"),
    ]);
    applyUsersData(
      uRes.ok ? await uRes.json() : null,
      rRes.ok ? await rRes.json() : null
    );
  }

  useEffect(() => {
    let active = true;
    Promise.all([fetch("/api/admin/users"), fetch("/api/admin/roles")])
      .then(async ([uRes, rRes]) => {
        const uData = uRes.ok ? await uRes.json() : null;
        const rData = rRes.ok ? await rRes.json() : null;
        if (active) applyUsersData(uData, rData);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [applyUsersData]);

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newUser),
    });
    if (res.ok) {
      setNewUser({ name: "", email: "", roleId: roles[0]?.id || "" });
      setMsg("Usuario creado con contraseña inicial Caballerito2026!");
      load();
    }
  }

  async function togglePermission(roleId: string, permissionId: string, current: boolean) {
    const res = await fetch("/api/admin/roles", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ roleId, permissionId, isAllowed: !current }),
    });
    if (res.ok) {
      setMsg("Matriz de permisos actualizada");
      load();
    }
  }

  const modules = Array.from(new Set(permissions.map((p) => p.module)));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold flex items-center gap-2">
          <Shield className="h-6 w-6 text-primary" /> Usuarios, Matriz RBAC y Auditoria
        </h1>
        <p className="text-sm text-muted-foreground">
          Gestiona cuentas del personal, edita permisos por modulo/accion en vivo y revisa la bitacora.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300">
          {msg}
        </div>
      )}

      {/* Users */}
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-base">
              Personal y Usuarios ({usuariosFiltrados.length} de {users.length})
            </CardTitle>
            <form onSubmit={createUser} className="flex flex-wrap gap-2">
              <Input
                required
                placeholder="Nombre"
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                className="w-36"
              />
              <Input
                required
                type="email"
                placeholder="correo@hotel.com"
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                className="w-44"
              />
              <Select
                value={newUser.roleId}
                onChange={(e) => setNewUser({ ...newUser, roleId: e.target.value })}
                className="w-40"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </Select>
              <Button type="submit" size="sm">
                <Plus className="h-4 w-4" /> Crear
              </Button>
            </form>
          </div>
          <div className="flex flex-wrap gap-2">
            <div className="relative w-full sm:w-56">
              <Search className="h-4 w-4 absolute left-3 top-3 text-muted-foreground" />
              <Input
                placeholder="Buscar usuario, correo o accion..."
                value={busquedaUsr}
                onChange={(e) => setBusquedaUsr(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select
              value={filtroRol}
              onChange={(e) => setFiltroRol(e.target.value)}
              className="w-full sm:w-48"
            >
              <option value="ALL">Todos los roles</option>
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </Select>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="border-b border-border text-xs text-muted-foreground">
              <tr>
                <th className="py-2 pr-4">Usuario</th>
                <th className="py-2 pr-4">Rol</th>
                <th className="py-2 pr-4">2FA</th>
                <th className="py-2">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {usuariosFiltrados.map((u) => (
                <tr key={u.id}>
                  <td className="py-2.5 pr-4">
                    <p className="font-bold">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </td>
                  <td className="py-2.5 pr-4">
                    <Badge variant="outline">{u.role?.name || "Huesped"}</Badge>
                  </td>
                  <td className="py-2.5 pr-4 text-xs">
                    {u.twoFactorEnabled ? "Activo ✓" : "Inactivo"}
                  </td>
                  <td className="py-2.5">
                    <Badge variant={u.isActive ? "success" : "destructive"}>
                      {u.isActive ? "Activo" : "Inactivo"}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Editable RBAC Matrix */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Matriz de Permisos por Rol (Editable)</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="p-2 text-left">Modulo</th>
                {matrixRoles.filter((r) => r.slug !== "GUEST").map((r) => (
                  <th key={r.id} className="p-2 text-center">{r.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {modules.map((mod) => {
                const viewPerm = permissions.find((p) => p.module === mod && p.action === "view");
                if (!viewPerm) return null;
                return (
                  <tr key={mod} className="border-b border-border/40">
                    <td className="p-2 font-bold">{traducirModuloSistema(mod)}</td>
                    {matrixRoles
                      .filter((r) => r.slug !== "GUEST")
                      .map((role) => {
                        const rp = role.rolePermissions.find(
                          (x) => x.permissionId === viewPerm.id
                        );
                        const allowed = role.slug === "SUPER_ADMIN" || Boolean(rp?.allowed);
                        return (
                          <td key={role.id} className="p-2 text-center">
                            <input
                              type="checkbox"
                              checked={allowed}
                              disabled={role.slug === "SUPER_ADMIN"}
                              onChange={() => togglePermission(role.id, viewPerm.id, allowed)}
                            />
                          </td>
                        );
                      })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Audit Log */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" /> Bitacora de Auditoria ({logsFiltrados.length})
          </CardTitle>
          <Select
            value={filtroModuloAudit}
            onChange={(e) => setFiltroModuloAudit(e.target.value)}
            className="w-full sm:w-44"
          >
            <option value="ALL">Todos los modulos</option>
            {Array.from(new Set(auditLogs.map((l) => l.module))).map((m) => (
              <option key={m} value={m}>{traducirModuloSistema(m)}</option>
            ))}
          </Select>
        </CardHeader>
        <CardContent className="space-y-2 text-xs max-h-80 overflow-y-auto">
          {logsFiltrados.map((log) => (
            <div key={log.id} className="flex justify-between border-b border-border/50 pb-1.5">
              <div>
                <span className="font-bold text-primary">{log.action}</span> ({log.module}) —{" "}
                <span>{log.user?.name || "Sistema / Anonimo"}</span>
                {log.details && <span className="text-muted-foreground"> • {log.details}</span>}
              </div>
              <span className="text-muted-foreground shrink-0">
                {formatDateEC(log.createdAt)} • IP: {log.ipAddress || "127.0.0.1"}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
