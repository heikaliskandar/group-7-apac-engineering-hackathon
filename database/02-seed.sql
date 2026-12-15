-- Sample claims so the team can develop and demo against realistic data.
-- One claim in every status, plus one "stuck" claim (submitted 3 days ago, never handled).

INSERT INTO claims (id, claimant_name, claimant_email, description, status, category, urgency,
                    draft_reply, ai_reason, final_reply, reviewed_by, created_at, updated_at) VALUES
(1, 'Ali Rahman', 'ali@example.com',
 'My car was hit from behind at a traffic light this morning. The rear bumper is damaged and the other driver gave me his details.',
 'Submitted', NULL, NULL, NULL, NULL, NULL, NULL,
 now() - interval '20 minutes', now() - interval '20 minutes'),

(2, 'Mei Lin Tan', 'meilin@example.com',
 'A pipe burst in my kitchen last night and the whole ground floor is flooded. Water is still coming in and we cannot stay in the house.',
 'Submitted', NULL, NULL, NULL, NULL, NULL, NULL,
 now() - interval '3 days', now() - interval '3 days'),

(3, 'Raj Kumar', 'raj@example.com',
 'My suitcase did not arrive after my flight from Singapore to Sydney. The airline says it may take a week to find it.',
 'AI Drafted', 'Travel', 'Low',
 'Dear Raj, we are sorry your baggage was delayed. Please send us the airline''s Property Irregularity Report and receipts for any essentials you bought. We will review your claim within 5 working days.',
 'Delayed baggage with no injury or property loss confirmed yet, so low urgency.',
 NULL, NULL,
 now() - interval '2 hours', now() - interval '1 hour'),

(4, 'Siti Aminah', 'siti@example.com',
 'I was admitted to hospital for 2 nights for food poisoning. I have the hospital bill and discharge letter.',
 'Approved', 'Medical', 'Medium',
 'Dear Siti, thank you for your claim. Please upload your hospital bill and discharge letter and we will process reimbursement.',
 'Hospital stay with documents available; not life-threatening now, so medium urgency.',
 'Dear Siti, thank you for your claim. Please upload your hospital bill and discharge letter and we will process reimbursement within 7 working days.',
 'Officer Lee',
 now() - interval '1 day', now() - interval '20 hours'),

(5, 'John Smith', 'john@example.com',
 'My phone screen cracked when I dropped it.',
 'Rejected', 'Gadget', 'Low',
 'Dear John, thank you for your claim. Please send a photo of the damage and your proof of purchase.',
 'Accidental gadget damage, low urgency.',
 NULL, 'Officer Lee',
 now() - interval '2 days', now() - interval '1 day');

-- Keep the id counter in sync so new claims start at 6
SELECT setval('claims_id_seq', (SELECT MAX(id) FROM claims));

INSERT INTO claim_logs (claim_id, action, from_status, to_status, actor, details, created_at) VALUES
(1, 'Claim submitted', NULL, 'Submitted', 'Ali Rahman', NULL, now() - interval '20 minutes'),
(2, 'Claim submitted', NULL, 'Submitted', 'Mei Lin Tan', NULL, now() - interval '3 days'),
(3, 'Claim submitted', NULL, 'Submitted', 'Raj Kumar', NULL, now() - interval '2 hours'),
(3, 'AI drafted reply', 'Submitted', 'AI Drafted', 'AI', 'Category: Travel, Urgency: Low', now() - interval '1 hour'),
(4, 'Claim submitted', NULL, 'Submitted', 'Siti Aminah', NULL, now() - interval '1 day'),
(4, 'AI drafted reply', 'Submitted', 'AI Drafted', 'AI', 'Category: Medical, Urgency: Medium', now() - interval '23 hours'),
(4, 'Approved with edits', 'AI Drafted', 'Approved', 'Officer Lee', NULL, now() - interval '20 hours'),
(5, 'Claim submitted', NULL, 'Submitted', 'John Smith', NULL, now() - interval '2 days'),
(5, 'AI drafted reply', 'Submitted', 'AI Drafted', 'AI', 'Category: Gadget, Urgency: Low', now() - interval '47 hours'),
(5, 'Rejected', 'AI Drafted', 'Rejected', 'Officer Lee', 'Phone accidental damage is not covered by this policy.', now() - interval '1 day');
