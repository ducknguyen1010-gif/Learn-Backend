const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
// app.use(express.static('public')); // Existing line, keeping it commented out if not needed or uncommenting if public exists

// Helper to read data
const readData = () => {
    try {
        if (!fs.existsSync(DATA_FILE)) {
            const defaultData = {
                settings: {
                    dailyLimit: 50,
                    targetReps: 5,
                    language: "vi"
                },
                words: []
            };
            fs.writeFileSync(DATA_FILE, JSON.stringify(defaultData, null, 4));
            return defaultData;
        }
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        return JSON.parse(raw);
    } catch (error) {
        console.error("Error reading data:", error);
        return { 
            settings: { 
                dailyLimit: 50,
                targetReps: 5,
                language: "vi"
            }, 
            words: [] 
        };
    }
};

// Helper to write data
const writeData = (data) => {
    try {
        fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 4));
        return true;
    } catch (error) {
        console.error("Error writing data:", error);
        return false;
    }
};

// GET all data
app.get('/api/data', (req, res) => {
    const data = readData();
    res.json(data);
});

// POST update data completely
app.post('/api/data', (req, res) => {
    const newData = req.body;
    if (writeData(newData)) {
        res.status(200).json({ message: 'Data saved successfully' });
    } else {
        res.status(500).json({ error: 'Failed to save data' });
    }
});

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});
