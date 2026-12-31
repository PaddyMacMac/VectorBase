WITH first_seed AS (
    INSERT INTO vectorbase_initialisation (name) VALUES ('demo-products')
    ON CONFLICT DO NOTHING RETURNING name
)
INSERT INTO products(name,price,embedding,description)
SELECT seed.name, seed.price, seed.embedding::vector, seed.description
FROM (VALUES
 ('Apple',0.50,'[1,0.9,0]','Crisp red fruit for snacks, salads or baking.'),
 ('Banana',0.30,'[0.9,1,0]','Sweet yellow fruit for a quick snack or a smoothie.'),
 ('Hammer',9.99,'[0,0.1,1]','Claw hammer for driving nails into wood and pulling them out.')
) AS seed(name,price,embedding,description)
WHERE EXISTS (SELECT 1 FROM first_seed)
  AND NOT EXISTS (SELECT 1 FROM products)
ON CONFLICT (name) DO NOTHING;
