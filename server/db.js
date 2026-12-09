import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, 'hamburgeria.db');

const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err.message);
    } else {
        console.log('Connected to the SQLite database.');
        initDb();
    }
});

function initDb() {
    db.serialize(() => {
        // Tabela de usuários
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            email TEXT UNIQUE,
            password TEXT
        )`);

        // Tabela de Pedidos
        db.run(`CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            products TEXT, -- JSON string of items
            total REAL,
            payment_method TEXT,
            address TEXT,
            complement TEXT,
            phone TEXT,
            status TEXT DEFAULT 'Pending',
            date DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY(user_id) REFERENCES users(id)
        )`);

        // Garante colunas novas em bancos já existentes
        db.all(`PRAGMA table_info(orders)`, (err, columns) => {
            if (!err && Array.isArray(columns)) {
                const colNames = columns.map((c) => c.name);
                if (!colNames.includes('complement')) {
                    db.run(`ALTER TABLE orders ADD COLUMN complement TEXT`);
                }
                if (!colNames.includes('phone')) {
                    db.run(`ALTER TABLE orders ADD COLUMN phone TEXT`);
                }
            }
        });

        console.log('Database tables initialized.');
    });
}

export default db;
