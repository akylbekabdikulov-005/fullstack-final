-- DEV ONLY demo data. Loaded when game.db.seed=true (DB_SEED=true). Idempotent: fixed ids.
INSERT INTO users (id, email, name, google_id, role, created_at) VALUES
    ('11111111-1111-1111-1111-111111111111', 'admin@gamedemo.dev', 'Lead Producer (Admin)', 'google-admin-seeded-id', 'ADMIN', NOW() - INTERVAL '14 days'),
    ('22222222-2222-2222-2222-222222222222', 'alex.tester@gamer.io', 'Alex Mercer', 'google-test-user-1', 'USER', NOW() - INTERVAL '7 days'),
    ('33333333-3333-3333-3333-333333333333', 'sarah.k@streamhub.tv', 'Sarah Vance', 'google-test-user-2', 'USER', NOW() - INTERVAL '5 days'),
    ('44444444-4444-4444-4444-444444444444', 'kenji.dev@rpgfan.net', 'Kenji Sato', 'google-test-user-3', 'USER', NOW() - INTERVAL '3 days'),
    ('55555555-5555-5555-5555-555555555555', 'elena.rodriguez@speedrun.org', 'Elena Rodriguez', 'google-test-user-4', 'USER', NOW() - INTERVAL '1 day')
ON CONFLICT (id) DO NOTHING;

INSERT INTO downloads (id, user_id, downloaded_at, ip_address, game_slug) VALUES
    ('a0000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', NOW() - INTERVAL '7 days', '192.168.1.101', 'my-game'),
    ('a0000000-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', NOW() - INTERVAL '5 days', '192.168.1.102', 'my-game'),
    ('a0000000-0000-0000-0000-000000000003', '44444444-4444-4444-4444-444444444444', NOW() - INTERVAL '3 days', '192.168.1.103', 'my-game'),
    ('a0000000-0000-0000-0000-000000000004', '55555555-5555-5555-5555-555555555555', NOW() - INTERVAL '1 day', '192.168.1.104', 'my-game'),
    ('a0000000-0000-0000-0000-000000000005', '22222222-2222-2222-2222-222222222222', NOW() - INTERVAL '6 hours', '192.168.1.101', 'my-game')
ON CONFLICT (id) DO NOTHING;

INSERT INTO feedback (id, user_id, rating, review_text, referral_source, created_at) VALUES
    ('b0000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 5, 'The lighting and boss combat mechanics feel sensational. Frame pacing on RTX 4070 is rock solid 120 FPS!', 'Social Media', NOW() - INTERVAL '7 days'),
    ('b0000000-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 4, 'Streamed this for 3 hours! My chat loved the puzzle room in Chapter 1. Please add DLSS 3 support.', 'Streamer', NOW() - INTERVAL '5 days'),
    ('b0000000-0000-0000-0000-000000000003', '44444444-4444-4444-4444-444444444444', 5, 'Best atmosphere in an indie action RPG this year. Controls are snappy with DualSense.', 'Friend/Word of Mouth', NOW() - INTERVAL '3 days'),
    ('b0000000-0000-0000-0000-000000000004', '55555555-5555-5555-5555-555555555555', 4, 'Very promising demo. The dodge roll i-frames feel just right. Looking forward to full release!', 'Other', NOW() - INTERVAL '1 day')
ON CONFLICT (id) DO NOTHING;
