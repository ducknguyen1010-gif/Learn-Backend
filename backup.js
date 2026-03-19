require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');

const db = new Client({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT,
    ssl: { rejectUnauthorized: false }
});

async function backup() {
    try {
        await db.connect();
        console.log('Connected to PostgreSQL database.');

        // Fetch settings
        const settingsResult = await db.query('SELECT daily_limit, target_reps, language FROM settings ORDER BY id ASC LIMIT 1');
        const settings = settingsResult.rows.length > 0 ? {
            dailyLimit: settingsResult.rows[0].daily_limit,
            targetReps: settingsResult.rows[0].target_reps,
            language: settingsResult.rows[0].language
        } : { dailyLimit: 50, targetReps: 5, language: "vi" };

        // Fetch words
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

        const data = { settings, words };

        // Create backups directory if it doesn't exist
        const backupDir = path.join(__dirname, 'backups');
        if (!fs.existsSync(backupDir)) {
            fs.mkdirSync(backupDir);
        }

        // Generate filename with date
        const now = new Date();
        const dateStr = now.toISOString().slice(0, 10); // e.g. 2026-03-20
        const fileName = `backup_${dateStr}.json`;
        const filePath = path.join(backupDir, fileName);

        fs.writeFileSync(filePath, JSON.stringify(data, null, 4));
        console.log(`Backup saved to: ${filePath}`);
        console.log(`Total words: ${words.length}`);
    } catch (err) {
        console.error('Backup failed:', err.message);
    } finally {
        await db.end();
        console.log('Connection closed.');
    }
}

backup();
