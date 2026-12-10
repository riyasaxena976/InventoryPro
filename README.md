# InventoryPro Management System

Retail Inventory, Role-Based Access, Discount Management & POS Billing System built with **Angular 17 + TypeScript + ASP.NET Core 8 + Entity Framework Core 8 + SQL Server**.

---

## Prerequisites (Windows)

1. **.NET 8.0 SDK** (`dotnet --version`)
2. **Node.js LTS** (`node --version` & `npm --version`)
3. **SQL Server / SQL Server Express** (`localhost\SQLEXPRESS` running)

---

## Quick Start (Recommended)

1. Extract `InventoryPro_FINAL_WORKING.zip`.
2. Open the extracted `inventory-management-system` folder.
3. Double-click **`START_PROJECT.bat`**.
   - Automatically stops any stale processes on ports `5000` and `4200`.
   - Builds and starts the **.NET 8 Backend** at `http://localhost:5000`.
   - Installs npm packages (if `node_modules` is missing) and starts the **Angular Frontend** at `http://localhost:4200`.
   - Opens `http://localhost:4200` in your browser.
4. To stop both servers cleanly, double-click **`STOP_PROJECT.bat`**.

> **Tip:** If you previously ran an older version on your browser, press **`Ctrl + F5`** on `http://localhost:4200` once to refresh cached browser files.

---

## Database Configuration & Backup Restore

- Default connection string in `backend/InventoryPro.API/appsettings.json`:
  ```json
  "DefaultConnection": "Server=localhost\\SQLEXPRESS;Database=InventoryProDB;Trusted_Connection=True;TrustServerCertificate=True;"
  ```
- On startup, `Program.cs` automatically applies EF Core migrations (`context.Database.Migrate()`) and seeds missing demo accounts/categories/products **without overwriting existing records**.
- A full SQL Server backup of your current database is included at:
  `database/InventoryProDB_Backup.bak`

### Optional: Restore `.bak` to SQL Server Express
```sql
RESTORE DATABASE [InventoryProDB]
FROM DISK = N'C:\path\to\inventory-management-system\database\InventoryProDB_Backup.bak'
WITH REPLACE;
```

---

## Login Credentials

| Role | Email / Username / ID | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@inventorypro.com` (or `admin`) | `Admin@123456` |
| **Manager** (Rahul Sharma) | `manager@inventorypro.com` (or `manager` / `MGR-10001`) | `Manager@123` |
| **Billing Staff** (Amit Verma) | `staff@inventorypro.com` (or `staff` / `ST-01001`) | `Staff@123` |

---

## Project Structure

- `backend/` — ASP.NET Core 8 Web API (`Domain`, `Infrastructure`, `Application`, `API`, EF Core Migrations, `DatabaseSeeder`)
- `frontend/` — Angular 17 TypeScript SPA (Admin, Manager, Billing Staff dashboards, POS Billing, Light/Dark theme)
- `database/InventoryProDB_Backup.bak` — Verified SQL Server backup
- `START_PROJECT.bat` & `STOP_PROJECT.bat` — One-click Windows start/stop scripts
