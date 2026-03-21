# Learn New Language Backend

A Node.js/Express backend for a spaced repetition flashcard application, powered by PostgreSQL.

## About

This is the backend API for the Learn New Language app. It provides RESTful endpoints to manage vocabulary flashcards with SM-2 spaced repetition data.

## Getting Started

### Requirements

- [Node.js](https://nodejs.org/) >= 18
- A PostgreSQL database (e.g. [Koyeb Managed Postgres](https://www.koyeb.com/docs/databases))

### Local Development

1. Clone the repository:
   ```bash
   git clone https://github.com/ducknguyen1010/Learn-Backend.git
   cd Learn-Backend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file with your database credentials:
   ```
   DB_HOST=your-db-host
   DB_USER=your-db-user
   DB_PASSWORD=your-db-password
   DB_NAME=your-db-name
   DB_PORT=5432
   ```

4. Start the server:
   ```bash
   npm start
   ```

The app will be available at `http://localhost:3000` (or the port specified by the `PORT` environment variable).

### Deploy to Koyeb

The fastest way to deploy this application is to use the [Koyeb Control Panel](https://app.koyeb.com/):

1. Select **GitHub** as the deployment method.
2. Select your repository.
3. In the **Builder** section, choose **Dockerfile** or **Buildpack**.
4. Set the required environment variables (`DB_HOST`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_PORT`).
5. Click **Deploy**.

## API Endpoints

| Method | Path        | Description                |
|--------|-------------|----------------------------|
| GET    | `/api/data` | Fetch all settings & words |
| POST   | `/api/data` | Save/update all data       |

## Backup

Run a manual backup of the database to a local JSON file:

```bash
npm run backup
```

Backups are saved to the `backups/` directory.
