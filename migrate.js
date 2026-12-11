import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import mysql from 'mysql2/promise';

const conn = await mysql.createConnection({
	uri: process.env.DATABASE_URL,
	allowPublicKeyRetrieval: true
});
await migrate(drizzle(conn), { migrationsFolder: './drizzle' });
await conn.end();
console.log('migrations done');
