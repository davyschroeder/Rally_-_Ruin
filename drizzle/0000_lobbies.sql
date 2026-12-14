CREATE TABLE IF NOT EXISTS rooms (
 code TEXT PRIMARY KEY NOT NULL,
 rev INTEGER NOT NULL,
 born INTEGER NOT NULL,
 start INTEGER NOT NULL,
 map INTEGER NOT NULL,
 roster TEXT NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS orders (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 code TEXT NOT NULL,
 frame INTEGER NOT NULL,
 player INTEGER NOT NULL,
 nonce TEXT NOT NULL,
 payload TEXT NOT NULL,
 UNIQUE(code,player,nonce)
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS room_orders ON orders(code,id);
