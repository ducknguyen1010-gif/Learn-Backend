require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Client } = require('pg');

const app = express();
const port = process.env.PORT || 3000;

// PostgreSQL Connection
const db = new Client({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    ssl: { rejectUnauthorized: false }
});

db.connect()
    .then(() => console.log('Connected to PostgreSQL database'))
    .catch(err => console.error('Connection error', err.stack));

// Add console.log for every database call
const originalQuery = db.query.bind(db);
db.query = async (...args) => {
    // Only extract the query text for logging (args[0] can be a string or config object)
    const queryText = typeof args[0] === 'string' ? args[0].replace(/\s+/g, ' ').trim() : args[0].text;
    console.log(`\n[DB Call] Query: ${queryText}`);
    if (args[1] !== undefined) {
        console.log(`[DB Call] Values: ${JSON.stringify(args[1])}`);
    }
    return originalQuery(...args);
};

// Initialize Database Tables
const initDB = async () => {
    try {
        await db.query(`
            CREATE TABLE IF NOT EXISTS settings (
                id SERIAL PRIMARY KEY,
                daily_limit INTEGER NOT NULL,
                target_reps INTEGER NOT NULL,
                language VARCHAR(10) NOT NULL
            );
        `);

        await db.query(`
            CREATE TABLE IF NOT EXISTS words (
                id VARCHAR(50) PRIMARY KEY,
                term VARCHAR(255) UNIQUE NOT NULL,
                reading VARCHAR(255),
                meaning text,
                pos VARCHAR(50),
                example text,
                repetition INTEGER DEFAULT 0,
                interval INTEGER DEFAULT 0,
                ease_factor FLOAT DEFAULT 2.5,
                next_review BIGINT
            );
        `);

        // Insert default settings if empty
        const { rowCount } = await db.query('SELECT 1 FROM settings LIMIT 1');
        if (rowCount === 0) {
            await db.query(`
                INSERT INTO settings (daily_limit, target_reps, language) 
                VALUES (50, 5, 'vi')
            `);
            console.log("Default settings initialized.");
        }
    } catch (err) {
        console.error("Error initializing database tables:", err);
    }
};

initDB();

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// GET all data
app.get('/api/data', async (req, res) => {
    try {
        const settingsResult = await db.query('SELECT daily_limit, target_reps, language FROM settings ORDER BY id ASC LIMIT 1');
        const settings = settingsResult.rows.length > 0 ? {
            dailyLimit: settingsResult.rows[0].daily_limit,
            targetReps: settingsResult.rows[0].target_reps,
            language: settingsResult.rows[0].language
        } : { dailyLimit: 50, targetReps: 5, language: "vi" };

        const wordsResult = await db.query('SELECT id, term, reading, meaning, pos, example, repetition, interval, ease_factor, next_review FROM words');
        const words = wordsResult.rows.map(row => ({
            id: row.id,
            term: row.term,
            reading: row.reading,
            meaning: row.meaning,
            pos: row.pos,
            example: row.example,
            repetition: row.repetition,
            interval: row.interval,
            easeFactor: row.ease_factor,
            nextReview: parseInt(row.next_review, 10)
        }));

        res.json({ settings, words });
    } catch (error) {
        console.error("Error fetching data:", error);
        res.status(500).json({ error: 'Failed to fetch data' });
    }
});

// POST update data completely
app.post('/api/data', async (req, res) => {
    const newData = req.body;

    // Validation: Check for duplicate words (based on 'term' field)
    if (newData.words && Array.isArray(newData.words)) {
        const terms = newData.words.map(w => w.term);
        const termCounts = terms.reduce((acc, term) => {
            acc[term] = (acc[term] || 0) + 1;
            return acc;
        }, {});

        const duplicates = Object.keys(termCounts).filter(term => termCounts[term] > 1);

        if (duplicates.length > 0) {
            return res.status(400).json({
                error: `Duplicate words found: ${duplicates.join(', ')}`
            });
        }
    }

    try {
        await db.query('BEGIN');

        // Update settings
        if (newData.settings) {
            await db.query(`
                UPDATE settings SET 
                daily_limit = $1, target_reps = $2, language = $3 
                WHERE id = (SELECT id FROM settings ORDER BY id LIMIT 1)
            `, [newData.settings.dailyLimit, newData.settings.targetReps, newData.settings.language]);
        }

        // Update words (Overwrite everything to match file logic)
        await db.query('DELETE FROM words');

        if (newData.words && newData.words.length > 0) {
            // Sequential inserts (could be batched for performance but fine for now)
            for (const word of newData.words) {
                await db.query(`
                    INSERT INTO words (id, term, reading, meaning, pos, example, repetition, interval, ease_factor, next_review)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
                `, [
                    word.id,
                    word.term,
                    word.reading || '',
                    word.meaning || '',
                    word.pos || '',
                    word.example || '',
                    word.repetition || 0,
                    word.interval || 0,
                    word.easeFactor || 2.5,
                    word.nextReview || 0
                ]);
            }
        }

        await db.query('COMMIT');
        res.status(200).json({ message: 'Data saved successfully' });
    } catch (error) {
        await db.query('ROLLBACK');
        console.error("Error saving data:", error);
        res.status(500).json({ error: 'Failed to save data' });
    }
});

app.listen(port, () => {
    console.log(`App is listening on port ${port}`);
});
