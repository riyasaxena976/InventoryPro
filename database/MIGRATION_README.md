# SQL Server to Supabase PostgreSQL migration

The SQL Server migration history is archived in `database/sqlserver-migrations/`.
The active EF Core migrations are PostgreSQL-only under `backend/InventoryPro.Infrastructure/Migrations/`.

## 1. Create the Supabase database schema

Set `ConnectionStrings__DefaultConnection` to the Supabase connection string, then run:

```powershell
cd backend
$env:ConnectionStrings__DefaultConnection="<supabase-npgsql-connection-string>"
$env:JwtSettings__SecretKey="<at-least-32-character-secret>"
dotnet run --project InventoryPro.API
```

The API applies `Database.Migrate()` and then seeds idempotently.

## 2. Migrate existing records

Keep the SQL Server database untouched. Install the migration drivers:

```powershell
py -m pip install pyodbc psycopg2-binary
```

Set source and target environment variables and run:

```powershell
$env:SQLSERVER_CONNECTION="Driver={ODBC Driver 18 for SQL Server};Server=localhost\SQLEXPRESS;Database=InventoryProDB;Trusted_Connection=yes;TrustServerCertificate=yes"
$env:SUPABASE_CONNECTION="<supabase-npgsql-or-libpq-connection-string>"
py database/migrate_sqlserver_to_supabase.py
```

The script copies tables in foreign-key-safe order and preserves primary-key values. It reports source-copy and target row counts. Run it again only after truncating or resetting the target, because the script uses `ON CONFLICT DO NOTHING`.

## 3. Verification

Compare EF migrations and API endpoints against Supabase, then verify:

- row counts for every table;
- all foreign-key relationships;
- unique indexes;
- login with existing users;
- billing, stock movements, and payment records.
