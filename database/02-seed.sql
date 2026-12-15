-- Fictional sample data. Usernames match frontend/lib/auth/demo-accounts.ts (sam, officer1).

INSERT INTO users (id, username, role, full_name, email, phone, address, policy_number, vehicle_plate, vehicle_model) VALUES
(1, 'sam',      'CUSTOMER', 'Sam Tan',      'sam@example.com',      '+60 12-345 6789', '12 Jalan Bukit, 50450 Kuala Lumpur', 'POL-2026-00123', 'WXY 1234', 'Perodua Myvi 2022'),
(2, 'officer1', 'OFFICER',  'Officer Lee',  'officer1@example.com', NULL, NULL, NULL, NULL, NULL),
(3, 'officer2', 'OFFICER',  'Officer Wong', 'officer2@example.com', NULL, NULL, NULL, NULL, NULL),
(4, 'alex',     'CUSTOMER', 'Alex Kumar',   'alex@example.com',     '+60 16-987 6543', '8 Jalan Ampang, 50450 Kuala Lumpur', 'POL-2026-00456', 'VBN 5678', 'Honda City 2021');

SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));

-- Every demo account uses the password "password" (matches frontend/lib/auth/demo-accounts.ts).
UPDATE users SET password_hash = crypt('password', gen_salt('bf', 8));

-- Sam last checked his notifications 10 days ago, so the 2 officer updates on claim 3 are unread.
UPDATE users SET notifications_read_at = now() - interval '10 days' WHERE username = 'sam';
-- Officers last checked a day ago, so Sam's new claim 1 (30 minutes old) is 1 unread for each.
UPDATE users SET notifications_read_at = now() - interval '1 day' WHERE role = 'OFFICER';

-- One claim in every status. Claim 2 is "stuck": HIGH priority, submitted 4 days ago, nobody has taken it on.
-- priority is not inserted: the database works it out from the 3 answers.
INSERT INTO claims (id, customer_id, contact_name, contact_email, contact_phone, policy_number, vehicle_plate,
                    incident_type, incident_date, location, description,
                    anyone_injured, car_drivable, damage_severity,
                    status, ai_summary, ai_summary_source, assigned_officer_id, created_at, updated_at) VALUES
(1, 1, 'Sam Tan', 'sam@example.com', '+60 12-345 6789', 'POL-2026-00123', 'WXY 1234',
 'Car park collision', now() - interval '1 day', 'Level 2 car park, Mid Valley Megamall',
 'Another car reversed into my rear bumper while I was parked. The driver left a note with his phone number.',
 false, true, 'MINOR',     -- LOW
 'SUBMITTED', NULL, NULL, NULL, now() - interval '30 minutes', now() - interval '30 minutes'),

(2, 4, 'Alex Kumar', 'alex@example.com', '+60 16-987 6543', 'POL-2026-00456', 'VBN 5678',
 'Road accident', now() - interval '4 days', 'Federal Highway near Subang',
 'I was rear-ended in heavy traffic. My car cannot be driven and was towed to a workshop.',
 false, false, 'MAJOR',    -- HIGH: can't be driven, major damage
 'SUBMITTED', NULL, NULL, NULL, now() - interval '4 days', now() - interval '4 days'),

(3, 1, 'Sam Tan', 'sam@example.com', '+60 12-345 6789', 'POL-2026-00123', 'WXY 1234',
 'Windscreen damage', now() - interval '5 days', 'North-South Expressway, km 312',
 'A stone hit the windscreen and made a long crack across the driver side.',
 false, true, 'MODERATE',  -- LOW
 'INFO_REQUESTED', 'Cracked windscreen from road debris. No injuries.', 'AI', 2,
 now() - interval '5 days', now() - interval '3 days'),

(4, 1, 'Sam Tan', 'sam@example.com', '+60 12-345 6789', 'POL-2026-00123', 'WXY 1234',
 'Flood damage', now() - interval '20 days', 'Taman Sri Muda, Shah Alam',
 'Flash flood reached the doors. Engine will not start.',
 false, false, 'MAJOR',    -- HIGH: can't be driven
 'APPROVED', 'Flood water entered the car; engine does not start.', 'AI', 2,
 now() - interval '20 days', now() - interval '15 days'),

(5, 4, 'Alex Kumar', 'alex@example.com', '+60 16-987 6543', 'POL-2026-00456', 'VBN 5678',
 'Scratch', now() - interval '10 days', 'Home driveway',
 'Found a long scratch on the passenger door. Not sure when it happened.',
 false, true, 'MINOR',     -- LOW
 'REJECTED', 'Scratch of unknown cause and date.', 'AI', 3,
 now() - interval '10 days', now() - interval '8 days'),

(6, 4, 'Alex Kumar', 'alex@example.com', '+60 16-987 6543', 'POL-2026-00456', 'VBN 5678',
 'Side mirror broken', now() - interval '2 days', 'Jalan Tun Razak',
 'A motorcycle hit my side mirror while I was stopped at a traffic light. The rider hurt his arm.',
 true, true, 'MINOR',      -- HIGH: someone was injured
 'IN_REVIEW', 'Side mirror broken by a motorcycle; the rider was injured.', 'AI', 3,
 now() - interval '2 days', now() - interval '1 day');

SELECT setval('claims_id_seq', (SELECT MAX(id) FROM claims));

-- Photos uploaded together with the claim
INSERT INTO claim_photos (claim_id, url, created_at) VALUES
(1, '/uploads/sample-bumper.jpg',     now() - interval '29 minutes'),
(3, '/uploads/sample-windscreen.jpg', now() - interval '5 days' + interval '1 minute');

INSERT INTO status_history (claim_id, from_status, to_status, actor_id, actor_role, reason, created_at) VALUES
(1, NULL,             'SUBMITTED',      1, 'CUSTOMER', NULL, now() - interval '30 minutes'),
(2, NULL,             'SUBMITTED',      4, 'CUSTOMER', NULL, now() - interval '4 days'),
(3, NULL,             'SUBMITTED',      1, 'CUSTOMER', NULL, now() - interval '5 days'),
(3, 'SUBMITTED',      'IN_REVIEW',      2, 'OFFICER',  NULL, now() - interval '4 days'),
(3, 'IN_REVIEW',      'INFO_REQUESTED', 2, 'OFFICER',  'Please upload a close-up photo of the crack and your windscreen receipt if already repaired.', now() - interval '3 days'),
(4, NULL,             'SUBMITTED',      1, 'CUSTOMER', NULL, now() - interval '20 days'),
(4, 'SUBMITTED',      'IN_REVIEW',      2, 'OFFICER',  NULL, now() - interval '19 days'),
(4, 'IN_REVIEW',      'APPROVED',       2, 'OFFICER',  'Flood damage is covered under your comprehensive policy.', now() - interval '15 days'),
(5, NULL,             'SUBMITTED',      4, 'CUSTOMER', NULL, now() - interval '10 days'),
(5, 'SUBMITTED',      'IN_REVIEW',      3, 'OFFICER',  NULL, now() - interval '9 days'),
(5, 'IN_REVIEW',      'REJECTED',       3, 'OFFICER',  'Damage of unknown date and cause is not covered.', now() - interval '8 days'),
(6, NULL,             'SUBMITTED',      4, 'CUSTOMER', NULL, now() - interval '2 days'),
(6, 'SUBMITTED',      'IN_REVIEW',      3, 'OFFICER',  NULL, now() - interval '1 day');
