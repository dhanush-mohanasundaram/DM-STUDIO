use crate::{Capture, Task};
use rusqlite::{params, Connection, OptionalExtension};
use std::fs;
use std::path::PathBuf;

pub struct Database {
    connection: Connection,
}

impl Database {
    pub fn open(app_data_dir: PathBuf) -> Result<Self, String> {
        fs::create_dir_all(&app_data_dir).map_err(|error| error.to_string())?;
        let database_path = app_data_dir.join("dm-studio.sqlite3");
        let connection = Connection::open(database_path).map_err(|error| error.to_string())?;
        connection.execute_batch(
            "PRAGMA foreign_keys = ON;
             PRAGMA busy_timeout = 5000;
             PRAGMA journal_mode = WAL;",
        ).map_err(|error| error.to_string())?;

        let database = Self { connection };
        database.migrate()?;
        Ok(database)
    }

    fn migrate(&self) -> Result<(), String> {
        self.connection.execute_batch(
            "CREATE TABLE IF NOT EXISTS __dm_migrations (
                name TEXT PRIMARY KEY,
                applied_at TEXT NOT NULL
            );",
        ).map_err(|error| error.to_string())?;

        const MIGRATION: &str = include_str!("../migrations/0001_core.sql");
        const NAME: &str = "0001_core.sql";
        let applied: Option<String> = self.connection
            .query_row(
                "SELECT name FROM __dm_migrations WHERE name = ?1",
                params![NAME],
                |row| row.get(0),
            )
            .optional()
            .map_err(|error| error.to_string())?;

        if applied.is_none() {
            let transaction = self.connection.unchecked_transaction().map_err(|error| error.to_string())?;
            transaction.execute_batch(MIGRATION).map_err(|error| error.to_string())?;
            transaction.execute(
                "INSERT INTO __dm_migrations (name, applied_at) VALUES (?1, ?2)",
                params![NAME, chrono_string()],
            ).map_err(|error| error.to_string())?;
            transaction.commit().map_err(|error| error.to_string())?;
        }
        Ok(())
    }

    pub fn list_tasks(&self) -> Result<Vec<Task>, String> {
        let mut statement = self.connection.prepare(
            "SELECT id, title, status, priority, due_date, created_at, category, estimated_minutes
             FROM tasks WHERE deleted_at IS NULL ORDER BY created_at DESC",
        ).map_err(|error| error.to_string())?;
        let rows = statement.query_map([], |row| {
            Ok(Task {
                id: row.get(0)?,
                title: row.get(1)?,
                status: row.get(2)?,
                priority: row.get(3)?,
                due_date: row.get(4)?,
                created_at: row.get(5)?,
                category: row.get(6)?,
                estimated_minutes: row.get(7)?,
            })
        }).map_err(|error| error.to_string())?;

        rows.collect::<Result<Vec<_>, _>>().map_err(|error| error.to_string())
    }

    pub fn save_tasks(&mut self, tasks: Vec<Task>) -> Result<(), String> {
        let transaction = self.connection.transaction().map_err(|error| error.to_string())?;
        transaction.execute("DELETE FROM tasks", []).map_err(|error| error.to_string())?;
        for task in tasks {
            transaction.execute(
                "INSERT INTO tasks
                 (id, title, status, priority, due_date, created_at, updated_at, category, estimated_minutes)
                 VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
                params![
                    task.id,
                    task.title,
                    task.status,
                    task.priority,
                    task.due_date,
                    task.created_at,
                    chrono_string(),
                    task.category,
                    task.estimated_minutes,
                ],
            ).map_err(|error| error.to_string())?;
        }
        transaction.commit().map_err(|error| error.to_string())
    }

    pub fn list_captures(&self) -> Result<Vec<Capture>, String> {
        let mut statement = self.connection.prepare(
            "SELECT id, kind, title, created_at FROM captures
             WHERE deleted_at IS NULL ORDER BY created_at DESC",
        ).map_err(|error| error.to_string())?;
        let rows = statement.query_map([], |row| {
            Ok(Capture {
                id: row.get(0)?,
                kind: row.get(1)?,
                title: row.get(2)?,
                created_at: row.get(3)?,
            })
        }).map_err(|error| error.to_string())?;

        rows.collect::<Result<Vec<_>, _>>().map_err(|error| error.to_string())
    }

    pub fn save_captures(&mut self, captures: Vec<Capture>) -> Result<(), String> {
        let transaction = self.connection.transaction().map_err(|error| error.to_string())?;
        transaction.execute("DELETE FROM captures", []).map_err(|error| error.to_string())?;
        for capture in captures {
            transaction.execute(
                "INSERT INTO captures (id, kind, title, created_at, updated_at)
                 VALUES (?1, ?2, ?3, ?4, ?5)",
                params![capture.id, capture.kind, capture.title, capture.created_at, chrono_string()],
            ).map_err(|error| error.to_string())?;
        }
        transaction.commit().map_err(|error| error.to_string())
    }
}

fn chrono_string() -> String {
    chrono::Utc::now().to_rfc3339()
}
