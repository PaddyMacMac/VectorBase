-- Destructive development reset. Never invoked by the launcher.
BEGIN;
TRUNCATE TABLE products RESTART IDENTITY;
INSERT INTO products(name,price,embedding,description) VALUES
 ('Apple',0.50,'[1,0.9,0]','Crisp red fruit for snacks, salads or baking.'),
 ('Banana',0.30,'[0.9,1,0]','Sweet yellow fruit for a quick snack or a smoothie.'),
 ('Hammer',9.99,'[0,0.1,1]','Claw hammer for driving nails into wood and pulling them out.')
ON CONFLICT (name) DO NOTHING;
COMMIT;
