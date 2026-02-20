# Homais Logistics System

## Overview
Homais is an Arabic-first logistics management system for drivers and administrators. It supports driver mobile login via real SMS OTP, trip management, WhatsApp/SMS automated notifications, and a smart notification engine.

## Recent Changes
- 2026-02-20: Bug fixes — fixed cursor pagination (DESC ordering), date range off-by-one filter, added fare amount + customer phone fields to trip form, fixed dashboard trip count (uses earnings API), added /driver/earnings page with date filter, fixed export filenames to use 'homais', added earnings tab to bottom nav, fixed invoice input to accept alphanumeric (INV-0001 format).
- 2026-02-20: Added offline trip mode — drivers can save trips without internet (IndexedDB queue), auto-sync on reconnect, offline/sync banners in DriverDashboard/DriverTrips/DriverTripNew, SW background sync.
- 2026-02-20: Added daily summary auto-send — scheduled WhatsApp/SMS to admin at 9 PM with trip/fuel/profit stats. Manual trigger via POST /api/admin/daily-summary/send. "إرسال الآن" button on admin dashboard.
- 2026-02-20: Added maintenance management (maintenance_records table, CRUD admin page with vehicle linking, status tracking, cost, scheduled/completed dates, maintenance types).
- 2026-02-20: Added inventory/items management (inventory_items table, CRUD admin page with categories, stock tracking, low-stock alerts, SKU, unit pricing, location tracking).
- 2026-02-14: Added PWA support — manifest.json (Arabic RTL, standalone), service worker with network-first caching and offline SPA fallback, app icons (192/512), Apple/Android meta tags, SW registration in main.tsx.
- 2026-02-14: Added dark mode toggle (Sun/Moon icon) across all pages — admin header, driver top bar, login page. Uses localStorage persistence with system preference detection. No flash on page load.
- 2026-02-14: Added Excel/CSV export for expense reports and trip approvals. Pure client-side XML-based Excel export (no dependencies). Arabic column headers with UTF-8 BOM for proper encoding.
- 2026-02-14: Added vehicle management (vehicles table, CRUD admin page, driver assignment).
- 2026-02-14: Added trip approval workflow (pending/approved/rejected statuses, admin review page). Driver trip creation always sets status="pending".
- 2026-02-14: Added expense report page combining trips earnings (approved only) and fuel costs by driver with net profit.
- 2026-02-14: Added new permissions: manage_vehicles, approve_trips, view_reports with role-based access.
- 2026-02-14: Added WhatsApp/SMS notifications for fuel records (driver_fuel_saved, admin_fuel_saved templates). Refactored whatsapp.ts with shared helpers.
- 2026-02-14: Added fuel records feature — new DriverFuel page with form (liters, price/liter, km) and list view. fuel_records table, API routes, bottom nav tab.
- 2026-02-14: Added weight (tons) and purchase order fields to trip registration form.
- 2026-02-14: Added Arabic/English language toggle for all driver-facing pages. Uses I18nProvider with localStorage persistence. Language toggle in DriverTopBar and login page.
- 2026-02-14: Migrated driver auth from express-session/localStorage to database-backed sessions (driver_sessions table) with httpOnly cookies. No expiry — session persists until explicit logout.
- 2026-02-14: Added driver logout endpoint (POST /api/driver/auth/logout) that deactivates session and clears cookie.
- 2026-02-14: Added cookie-parser middleware for reading driver session cookies.
- 2026-02-13: Added multi-level admin roles (super_admin/supervisor/accountant) with role-based permissions.
- 2026-02-13: Added activity log tracking all admin and driver operations.
- 2026-02-13: Added admin driver management page (add/edit/deactivate drivers).
- 2026-02-13: Added client-side admin auth guard (redirects to login if not authenticated).
- 2026-02-13: Enabled automatic WhatsApp/SMS to customer when trip is created.
- 2026-02-13: Converted OTP and WhatsApp messaging from simulation to real Twilio SMS/WhatsApp.
- 2026-02-13: Initial build of Modules 7 (Driver Mobile), 8 (WhatsApp Messaging), and 9 (Notifications).

## Architecture
- **Frontend**: React + Vite + shadcn/ui + Tailwind CSS. Arabic RTL layout for driver pages.
- **Backend**: Express.js + Drizzle ORM + PostgreSQL (Neon).
- **Auth**: Replit Auth (OIDC) for admin login. Twilio SMS OTP for driver login with database-backed sessions (driver_sessions table) and httpOnly cookies.
- **Messaging**: Twilio SDK for real SMS and WhatsApp. Falls back from WhatsApp to SMS if WhatsApp fails.
- **Notifications**: Internal notification engine stored in PostgreSQL.

## Key Files
- `shared/schema.ts` — All Drizzle table definitions and types.
- `shared/routes.ts` — API contract with Zod schemas.
- `server/routes.ts` — Express route handlers.
- `server/storage.ts` — Database storage layer (DatabaseStorage).
- `server/services/twilio.ts` — Twilio SMS/WhatsApp client.
- `server/services/whatsapp.ts` — WhatsApp message orchestration (templates + logging).
- `server/services/notifications.ts` — Smart notification engine.
- `server/services/dailySummary.ts` — Daily summary generator (trips/fuel/profit aggregation, WhatsApp send).
- `server/replit_integrations/auth/` — Replit Auth (OIDC) integration.
- `client/src/lib/i18n.tsx` — I18n provider, translations (ar/en), useT/useI18n hooks.
- `client/src/lib/offlineQueue.ts` — IndexedDB offline trip queue (save/sync/pending management).
- `client/src/components/OfflineSyncBanner.tsx` — Offline status and pending sync UI banner.

## Environment Variables / Secrets
- `DATABASE_URL` — PostgreSQL connection string (auto-provisioned).
- `SESSION_SECRET` — Session encryption secret.
- `TWILIO_ACCOUNT_SID` — Twilio Account SID.
- `TWILIO_AUTH_TOKEN` — Twilio Auth Token.
- `TWILIO_PHONE_NUMBER` — Twilio sender phone number.
- `TWILIO_WHATSAPP_NUMBER` — WhatsApp sender number (defaults to Sandbox +14155238886).
- `ADMIN_PHONE_NUMBER` (optional) — Admin phone for receiving WhatsApp/SMS trip notifications.

## Routes
### Driver Mobile
- `/driver/login` — OTP login
- `/driver` — Dashboard
- `/driver/trips/new` — Record new trip
- `/driver/trips` — Trip history
- `/driver/earnings` — Earnings summary
- `/driver/notifications` — Notifications

### Admin
- `/admin` — Admin dashboard (requires Replit Auth login)
- `/admin/drivers` — Driver management (add/edit/deactivate)
- `/admin/roles` — User role management (super_admin only)
- `/admin/activity` — Activity audit log
- `/admin/templates` — Manage WhatsApp message templates
- `/admin/logs` — Message logs
- `/admin/notifications` — Admin notification panel
- `/admin/vehicles` — Vehicle management (CRUD + driver assignment)
- `/admin/trips` — Trip approval workflow (approve/reject pending trips)
- `/admin/expenses` — Expense report (trips + fuel aggregation by driver)
- `/admin/maintenance` — Maintenance records management (CRUD + vehicle linking)
- `/admin/inventory` — Inventory and items management (stock tracking, low-stock alerts)

## User Preferences
- Arabic language (RTL) for driver-facing UI.
- Mobile-first responsive design.
