import { db } from "./store";
import type { Session } from "./auth";
import { can } from "../rbac";

export function propertyFormOptions(s: Session) {
  const st = db();
  const me = st.users.find((u) => u.id === s.uid);
  const manage = can(s.role, "properties.manage");
  return {
    communities: st.communities.map((c) => ({ slug: c.slug, name: c.name })),
    buildings: st.buildings.map((b) => ({ slug: b.slug, name: b.name, communitySlug: st.communities.find((c) => c.id === b.communityId)!.slug })),
    agents: st.agents.filter((a) => a.active).map((a) => ({ id: a.id, name: a.name })),
    canPublish: manage,
    ownAgentId: manage ? undefined : me?.agentId,
  };
}
