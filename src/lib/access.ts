import type { AppRole, LandlordStatus, Profile } from "./auth-context";

export type ProtectedArea = "landlord" | "tenant" | "developer";

export function canEnterArea(
  profile: Pick<Profile, "role" | "landlord_status"> | null,
  area: ProtectedArea,
) {
  if (!profile || profile.role !== area) return false;
  return area !== "landlord" || profile.landlord_status === "approved";
}

export function canManageLandlordData(role: AppRole | null, landlordStatus: LandlordStatus) {
  return role === "landlord" && landlordStatus === "approved";
}

export function canReadTenantData(
  requesterRole: AppRole | null,
  requesterId: string,
  linkedTenantUserId: string | null,
) {
  return (
    requesterRole === "tenant" && linkedTenantUserId !== null && requesterId === linkedTenantUserId
  );
}

export function canReadLandlordData(
  requesterRole: AppRole | null,
  requesterId: string,
  landlordId: string,
  landlordStatus: LandlordStatus,
) {
  return (
    requesterRole === "landlord" && landlordStatus === "approved" && requesterId === landlordId
  );
}
