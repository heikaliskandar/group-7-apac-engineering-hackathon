// The claim fields a customer fills in. Shared by submit (POST /claims) and edit (PATCH /claims/:id),
// so both validate exactly the same way.
// "\\S" = must contain at least one non-space character (blocks "   ")
const NOT_BLANK = '\\S';
const text = (max) => ({ type: 'string', minLength: 1, maxLength: max, pattern: NOT_BLANK });

export const CLAIM_FIELD_SCHEMAS = {
  // Personal details (pre-filled from GET /me)
  contactName: text(100),
  contactEmail: { type: 'string', format: 'email', maxLength: 200 },
  contactPhone: text(30),
  policyNumber: text(50),
  vehiclePlate: text(20),

  // The incident: what, when, where
  incidentType: text(100),
  incidentDate: { type: 'string', format: 'date-time' },
  location: text(200),
  description: { type: 'string', minLength: 10, maxLength: 5000, pattern: NOT_BLANK },

  // Priority questions (the database works out HIGH/LOW from these)
  anyoneInjured: { type: 'boolean' },
  carDrivable: { type: 'boolean' },
  damageSeverity: { type: 'string', enum: ['MINOR', 'MODERATE', 'MAJOR'] },
};

// API field -> database column
export const CLAIM_FIELD_COLUMNS = {
  contactName: 'contact_name',
  contactEmail: 'contact_email',
  contactPhone: 'contact_phone',
  policyNumber: 'policy_number',
  vehiclePlate: 'vehicle_plate',
  incidentType: 'incident_type',
  incidentDate: 'incident_date',
  location: 'location',
  description: 'description',
  anyoneInjured: 'anyone_injured',
  carDrivable: 'car_drivable',
  damageSeverity: 'damage_severity',
};

// Friendly names for the tracker ("Changed: description, location")
export const CLAIM_FIELD_LABELS = {
  contact_name: 'name', contact_email: 'email', contact_phone: 'phone', policy_number: 'policy number',
  vehicle_plate: 'car plate', incident_type: 'what happened', incident_date: 'date', location: 'location',
  description: 'description', anyone_injured: 'injuries', car_drivable: 'car can be driven', damage_severity: 'damage',
};

export function clean(value) {
  return typeof value === 'string' ? value.trim() : value;
}

export function assertNotFuture(incidentDate, HttpError) {
  if (incidentDate && new Date(incidentDate) > new Date()) {
    throw new HttpError(400, 'incidentDate cannot be in the future');
  }
}
