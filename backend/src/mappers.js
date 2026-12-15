// Turn database rows (snake_case) into API objects (camelCase) that match the README contract.

export function toClaim(row) {
  return {
    id: String(row.id),
    customerId: String(row.customer_id),
    contactName: row.contact_name,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    policyNumber: row.policy_number,
    vehiclePlate: row.vehicle_plate,
    incidentType: row.incident_type,
    incidentDate: row.incident_date,
    location: row.location,
    description: row.description,
    anyoneInjured: row.anyone_injured,
    carDrivable: row.car_drivable,
    damageSeverity: row.damage_severity,
    priority: row.priority,
    status: row.status,
    aiSummary: row.ai_summary ?? undefined,
    aiSummarySource: row.ai_summary_source ?? undefined, // 'AI' or 'FALLBACK'
    assignedOfficerId: row.assigned_officer_id ? String(row.assigned_officer_id) : undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toHistoryEntry(row) {
  return {
    id: String(row.id),
    claimId: String(row.claim_id),
    fromStatus: row.from_status,
    toStatus: row.to_status,
    actor: { id: String(row.actor_id), role: row.actor_role, name: row.actor_name },
    reason: row.reason ?? undefined,
    createdAt: row.created_at,
  };
}

export function toReply(row) {
  return {
    id: String(row.id),
    claimId: String(row.claim_id),
    authorId: String(row.author_id),
    message: row.message,
    createdAt: row.created_at,
  };
}

export function toProfile(row) {
  return {
    id: String(row.id),
    username: row.username,
    role: row.role,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    policyNumber: row.policy_number,
    vehiclePlate: row.vehicle_plate,
    vehicleModel: row.vehicle_model,
  };
}
