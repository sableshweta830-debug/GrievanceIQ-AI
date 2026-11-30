import sqlite3
import os
from contextlib import contextmanager

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "grievanceiq.db")


def get_connection():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


@contextmanager
def get_db():
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    with get_db() as conn:
        cursor = conn.cursor()

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS Users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            full_name TEXT NOT NULL,
            email TEXT UNIQUE,
            role TEXT NOT NULL DEFAULT 'citizen',
            department TEXT,
            created_at TEXT NOT NULL
        );
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS Departments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT UNIQUE NOT NULL,
            category TEXT NOT NULL,
            head_officer TEXT,
            avg_sla_hours INTEGER DEFAULT 48
        );
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS Complaints (
            id TEXT PRIMARY KEY,
            full_name TEXT NOT NULL,
            title TEXT NOT NULL,
            description TEXT NOT NULL,
            department TEXT NOT NULL,
            category TEXT NOT NULL,
            location TEXT NOT NULL,
            complaint_date TEXT NOT NULL,
            attachment_name TEXT,
            status TEXT NOT NULL DEFAULT 'Submitted',
            priority TEXT NOT NULL DEFAULT 'Medium',
            sentiment TEXT NOT NULL DEFAULT 'Neutral',
            main_issue TEXT,
            keywords TEXT,
            ai_category TEXT,
            ai_department TEXT,
            is_repeat INTEGER NOT NULL DEFAULT 0,
            similar_complaint_ids TEXT,
            max_similarity REAL DEFAULT 0.0,
            is_demo INTEGER NOT NULL DEFAULT 0,
            response_hours REAL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS Complaint_Updates (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_id TEXT NOT NULL,
            previous_status TEXT,
            new_status TEXT NOT NULL,
            note TEXT,
            updated_by TEXT DEFAULT 'Admin',
            updated_at TEXT NOT NULL,
            FOREIGN KEY (complaint_id) REFERENCES Complaints(id) ON DELETE CASCADE
        );
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS Root_Cause_Analysis (
            id TEXT PRIMARY KEY,
            pattern_title TEXT NOT NULL,
            category TEXT NOT NULL,
            department TEXT NOT NULL,
            related_count INTEGER NOT NULL,
            affected_locations TEXT NOT NULL,
            related_complaint_ids TEXT NOT NULL,
            common_keywords TEXT NOT NULL,
            suspected_cause TEXT NOT NULL,
            evidence_level TEXT NOT NULL,
            confidence_score REAL NOT NULL,
            recommended_investigation TEXT NOT NULL,
            verification_status TEXT NOT NULL DEFAULT 'Suspected Root Cause',
            verified_by TEXT,
            verification_notes TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS Recommendations (
            id TEXT PRIMARY KEY,
            root_cause_id TEXT,
            category TEXT NOT NULL,
            department TEXT NOT NULL,
            problem_summary TEXT NOT NULL,
            suspected_cause TEXT NOT NULL,
            action_title TEXT NOT NULL,
            action_steps TEXT NOT NULL,
            priority TEXT NOT NULL DEFAULT 'High',
            status TEXT NOT NULL DEFAULT 'Pending',
            admin_notes TEXT,
            implemented_at TEXT,
            impact_assessment TEXT,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (root_cause_id) REFERENCES Root_Cause_Analysis(id) ON DELETE SET NULL
        );
        """)

        cursor.execute("""
        CREATE TABLE IF NOT EXISTS Impact_Assessments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            recommendation_id TEXT,
            category TEXT NOT NULL,
            department TEXT NOT NULL,
            assessment_note TEXT NOT NULL,
            observed_outcome TEXT NOT NULL,
            assessed_by TEXT DEFAULT 'Admin',
            created_at TEXT NOT NULL
        );
        """)
