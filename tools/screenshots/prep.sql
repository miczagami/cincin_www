-- LOCAL SCREENSHOT DATABASE ONLY: invented bottles and players, so no real brand appears on the site
UPDATE bottles SET name='Ironbark Ridge Cabernet Shiraz', producer='Ironbark Ridge' WHERE id='seed-penfolds-bin-389-cabernet-shiraz';
UPDATE bottles SET name='Tidewater Sauvignon Blanc', producer='Tidewater' WHERE id='seed-cloudy-bay-sauvignon-blanc';
UPDATE bottles SET name='Salt Lane Pacific Ale', producer='Salt Lane Brewing' WHERE id='seed-stone---wood-pacific-ale';
UPDATE bottles SET name='Quoll & Kettle White Rye', producer='Quoll & Kettle' WHERE id='seed-archie-rose-white-rye';
UPDATE bottles SET name='Little Heron Semillon', producer='Little Heron' WHERE id='seed-tyrrell-s-vat-1-semillon';
UPDATE bottles SET name='Granite Saddle Shiraz', producer='Granite Saddle' WHERE id='seed-henschke-hill-of-grace';
UPDATE bottles SET name='Lowtide XPA', producer='Lowtide Brewing' WHERE id='seed-balter-xpa';
UPDATE bottles SET name='Red Gully Shiraz Viognier', producer='Red Gully' WHERE id='seed-torbreck-runrig';
-- Production notes are all AI-written, so the screenshots show them that way too
UPDATE tasting_notes SET "sourceTier"='AI_SYNTHESISED';
UPDATE users SET "displayName"='Mia' WHERE email='host@test.com';
UPDATE users SET "displayName"='Sam' WHERE email='player2@test.com';
UPDATE users SET "displayName"='Josh' WHERE email='player3@test.com';
UPDATE users SET "displayName"='Priya', "subscriptionTier"='PRO' WHERE email='player4@test.com';
INSERT INTO users (id,email,"passwordHash","displayName","ageVerified","ageVerifiedAt","ageVerifyMethod","emailVerified","emailVerifiedAt","subscriptionTier","updatedAt")
SELECT v.id, v.email, u."passwordHash", v.name, true, now(), 'SELF_DECLARED', true, now(), 'PRO', now()
FROM users u, (VALUES ('shot-tom','tom@test.com','Tom'),('shot-lena','lena@test.com','Lena')) v(id,email,name)
WHERE u.email='host@test.com' ON CONFLICT DO NOTHING;
INSERT INTO cellar_members (id,"clubId","userId",role)
SELECT 'shot-m-'||u.id, c.id, u.id, 'MEMBER' FROM users u, cellar_clubs c
WHERE u.email IN ('player4@test.com','tom@test.com','lena@test.com') ON CONFLICT DO NOTHING;
