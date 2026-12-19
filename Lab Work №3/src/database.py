import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path

SQL_DIR = Path(__file__).with_name("sql")


class Database:
    def __init__(self, sqlite_path="estimates.sqlite3", database_url=None):
        self.sqlite_path = sqlite_path
        self.database_url = database_url

    @contextmanager
    def connect(self):
        if self.database_url:
            import psycopg

            connection = psycopg.connect(self.database_url)
        else:
            connection = sqlite3.connect(self.sqlite_path)

        try:
            if not self.database_url:
                connection.execute("PRAGMA foreign_keys = ON")
            with connection:
                yield connection
        finally:
            connection.close()

    def query(self, statement, parameters=()):
        if self.database_url:
            statement = statement.replace("?", "%s")

        with self.connect() as connection:
            result = connection.execute(statement, parameters)
            return result.fetchall() if result.description else []

    def setup(self, demo=False):
        paths = [SQL_DIR / "schema.sql"]
        if demo:
            paths.append(SQL_DIR / "demo.sql")

        with self.connect() as connection:
            for path in paths:
                sql = path.read_text(encoding="utf-8")
                if self.database_url:
                    connection.execute(sql)
                else:
                    connection.executescript(sql)


def open_database():
    return Database(
        sqlite_path=os.environ.get("SQLITE_PATH", "estimates.sqlite3"),
        database_url=os.environ.get("DATABASE_URL"),
    )
