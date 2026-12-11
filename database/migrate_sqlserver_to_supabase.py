import os
import sys
from collections import defaultdict

import pyodbc
import psycopg2


def quote_sqlserver(value: str) -> str:
    return '"' + value.replace('"', '""') + '"'


def quote_postgres(value: str) -> str:
    return '"' + value.replace('"', '""') + '"'


sqlserver_connection = os.environ.get("SQLSERVER_CONNECTION")
postgres_connection = os.environ.get("SUPABASE_CONNECTION")

if not sqlserver_connection or not postgres_connection:
    print(
        "Set SQLSERVER_CONNECTION and SUPABASE_CONNECTION. "
        "Example SQLSERVER_CONNECTION='Driver={ODBC Driver 18 for SQL Server};Server=...;Database=InventoryProDB;...'"
    )
    sys.exit(2)

source = pyodbc.connect(sqlserver_connection)
target = psycopg2.connect(postgres_connection)

cursor = source.cursor()
cursor.execute("""
    SELECT s.name, t.name
    FROM sys.tables t
    INNER JOIN sys.schemas s ON s.schema_id = t.schema_id
    WHERE s.name = 'dbo'
    ORDER BY t.name
""")
tables = [row.name for row in cursor.fetchall()]

cursor.execute("""
    SELECT OBJECT_NAME(fk.parent_object_id), OBJECT_NAME(fk.referenced_object_id)
    FROM sys.foreign_keys fk
""")
dependencies = defaultdict(set)
for table_name, parent_name in cursor.fetchall():
    dependencies[table_name].add(parent_name)

ordered = []
pending = set(tables)
while pending:
    ready = sorted(
        table for table in pending
        if not (dependencies[table] & pending)
    )
    if not ready:
        raise RuntimeError("Could not resolve foreign-key table ordering")
    ordered.extend(ready)
    pending.difference_update(ready)

for table in ordered:
    with target.cursor() as pg_cursor:
        pg_cursor.execute(
            "SELECT EXISTS (SELECT 1 FROM information_schema.tables "
            "WHERE table_schema = 'public' AND table_name = %s)",
            (table,),
        )
        if not pg_cursor.fetchone()[0]:
            raise RuntimeError(f"Target table public.{table} does not exist")

    source_cursor = source.cursor()
    source_cursor.execute(f"SELECT * FROM {quote_sqlserver(table)}")
    columns = [column[0] for column in source_cursor.description]
    rows = source_cursor.fetchall()

    if not rows:
        print(f"{table}: 0 rows")
        continue

    insert_sql = (
        f"INSERT INTO {quote_postgres(table)} "
        f"({', '.join(quote_postgres(column) for column in columns)}) "
        f"VALUES ({', '.join(['%s'] * len(columns))}) "
        "ON CONFLICT DO NOTHING"
    )

    with target.cursor() as pg_cursor:
        pg_cursor.executemany(insert_sql, [tuple(row) for row in rows])
        pg_cursor.execute(
            f"SELECT COUNT(*) FROM {quote_postgres(table)}"
        )
        target_count = pg_cursor.fetchone()[0]
    target.commit()
    print(f"{table}: copied {len(rows)} source rows; target table now has {target_count}")

target.close()
source.close()
