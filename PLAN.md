# Project Plan: Bokningssystem (Booking System)

## 1. Architecture Overview
- **Framework**: Next.js 15 (App Router) with TypeScript.
- **Database**: PostgreSQL via Prisma ORM.
- **Styling**: Tailwind CSS.
- **Authentication**: Auth.js (NextAuth) for secure session management.
- **External Services**:
    - **SMS**: 46elks (with an abstraction layer).
    - **AI**: Anthropic API (Claude) for the chatbot.
- **Widget**: Standalone JS bundle (built with Vite/esbuild) utilizing Shadow DOM for CSS isolation.
- **Timezone**: All logic based on `Europe/Stockholm`. Database storage in UTC.

## 2. Data Model (Prisma)
- `Tenant`: The business entity (HMS Snickeri AB, etc.). Holds configuration, branding, and feature flags.
- `User`: System users with roles (`PLATFORM_ADMIN`, `TENANT_OWNER`, `TENANT_STAFF`).
- `Service`: Booking types (e.g., "Free Quote"), duration, and buffers.
- `WeeklyAvailability`: Standard operating hours per weekday.
- `AvailabilityException`: Date-specific overrides (vacations, extra hours).
- `Booking`: Confirmed appointments with customer details and status.
- `BookingAttempt`: Partial data from incomplete booking flows (lead capture).
- `Customer`: CRM contacts, merged by phone number.
- `SmsLog`: Audit trail of sent SMS.
- `ChatConversation` & `ChatMessage`: AI interactions.
- `KnowledgeEntry`: Business-specific info for AI context.

## 3. Tenant Isolation & Privacy
- **Strict Isolation**: Every table containing tenant data includes `tenantId`.
- **Prisma Extension**: Implement a Prisma middleware/extension to automatically apply `where: { tenantId }` to all queries to prevent data leakage.
- **Admin Privacy**: Platform Admin API is restricted to aggregated data only. No access to PII (Personal Identifiable Information) or chat contents.

## 4. Core Logic: `getAvailableSlots`
- **Input**: `tenantId`, `serviceId`, `dateRange`.
- **Logic**:
    1. Start with `WeeklyAvailability`.
    2. Apply `AvailabilityException` (add/remove).
    3. Subtract `Booking` slots (including buffers).
    4. Filter by `minLeadTime` and `maxLeadTime`.
    5. Chunk into intervals (e.g., 30 min).
- **Concurrency**: Database-level transaction to prevent double-booking.

## 5. Build Order (Phases)

### Phase 1: Foundation
- Project initialization, Prisma schema setup, and database migration.
- Seed script for Platform Admin, HMS Snickeri AB, and test tenants.
- Auth.js implementation with Role-Based Access Control (RBAC).
- `.env.example` and README structure.

### Phase 2: Tenant & Availability
- Implement Prisma tenant-filtering extension.
- Develop `getAvailableSlots` logic.
- Unit tests for availability and timezone handling.

### Phase 3: Public API
- Endpoints for fetching services and available slots.
- Booking creation endpoint with transaction-based double-booking protection.
- `BookingAttempt` persistence logic.

### Phase 4: The Widget
- Vite/esbuild setup for a lightweight JS bundle.
- Shadow DOM implementation for UI isolation.
- Multi-step booking flow (Service $\rightarrow$ Time $\rightarrow$ Details $\rightarrow$ Confirm).

### Phase 5: Communication Layer
- SMS abstraction layer (Console log in dev $\rightarrow$ 46elks in prod).
- Booking confirmation and cancellation flow (secure tokens).
- Cron jobs for reminders and GDPR purging.

### Phase 6: Business Dashboard
- Calendar view (Weekly/Monthly).
- Availability and Service management.
- CRM with "Completed" vs "Abandoned" lists.
- Knowledge base editor for AI.

### Phase 7: AI Chatbot
- Integration with Anthropic API.
- Tool-calling for slot retrieval and booking.
- Prompt engineering for Swedish-only, knowledge-bounded responses.

### Phase 8: Platform Admin
- Tenant management UI.
- Aggregated stats dashboard.
- Security tests verifying no PII leak.

### Phase 9: Hardening & GDPR
- Rate limiting (IP-based) and Honeypot fields.
- Data export and anonymization tools.
- Security headers and CORS configuration.

### Phase 10: Finalization
- Playwright E2E tests.
- Final README and deployment guides.
- Widget integration checklist.

## 6. Decision Log
- *TBD: Will be updated as architectural choices are made.*
