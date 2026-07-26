# AssetFlow — Enterprise Asset & Resource Management System (Scoped Build)

**Purpose of this document:** Complete build spec for an AI app builder (Google AI Studio, Lovable, Replit, Bolt) or LLM coding assistant. This is a **deliberately scoped-down subset** of a larger ERP concept — built to be finishable and fully demoable, not a half-built version of a 10-screen enterprise spec.

**Scope discipline note:** The original AssetFlow concept includes audits, reports/analytics, and full notification systems. **Do not build those in this version.** This spec covers only the 4 core modules below. Only claim on a resume what is actually built from this scoped list — do not describe this as the full original spec.

---

## 1. One-Line Pitch

A role-based web app for organizations to track physical assets (laptops, furniture, vehicles, equipment) and shared bookable resources (meeting rooms, vehicles) — preventing double-allocation of assets and double-booking of resources through built-in conflict validation.

---

## 2. Core Modules to Build (MVP — build all 4)

### Module A: Authentication & Role-Based Access
- Signup creates an **Employee** account only — no self-assigned roles
- Login with email/password, session persistence
- **Admin** role can promote an Employee to **Asset Manager** or **Department Head** from an Employee Directory screen — this is the *only* place roles are assigned
- 4 roles total: Admin, Asset Manager, Department Head, Employee — each sees a different set of screens/permissions (see Section 4)

### Module B: Asset Registration & Lifecycle
- Register an asset: Name, Category (Electronics/Furniture/Vehicles/etc.), auto-generated Asset Tag (e.g. `AF-0001`), Serial Number, Acquisition Date, Condition, Location, "shared/bookable" flag
- Asset lifecycle **state machine** with these states: `Available → Allocated → Available`, `Available ↔ Under Maintenance`, `Available → Retired`
- Directory/search screen: filter assets by category, status, department, location
- Per-asset history log (allocation history)

### Module C: Asset Allocation & Conflict Handling
- Allocate an asset to an employee or department, with optional Expected Return Date
- **Conflict rule (core feature):** if an asset is already allocated, block a second allocation attempt and show "currently held by [name]" — instead of allowing the conflicting action, offer a **Transfer Request** button
- Transfer workflow: `Requested → Approved (by Asset Manager/Dept Head) → Re-allocated` (history auto-updates)
- Return flow: mark asset returned, capture condition notes, status reverts to `Available`
- Overdue allocations (past Expected Return Date) flagged visually on the dashboard

### Module D: Shared Resource Booking
- Book a shared resource (e.g., a room or vehicle) for a specific time slot
- **Overlap validation (core feature):** reject any booking request that overlaps an existing confirmed booking for that resource; accept back-to-back bookings that don't overlap
- Calendar/list view of a resource's existing bookings
- Booking status: `Upcoming, Ongoing, Completed, Cancelled`
- Cancel a booking

## 3. Explicitly Out of Scope for This Build
Do not build: Audit cycles, Reports & Analytics screen, Notification system, Maintenance approval workflow (beyond the basic status field on the asset itself), Activity logs screen. These belong to the original larger spec but are cut here to keep the project finishable and demo-clean.

---

## 4. Role Permissions Summary

| Role | Can do |
|---|---|
| **Admin** | Manage departments & asset categories, promote employees to Asset Manager/Department Head |
| **Asset Manager** | Register assets, allocate/transfer assets, approve transfer requests, approve returns |
| **Department Head** | View assets allocated to their department, approve transfer requests within their department, book shared resources |
| **Employee** | View assets allocated to them, book shared resources, initiate return/transfer requests |

---

## 5. Tech Stack

Chosen for compatibility with AI app builders and zero-cost hosting.

| Layer | Choice | Notes |
|---|---|---|
| Frontend | **React + TypeScript + Vite** | Default scaffold for most AI builders; highest compatibility across Google AI Studio, Lovable, Replit |
| Styling | **Tailwind CSS** | Universally supported |
| Backend/Database | **Firebase (Firestore + Firebase Auth)** | Free tier (Spark plan) covers this project's scale entirely; no server to manage |
| Auth | **Firebase Authentication** (email/password) | Handles signup/login/session out of the box |
| Real-time updates | **Firestore `onSnapshot` listeners** | For live status updates (e.g., asset status changing) without manual refresh |
| Hosting | **Firebase Hosting** or **Vercel free tier** | Either works; Firebase Hosting pairs naturally since backend is already Firebase |

**Note on Firestore + relational constraints:** Firestore is NoSQL and does not natively enforce constraints like "no double allocation." This must be enforced in **application logic** (a Firestore transaction that checks current asset status before allowing allocation) — this is intentional and is actually a good interview talking point (see Section 8).

---

## 6. Firestore Data Model

```
/departments/{departmentId}
  - name, headUserId, parentDepartmentId (optional), status

/assetCategories/{categoryId}
  - name, customFields (optional map)

/users/{userId}
  - name, email, role ("admin" | "asset_manager" | "dept_head" | "employee"),
    departmentId, status

/assets/{assetId}
  - assetTag (auto-generated), name, categoryId, serialNumber,
    acquisitionDate, condition, location, isBookable (bool),
    status ("available" | "allocated" | "reserved" | "under_maintenance" | "retired"),
    currentHolderId (nullable), expectedReturnDate (nullable)

/assets/{assetId}/history/{eventId}
  - type ("allocated" | "returned" | "transferred"), byUserId, toUserId, timestamp, notes

/transferRequests/{requestId}
  - assetId, requestedByUserId, currentHolderId,
    status ("requested" | "approved" | "rejected"), timestamp

/resources/{resourceId}
  - name, type ("room" | "vehicle" | "equipment"), location

/bookings/{bookingId}
  - resourceId, bookedByUserId, startTime, endTime,
    status ("upcoming" | "ongoing" | "completed" | "cancelled")
```

---

## 7. Build Order

1. Scaffold React + Vite + TypeScript + Tailwind, set up Firebase project (Auth + Firestore)
2. Build auth flow: signup (employee-only), login, session handling
3. Build Admin screens: department management, employee directory with role-promotion action
4. Build asset registration + directory/search screen
5. Build allocation flow **with the conflict-check transaction** (this is the core feature — test it thoroughly: try allocating an already-allocated asset and confirm it's blocked)
6. Build transfer request workflow (request → approve → re-allocate)
7. Build resource booking **with overlap-validation logic** (this is the second core feature — test with overlapping and back-to-back time ranges)
8. Build a simple dashboard: KPI counts (available/allocated assets, upcoming bookings), overdue allocations list
9. Polish role-based UI visibility (each role sees only their permitted screens/actions)
10. Deploy

---

## 8. Resume Bullet Points (once built)

**AssetFlow — Enterprise Asset Management Platform** — Repo | Live Demo | React, TypeScript, Firebase

➢ Built a role-based asset management platform with 4 distinct permission tiers (Admin, Asset Manager, Department Head, Employee), enforcing non-self-elevating account creation with admin-controlled role promotion.

➢ Designed an asset lifecycle state machine (Available, Allocated, Under Maintenance, Retired) with transactional conflict-prevention logic blocking double-allocation, routing conflicting requests through a transfer-approval workflow instead.

➢ Implemented time-slot resource booking with overlap-validation logic, preventing conflicting reservations on shared resources at the data layer.

➢ Modeled a relational-style access-control and conflict system on top of Firestore (NoSQL) using atomic transactions, enforcing business constraints the database doesn't natively guarantee.

---

## 9. Interview Prep Notes

- **"Why Firestore for something that sounds relational?"** — Be honest: it's a deliberate constraint to keep hosting free; the tradeoff is enforcing relational-style constraints (no double allocation, no overlapping bookings) manually via Firestore transactions rather than getting them for free from a SQL foreign-key/constraint system.
- **"How exactly do you prevent double-allocation?"** — A Firestore transaction reads the asset's current status/holder inside the transaction, and only commits the allocation write if the asset is still `Available`; if another allocation happened concurrently, the transaction retries/fails safely instead of both succeeding.
- **"How do you check for overlapping bookings?"** — Query existing bookings for that resource where `startTime < newBooking.endTime AND endTime > newBooking.startTime` — any result means overlap, and the new booking is rejected.
- **"What would you change if this were a real production system?"** — Move to a relational database (Postgres) for the booking/allocation tables specifically, since those benefit from real ACID constraints and foreign keys; Firestore's document model is a reasonable tradeoff for a free-tier student project but not what you'd choose at scale.
