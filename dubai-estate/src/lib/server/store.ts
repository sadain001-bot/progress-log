/**
 * Persistence layer (server only).
 * Default driver "file": seeds from the demo dataset and persists mutations to
 * DATA_DIR/store.json. "memory" is ephemeral (tests / serverless previews).
 * For production implement the same contract against db/schema.sql (docs/ARCHITECTURE.md).
 */
import fs from "node:fs";
import path from "node:path";
import { scryptSync, randomBytes, timingSafeEqual, randomUUID } from "node:crypto";
import type { Agent, AuditLog, Building, Community, Developer, Enquiry, Favourite, ImportLog, MarketSeries, Project, Property, Role, SavedSearch, Submission, User, Agency } from "../types";
import { COMMUNITIES } from "../data/communities";
import { DEVELOPERS, PROJECTS_REAL } from "../data/developers";
import { AGENCIES, AGENTS, BUILDINGS, DEMO_PROJECTS, MARKET_SERIES, PROPERTIES } from "../data/demo";

export interface State {
  version: number;
  communities: Community[]; developers: Developer[]; projects: Project[]; buildings: Building[]; properties: Property[];
  agencies: Agency[]; agents: Agent[]; marketSeries: MarketSeries[]; users: User[]; enquiries: Enquiry[]; submissions: Submission[];
  auditLogs: AuditLog[]; importLogs: ImportLog[]; savedSearches: SavedSearch[]; favourites: Favourite[]; pageViews: Record<string, number>;
}

const STATE_VERSION = 3;
const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), ".data");
const FILE = path.join(DATA_DIR, "store.json");

export function hashPassword(pw: string): string {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(pw, salt, 64).toString("hex")}`;
}

export function verifyPassword(pw: string, stored: string): boolean {
  const [, salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  const calc = scryptSync(pw, salt, 64);
  const buf = Buffer.from(hash, "hex");
  return buf.length === calc.length && timingSafeEqual(buf, calc);
}

export const DEMO_PASSWORD = "Demo@12345";
const DEMO_USERS: { name: string; email: string; role: Role; agentId?: string }[] = [
  { name: "Super Admin (Demo)", email: "superadmin@demo.ae", role: "super_admin" },
  { name: "Admin (Demo)", email: "admin@demo.ae", role: "admin" },
  { name: "Property Manager (Demo)", email: "manager@demo.ae", role: "property_manager" },
  { name: "Agent Layla (Demo)", email: "agent@demo.ae", role: "agent", agentId: "agt-1" },
  { name: "Content Manager (Demo)", email: "content@demo.ae", role: "content_manager" },
  { name: "Registered User (Demo)", email: "user@demo.ae", role: "user" },
];

function seed(): State {
  const now = new Date().toISOString();
  const users: User[] = process.env.ENABLE_DEMO_ACCOUNTS !== "false"
    ? DEMO_USERS.map((u, i) => ({ id: `usr-${i + 1}`, ...u, passwordHash: hashPassword(DEMO_PASSWORD), createdAt: now, active: true }))
    : [];
  const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
  return {
    version: STATE_VERSION,
    communities: clone(COMMUNITIES), developers: clone(DEVELOPERS), projects: clone([...PROJECTS_REAL, ...DEMO_PROJECTS]),
    buildings: clone(BUILDINGS), properties: clone(PROPERTIES), agencies: clone(AGENCIES), agents: clone(AGENTS), marketSeries: clone(MARKET_SERIES),
    users, enquiries: [], submissions: [], auditLogs: [], importLogs: [], savedSearches: [], favourites: [], pageViews: {},
  };
}

const g = globalThis as unknown as { __dubaiStore?: State; __dubaiTimer?: NodeJS.Timeout };

function load(): State {
  if (process.env.DATA_DRIVER === "memory") return seed();
  try {
    if (fs.existsSync(FILE)) {
      const parsed = JSON.parse(fs.readFileSync(FILE, "utf8")) as State;
      if (parsed.version === STATE_VERSION) return parsed;
    }
  } catch (e) {
    console.error("[store] failed to read store, reseeding", e);
  }
  const s = seed();
  writeNow(s);
  return s;
}

function writeNow(s: State) {
  if (process.env.DATA_DRIVER === "memory") return;
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmp = `${FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(s));
    fs.renameSync(tmp, FILE);
  } catch (e) {
    console.error("[store] persist failed (read-only filesystem?)", e);
  }
}

export function db(): State {
  if (!g.__dubaiStore) g.__dubaiStore = load();
  return g.__dubaiStore;
}

/** Apply a mutation and persist (debounced). */
export function mutate<T>(fn: (s: State) => T): T {
  const s = db();
  const out = fn(s);
  if (g.__dubaiTimer) clearTimeout(g.__dubaiTimer);
  g.__dubaiTimer = setTimeout(() => writeNow(s), 150);
  return out;
}

export const newId = (prefix: string) => `${prefix}-${randomUUID().slice(0, 8)}`;

export function audit(actor: { id: string; email: string } | null, action: string, entity: string, entityId: string, detail?: string, ip?: string) {
  mutate((s) => {
    s.auditLogs.unshift({ id: newId("aud"), at: new Date().toISOString(), actorId: actor?.id ?? "anonymous", actorEmail: actor?.email ?? "anonymous", action, entity, entityId, detail, ip });
    if (s.auditLogs.length > 5000) s.auditLogs.length = 5000;
  });
}
