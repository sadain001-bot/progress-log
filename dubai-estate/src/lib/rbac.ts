import type { Role } from "./types";

export type Permission =
  | "admin.access" | "properties.manage" | "properties.own" | "submissions.review" | "enquiries.manage"
  | "catalog.manage" | "market.manage" | "import.run" | "users.manage" | "agents.manage" | "audit.view" | "stats.view";

export const ROLE_LABEL: Record<Role, string> = {
  super_admin: "Super Admin", admin: "Admin", property_manager: "Property Manager", agent: "Agent", content_manager: "Content Manager", user: "Registered User",
};

const MATRIX: Record<Role, Permission[]> = {
  super_admin: ["admin.access", "properties.manage", "properties.own", "submissions.review", "enquiries.manage", "catalog.manage", "market.manage", "import.run", "users.manage", "agents.manage", "audit.view", "stats.view"],
  admin: ["admin.access", "properties.manage", "properties.own", "submissions.review", "enquiries.manage", "catalog.manage", "market.manage", "import.run", "agents.manage", "audit.view", "stats.view"],
  property_manager: ["admin.access", "properties.manage", "properties.own", "submissions.review", "enquiries.manage", "import.run", "stats.view"],
  agent: ["admin.access", "properties.own", "enquiries.manage"],
  content_manager: ["admin.access", "catalog.manage", "market.manage", "stats.view"],
  user: [],
};

export const can = (role: Role | undefined, p: Permission) => !!role && MATRIX[role].includes(p);
export const ROLE_MATRIX = MATRIX;
