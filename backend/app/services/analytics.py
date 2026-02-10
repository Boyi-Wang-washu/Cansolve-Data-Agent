"""
Analytics Service for Cansolve Data Agent
==========================================
SQLite-based event tracking and dashboard metrics.
Uses WAL mode for concurrent reads during dashboard queries.
No additional pip dependencies required.
"""

import sqlite3
import json
import time
import threading
from datetime import datetime, timedelta
from typing import Dict, Any, Optional, List
from pathlib import Path


# Database path (uses /app/data/ in Docker for volume persistence)
_data_dir = Path(__file__).parent.parent.parent / "data"
_data_dir.mkdir(exist_ok=True)
DB_PATH = _data_dir / "analytics.db"


class AnalyticsService:
    """
    Singleton analytics service backed by SQLite.
    Thread-safe via per-thread connections.
    """

    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
                    cls._instance._initialized = False
        return cls._instance

    def __init__(self):
        if self._initialized:
            return
        self._initialized = True
        self._local = threading.local()
        self._init_db()

    # ------------------------------------------------------------------
    # Connection management
    # ------------------------------------------------------------------

    def _get_conn(self) -> sqlite3.Connection:
        if not hasattr(self._local, "conn") or self._local.conn is None:
            conn = sqlite3.connect(str(DB_PATH), check_same_thread=False)
            conn.execute("PRAGMA journal_mode=WAL")
            conn.execute("PRAGMA busy_timeout=5000")
            conn.row_factory = sqlite3.Row
            self._local.conn = conn
        return self._local.conn

    def _init_db(self):
        conn = self._get_conn()
        conn.executescript("""
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_type TEXT NOT NULL,
                session_id TEXT,
                user_email TEXT,
                metadata TEXT DEFAULT '{}',
                status TEXT DEFAULT 'success',
                duration_ms INTEGER DEFAULT 0,
                created_at TEXT NOT NULL DEFAULT (datetime('now'))
            );

            CREATE TABLE IF NOT EXISTS sessions (
                session_id TEXT PRIMARY KEY,
                user_email TEXT,
                first_seen_at TEXT NOT NULL DEFAULT (datetime('now')),
                last_active_at TEXT NOT NULL DEFAULT (datetime('now')),
                event_count INTEGER DEFAULT 1
            );

            CREATE TABLE IF NOT EXISTS daily_snapshots (
                date TEXT NOT NULL,
                metric_name TEXT NOT NULL,
                metric_value REAL NOT NULL,
                PRIMARY KEY (date, metric_name)
            );

            CREATE INDEX IF NOT EXISTS idx_events_type ON events(event_type);
            CREATE INDEX IF NOT EXISTS idx_events_created ON events(created_at);
            CREATE INDEX IF NOT EXISTS idx_events_session ON events(session_id);
            CREATE INDEX IF NOT EXISTS idx_events_user ON events(user_email);
        """)
        conn.commit()

    # ------------------------------------------------------------------
    # Event tracking
    # ------------------------------------------------------------------

    def track_event(
        self,
        event_type: str,
        session_id: Optional[str] = None,
        user_email: Optional[str] = None,
        metadata: Optional[Dict] = None,
        status: str = "success",
        duration_ms: int = 0,
    ):
        """Record an event and update session tracking."""
        try:
            conn = self._get_conn()
            meta_json = json.dumps(metadata or {}, ensure_ascii=False)
            conn.execute(
                """INSERT INTO events (event_type, session_id, user_email, metadata, status, duration_ms, created_at)
                   VALUES (?, ?, ?, ?, ?, ?, datetime('now'))""",
                (event_type, session_id, user_email, meta_json, status, duration_ms),
            )

            if session_id:
                conn.execute(
                    """INSERT INTO sessions (session_id, user_email, first_seen_at, last_active_at, event_count)
                       VALUES (?, ?, datetime('now'), datetime('now'), 1)
                       ON CONFLICT(session_id) DO UPDATE SET
                           last_active_at = datetime('now'),
                           event_count = event_count + 1,
                           user_email = COALESCE(excluded.user_email, sessions.user_email)""",
                    (session_id, user_email),
                )
            conn.commit()
        except Exception as e:
            print(f"[Analytics] track_event error: {e}")

    def track_login(self, user_email: str):
        self.track_event("login", user_email=user_email)

    # ------------------------------------------------------------------
    # Dashboard queries
    # ------------------------------------------------------------------

    def get_user_growth(self, days: int = 30) -> Dict[str, Any]:
        """Daily new users and cumulative total."""
        conn = self._get_conn()
        rows = conn.execute(
            """
            SELECT date(created_at) as day, COUNT(DISTINCT user_email) as new_users
            FROM events
            WHERE created_at >= datetime('now', ?)
              AND user_email IS NOT NULL
            GROUP BY day
            ORDER BY day
            """,
            (f"-{days} days",),
        ).fetchall()

        dates = []
        daily_new = []
        cumulative = []
        total = 0
        for r in rows:
            dates.append(r["day"])
            daily_new.append(r["new_users"])
            total += r["new_users"]
            cumulative.append(total)

        # Growth rate (vs previous period)
        prev_total = conn.execute(
            """
            SELECT COUNT(DISTINCT user_email) as cnt
            FROM events
            WHERE created_at >= datetime('now', ?) AND created_at < datetime('now', ?)
              AND user_email IS NOT NULL
            """,
            (f"-{days * 2} days", f"-{days} days"),
        ).fetchone()["cnt"]

        growth_rate = ((total - prev_total) / max(prev_total, 1)) * 100

        return {
            "dates": dates,
            "daily_new": daily_new,
            "cumulative": cumulative,
            "total_users": total,
            "growth_rate": round(growth_rate, 1),
        }

    def get_activity_metrics(self) -> Dict[str, Any]:
        """DAU, WAU, MAU, average session duration."""
        conn = self._get_conn()

        dau = conn.execute(
            "SELECT COUNT(DISTINCT user_email) FROM events WHERE created_at >= datetime('now', '-1 day') AND user_email IS NOT NULL"
        ).fetchone()[0]

        wau = conn.execute(
            "SELECT COUNT(DISTINCT user_email) FROM events WHERE created_at >= datetime('now', '-7 days') AND user_email IS NOT NULL"
        ).fetchone()[0]

        mau = conn.execute(
            "SELECT COUNT(DISTINCT user_email) FROM events WHERE created_at >= datetime('now', '-30 days') AND user_email IS NOT NULL"
        ).fetchone()[0]

        # Average session duration (from first to last event per session, today)
        avg_session = conn.execute(
            """
            SELECT AVG(
                (julianday(last_active_at) - julianday(first_seen_at)) * 86400
            ) as avg_sec
            FROM sessions
            WHERE last_active_at >= datetime('now', '-1 day')
            """
        ).fetchone()["avg_sec"]

        return {
            "dau": dau,
            "wau": wau,
            "mau": mau,
            "avg_session_seconds": round(avg_session or 0, 1),
        }

    def get_retention(self) -> Dict[str, Any]:
        """D1, D7, D30 retention rates."""
        conn = self._get_conn()
        results = {}
        for label, days in [("d1", 1), ("d7", 7), ("d30", 30)]:
            # Users who had events on both day-0-range and day-N
            base = conn.execute(
                """
                SELECT COUNT(DISTINCT user_email) FROM events
                WHERE date(created_at) = date('now', ?)
                  AND user_email IS NOT NULL
                """,
                (f"-{days} days",),
            ).fetchone()[0]

            retained = conn.execute(
                """
                SELECT COUNT(DISTINCT e1.user_email)
                FROM events e1
                INNER JOIN events e2 ON e1.user_email = e2.user_email
                WHERE date(e1.created_at) = date('now', ?)
                  AND date(e2.created_at) = date('now')
                  AND e1.user_email IS NOT NULL
                """,
                (f"-{days} days",),
            ).fetchone()[0]

            results[label] = round((retained / max(base, 1)) * 100, 1)

        return results

    def get_feature_usage(self, days: int = 30) -> Dict[str, Any]:
        """Upload, query, export counts over time."""
        conn = self._get_conn()

        daily = conn.execute(
            """
            SELECT date(created_at) as day,
                   SUM(CASE WHEN event_type='upload' THEN 1 ELSE 0 END) as uploads,
                   SUM(CASE WHEN event_type='query' THEN 1 ELSE 0 END) as queries,
                   SUM(CASE WHEN event_type='export' THEN 1 ELSE 0 END) as exports
            FROM events
            WHERE created_at >= datetime('now', ?)
            GROUP BY day ORDER BY day
            """,
            (f"-{days} days",),
        ).fetchall()

        dates = [r["day"] for r in daily]
        uploads = [r["uploads"] for r in daily]
        queries = [r["queries"] for r in daily]
        exports = [r["exports"] for r in daily]

        total_queries = sum(queries)
        unique_users = conn.execute(
            "SELECT COUNT(DISTINCT user_email) FROM events WHERE created_at >= datetime('now', ?) AND user_email IS NOT NULL",
            (f"-{days} days",),
        ).fetchone()[0]

        return {
            "dates": dates,
            "uploads": uploads,
            "queries": queries,
            "exports": exports,
            "total_queries": total_queries,
            "queries_per_user": round(total_queries / max(unique_users, 1), 1),
        }

    def get_quality_metrics(self, days: int = 30) -> Dict[str, Any]:
        """Success rate, retry rate, average response time per day."""
        conn = self._get_conn()

        daily = conn.execute(
            """
            SELECT date(created_at) as day,
                   COUNT(*) as total,
                   SUM(CASE WHEN status='success' THEN 1 ELSE 0 END) as successes,
                   SUM(CASE WHEN json_extract(metadata, '$.retry_count') > 0 THEN 1 ELSE 0 END) as retries,
                   AVG(duration_ms) as avg_ms
            FROM events
            WHERE event_type = 'query'
              AND created_at >= datetime('now', ?)
            GROUP BY day ORDER BY day
            """,
            (f"-{days} days",),
        ).fetchall()

        dates = [r["day"] for r in daily]
        success_rates = [round(r["successes"] / max(r["total"], 1) * 100, 1) for r in daily]
        retry_rates = [round(r["retries"] / max(r["total"], 1) * 100, 1) for r in daily]
        avg_response = [round(r["avg_ms"] or 0) for r in daily]

        # Overall averages
        totals = conn.execute(
            """
            SELECT COUNT(*) as total,
                   SUM(CASE WHEN status='success' THEN 1 ELSE 0 END) as successes,
                   AVG(duration_ms) as avg_ms
            FROM events
            WHERE event_type = 'query'
              AND created_at >= datetime('now', ?)
            """,
            (f"-{days} days",),
        ).fetchone()

        overall_success = round((totals["successes"] or 0) / max(totals["total"] or 1, 1) * 100, 1)
        overall_avg_ms = round(totals["avg_ms"] or 0)

        return {
            "dates": dates,
            "success_rates": success_rates,
            "retry_rates": retry_rates,
            "avg_response_ms": avg_response,
            "overall_success_rate": overall_success,
            "overall_avg_ms": overall_avg_ms,
        }

    def get_dashboard_summary(self) -> Dict[str, Any]:
        """One-shot: returns all metrics for the dashboard."""
        return {
            "user_growth": self.get_user_growth(),
            "activity": self.get_activity_metrics(),
            "retention": self.get_retention(),
            "feature_usage": self.get_feature_usage(),
            "quality": self.get_quality_metrics(),
            "generated_at": datetime.utcnow().isoformat() + "Z",
        }
