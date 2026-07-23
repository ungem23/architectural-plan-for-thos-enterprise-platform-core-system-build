# THOS™ Enterprise Platform Architecture

## Executive summary

THOS™ Enterprise Platform is a multi-tenant enterprise operating system for companies, groups, franchises, and holding structures. It provides a secure application shell, identity and access control, workspace switching, auditability, reporting, notifications, file management, analytics, and module extensibility. Soko Ledger™ is the first deep business module: a procurement and supplier-ledger capability covering supplier management, purchase requests, approval workflow, purchase order execution, goods receipt, inventory integration, finance integration, VAT, multi-currency, and offline sync.

This document is the source-of-truth design for phased implementation. It describes the intended target architecture; it does not imply that infrastructure, migrations, CI/CD jobs, Supabase projects, or UI scaffolding already exist in this repository.

### Product goals

- Give each tenant a secure, branded workspace with clear company/group context.
- Make tenant boundaries explicit in every database row, API call, storage object, audit event, analytics event, permission check, and background job.
- Provide shared platform services that new THOS modules can reuse without re-solving identity, RBAC, audit, files, reporting, dashboards, search, notifications, or observability.
- Deliver Soko Ledger as an implementation-ready module for procurement, supplier, inventory, and finance teams.
- Support phased delivery from reviewed architecture to MVP, enterprise hardening, and scale-out.

### Assumptions

- Frontend target: Next.js App Router with React, TypeScript, THOS Design System primitives, React Query for server state, and module-level code splitting.
- Backend target: Supabase Auth, PostgreSQL with row-level security, Storage, Realtime, and Edge Functions for privileged workflows and integrations.
- Deployment target: Vercel for the web application, Supabase managed services for MVP/enterprise SaaS, and containerized/on-premise variants for regulated customers.
- Analytics/observability target: Sentry for error monitoring and PostHog for product analytics, feature flags, funnels, and session replay where permitted.
- The platform must support single company tenants and complex group structures without duplicating user identities.

### Non-goals

- No application scaffolding, database migrations, CI workflows, or UI component implementation is included in this change.
- No final legal/compliance certification is asserted; controls are design requirements for later evidence collection.
- No customer-specific chart of accounts, tax filing integration, bank integration, or inventory ERP adapter is hardcoded.

### Architectural principles

1. **Tenant isolation by default:** `tenant_id` is mandatory on tenant-owned tables; row-level security rejects access without a valid tenant context.
2. **Least privilege:** every action requires a named permission and an auditable subject.
3. **Module autonomy with shared platform services:** Soko owns procurement domain rules while using platform identity, audit, files, notifications, search, and reporting.
4. **Audit before mutation:** workflow transitions emit immutable audit_logs and integration_events.
5. **Offline-tolerant procurement:** mobile users can draft and queue low-risk actions offline; conflict resolution is explicit.
6. **Commercial readiness:** subscriptions, feature flags, branding, usage analytics, and tenant lifecycle events are first-class.

### Glossary

| Term | Definition | Tenant boundary implication |
|---|---|---|
| THOS | Enterprise platform shell and shared services layer | Resolves active tenant/group/company context for all modules |
| Soko Ledger | Procurement and supplier-ledger module | All records carry `tenant_id`; operational records also carry `company_id` where applicable |
| Tenant | Contracting customer boundary used for data isolation | Owns users, roles, modules, subscriptions, files, audit, and data |
| Workspace | User-selected operating context within THOS | Binds `tenant_id`, optional `tenant_group_id`, and optional `company_id` |
| Company | Legal/operating entity inside a tenant | Used for purchase orders, VAT, inventory, finance, and reporting |
| Group | Collection of companies under shared governance | Can centralize procurement policies and approvals |
| Module | Feature area such as Core or Soko Ledger | Must declare permissions, navigation, routes, events, and tables |
| Role | Named bundle of permissions | Scoped to tenant, group, or company membership |
| Permission | Atomic action string such as `soko.purchase_order.approve` | Checked in APIs, UI guards, RLS helper functions, and Edge Functions |
| Approval workflow | Ordered or conditional approval process | Steps are tenant-scoped and emit audit events on each transition |

## Core platform architecture

### Target system shape

```mermaid
flowchart TD
  User[Enterprise user] --> Shell[THOS AppShell]
  Shell --> Auth[Supabase Auth]
  Shell --> Nav[Workspace navigation]
  Shell --> Search[GlobalSearch]
  Shell --> Notifications[NotificationCenter]
  Shell --> Modules{Selected module?}
  Modules -->|Core| Core[Core services]
  Modules -->|Soko Ledger| Soko[Soko Ledger module]
  Core --> RBAC[RBACPolicyEngine]
  Core --> Audit[AuditLogService]
  Core --> Files[FileService]
  Core --> Analytics[AnalyticsEvents]
  Soko --> Suppliers[SupplierService]
  Soko --> Procurement[PurchaseWorkflowService]
  Soko --> Approvals[ApprovalEngine]
  Soko --> Inventory[InventoryIntegration]
  Soko --> Finance[FinanceIntegration]
  RBAC --> Database[Supabase PostgreSQL with RLS]
  Audit --> Database
  Suppliers --> Database
  Procurement --> Database
  Approvals --> Database
  Files --> Storage[Supabase Storage]
  Notifications --> Realtime[Supabase Realtime]
  Analytics --> Observability[PostHog and Sentry]
```

### Next.js app structure

| Area | Proposed path | Responsibility | Tenant handling |
|---|---|---|---|
| App shell | `app/(platform)/layout.tsx` | Top nav, sidebar, breadcrumbs, switchers, user menu | Requires resolved workspace before rendering protected content |
| Auth | `app/(auth)/*` | Sign in, MFA, invites, password reset | No tenant data until session context endpoint returns memberships |
| Core pages | `app/(platform)/[tenantSlug]/core/*` | users, roles, audit, dashboards, reports | URL slug maps to `tenant_id`; API still verifies membership |
| Soko pages | `app/(platform)/[tenantSlug]/soko/*` | suppliers, PRs, POs, approvals, receipts | Requires `soko.*` permissions and active company when company-bound |
| Shared services | `src/services/*` | API clients, auth context, RBAC helpers | Always include `X-Tenant-ID` and optional `X-Company-ID` |
| Feature folders | `src/modules/{module}` | components, hooks, schemas, routes, tests | Module declares permission map and tenant-scoped query keys |
| Design system | `src/design-system/*` | tokens, primitives, layouts, charts | Branding tokens are resolved from `branding_settings` |

### Shared platform services

| Service | Responsibilities | Primary data | Notes |
|---|---|---|---|
| Authentication | Supabase session, MFA, invite acceptance, token refresh | auth users, profiles, memberships | Session alone is not authorization |
| User management | profiles, memberships, invitations, deactivation | users/profiles, memberships | Deactivation preserves audit history |
| Permissions | role resolution, custom roles, policy cache | roles, permissions, role_permissions, user_roles | Cache per tenant + user + company |
| Notifications | inbox, realtime badges, email/push dispatch | notifications | Realtime channel names include tenant id |
| Audit logs | immutable event ledger | audit_logs | Append-only; no hard delete |
| Reporting | saved filters, scheduled exports | reports | Background jobs materialize heavy reports |
| Dashboards | cards, KPIs, module widgets | dashboards | Widgets declare permission requirements |
| Search | global search index | search_index | Every indexed row has tenant_id and source table |
| Files | upload, virus scan, retention, signed URLs | files, Supabase Storage | Storage paths begin `tenant/{tenant_id}/...` |
| Branding | theme, logo, white-label domain | branding_settings | Can attach to tenant or tenant_group |
| Analytics | product events, funnel metadata | analytics_events, PostHog | No PII unless explicitly permitted |
| AI-assisted features | summarization, anomaly detection, procurement hints | audit-safe prompts, feature flags | Tenant data cannot train shared models without opt-in |

### THOS Design System foundations

- Tokens: color, typography, spacing, radius, shadows, density, motion, and semantic states.
- Enterprise variants: compact tables, high-contrast status chips, accessible keyboard navigation, dark/light/brand themes.
- Components: AppShell, WorkspaceSwitcher, CompanySwitcher, ModuleNav, MetricCard, DataTable, Timeline, ApprovalStepper, MoneyInput, TaxRateSelector, OfflineBanner, SyncStatusPill.
- Branding: CSS variables are computed from `branding_settings`; uploaded logos are read from tenant-scoped Storage paths.
- Accessibility: WCAG 2.2 AA, visible focus states, keyboard-accessible command palette, ARIA live regions for realtime notifications.

### Supabase project layout

| Capability | Supabase feature | Design expectation |
|---|---|---|
| Identity | Auth | email/password, SSO/SAML later, MFA, invite links, auth hook populating profiles |
| Data | PostgreSQL | schemas `core`, `soko`, `integration`, `reporting`; RLS enabled on tenant tables |
| Privileged logic | Edge Functions | approval transition, file signing, integration callbacks, offline sync merge, analytics ingestion |
| Files | Storage | buckets partitioned by module and tenant; signed URL expiry default 15 minutes |
| Realtime | Realtime | notifications, approval queue updates, PO status updates; topic includes tenant_id |
| Scheduled work | Cron/Edge Functions | exchange rates, report materialization, stale approval reminders, retention jobs |

## Multi-tenant architecture

### Tenant models supported

| Model | Example | Record shape | Governance |
|---|---|---|---|
| Single company | One SME | one tenant, one company | tenant admin also company admin |
| Multi-company group | Retail group with subsidiaries | one tenant_group, many companies | group procurement policies; company-specific POs |
| Holding company | Parent with independent operators | tenant_group with loosely coupled companies | parent analytics, local operations |
| Franchise structure | Franchisor plus franchisees | tenant_group for brand, company per franchisee | central catalog and local purchasing |
| Enterprise group | Large enterprise with regions | tenant_group + companies + optional regions in metadata | delegated admin and approval thresholds |

### Tenant context resolution

1. Supabase Auth verifies the user identity.
2. `/api/session/context` returns memberships, default tenant, allowed companies, branding, subscriptions, and feature flags.
3. The AppShell sets active workspace from URL slug, stored preference, or first eligible membership.
4. Every API call sends `X-Tenant-ID`, optional `X-Tenant-Group-ID`, optional `X-Company-ID`, and an idempotency key for mutations.
5. Edge Functions validate that the subject has a membership for the requested tenant and company before touching data.
6. PostgreSQL RLS enforces `tenant_id = auth.jwt()->>'active_tenant_id'` or equivalent request-local claim set by a trusted function.

### URL, API, storage, audit, and analytics conventions

| Surface | Convention | Example | Leak prevention |
|---|---|---|---|
| URL | `/{tenantSlug}/{module}/...` | `/acme/soko/purchase-orders/po_123` | Slug never authorizes; API resolves id to tenant |
| API | `/api/{module}/...` with tenant headers | `GET /api/soko/suppliers` | Reject missing/mismatched `X-Tenant-ID` |
| Storage | `tenant/{tenant_id}/{module}/{entity}/{file_id}` | `tenant/tnt_1/soko/suppliers/file_1` | Signed URL service verifies file row first |
| Audit | every event carries `tenant_id`, actor, resource | `purchase_order.approved` | Append-only table with RLS read restrictions |
| Analytics | every event carries tenant and workspace metadata | `soko_po_created` | PostHog groups by tenant; PII minimized |
| Realtime | channel includes tenant and purpose | `tenant:tnt_1:notifications` | Server-side channel authorization required |

### Workspace switching and hierarchy

- Users may belong to multiple tenants and multiple companies inside a tenant.
- Switching tenant clears React Query cache and reloads branding, permissions, dashboards, and notifications.
- Switching company scopes company-bound modules like purchase orders, goods receipts, invoices, inventory movements, VAT reports, and finance exports.
- Group-level users can view consolidated dashboards but cannot mutate company records without company-level permission.

### White-label branding and subscriptions

Branding settings attach to `tenant_groups` for group/franchise consistency or to `tenants` for standalone customers. Subscriptions attach to tenants, with optional group-level consolidated billing. Feature flags and module entitlements are resolved as: platform default → subscription plan → tenant group override → tenant override → user beta flag.

### Row-level security expectations

- Enable row-level security on every tenant-owned table.
- Policies use helper functions such as `core.current_tenant_id()`, `core.current_company_id()`, `core.has_permission(permission text)`, and `core.can_access_company(company_id uuid)`.
- Service-role keys are allowed only in audited Edge Functions and background jobs.
- Cross-tenant admin/support access requires explicit break-glass workflow, time-bounded grant, reason, and audit log.

## Database schema

All identifiers below are logical. Implementation should use UUID primary keys, `created_at`, `updated_at`, `created_by`, `updated_by`, and soft-delete fields (`deleted_at`) unless noted. Tenant-owned tables include `tenant_id` even when also linked to `company_id`.

| Table | Key columns | Tenant scoping | Relationships | Indexes | RLS rules |
|---|---|---|---|---|---|
| tenants | id, slug, name, status, plan, default_currency, locale | root tenant boundary | has many companies, memberships, roles, subscriptions | unique(slug), status | members can read active tenant; admins update |
| tenant_groups | id, tenant_id, name, type, parent_group_id | tenant_id required | has many companies; optional hierarchy | tenant_id,type | group members read; tenant admins mutate |
| companies | id, tenant_id, tenant_group_id, legal_name, tax_id, vat_number, base_currency | tenant_id + company access | owns Soko operational rows | tenant_id, tenant_group_id, tax_id | users read allowed companies only |
| profiles | id, auth_user_id, display_name, email, phone, avatar_file_id, status | no direct tenant ownership; access via memberships | memberships, audit actor | unique(auth_user_id), email | user reads self; admins read tenant members |
| memberships | id, tenant_id, tenant_group_id, company_id, profile_id, status, invited_by | tenant_id required; optional company | joins profiles to workspaces | tenant_id,profile_id,company_id | user reads own; admins manage within tenant |
| roles | id, tenant_id, scope_type, name, key, is_system, description | tenant_id null only for platform templates | role_permissions, user_roles | tenant_id,key | admins read/write custom; system roles readonly |
| permissions | id, module, key, description, risk_level | global catalog | role_permissions | unique(module,key) | authenticated users read catalog |
| role_permissions | id, tenant_id, role_id, permission_id | tenant_id for custom mappings | roles to permissions | role_id,permission_id | admins manage custom; system readonly |
| user_roles | id, tenant_id, profile_id, role_id, company_id, tenant_group_id | tenant_id required | profile effective permissions | tenant_id,profile_id,company_id | admins manage in allowed scope |
| audit_logs | id, tenant_id, company_id, actor_profile_id, event_type, resource_type, resource_id, before_json, after_json, ip_address | tenant_id required | references any resource by type/id | tenant_id,event_type,resource_id,created_at | append-only; auditors read; no update/delete |
| notifications | id, tenant_id, profile_id, type, title, body, read_at, action_url | tenant_id required | profile inbox | tenant_id,profile_id,read_at | recipient reads; services insert |
| files | id, tenant_id, company_id, bucket, storage_path, mime_type, size_bytes, checksum, owner_resource_type, owner_resource_id | tenant_id required | attachments for suppliers, POs, invoices | tenant_id,owner_resource,checksum | users need owner resource permission |
| search_index | id, tenant_id, company_id, module, resource_type, resource_id, title, body, tags, vector | tenant_id required | denormalized search rows | tenant_id,module,resource_type,tsvector | search permission per resource |
| reports | id, tenant_id, company_id, module, name, definition_json, schedule_cron, owner_profile_id | tenant_id required | saved reports and exports | tenant_id,module,owner | owner/admin manage; viewers read permitted reports |
| dashboards | id, tenant_id, company_id, name, layout_json, visibility, owner_profile_id | tenant_id required | dashboard widgets | tenant_id,visibility | visible to allowed scope and permissions |
| branding_settings | id, tenant_id, tenant_group_id, logo_file_id, primary_color, theme_json, custom_domain | tenant or group | files, tenant groups | tenant_id,custom_domain | admins manage; members read active branding |
| subscriptions | id, tenant_id, plan_code, status, seats, modules_json, started_at, renews_at | tenant_id required | module entitlements | tenant_id,status | tenant admins read; billing admins manage |
| analytics_events | id, tenant_id, company_id, profile_id, event_name, properties_json, anonymous_id, occurred_at | tenant_id required | exported to PostHog | tenant_id,event_name,occurred_at | insert via API; analysts read aggregates |
| suppliers | id, tenant_id, company_id, supplier_code, name, status, category, tax_id, vat_number, default_currency, payment_terms | tenant_id + company_id | contacts, POs, invoices | tenant_id,company_id,name,status | Soko supplier read/write permission |
| supplier_contacts | id, tenant_id, supplier_id, name, email, phone, role, is_primary | tenant_id required via supplier | suppliers | supplier_id,email | inherits supplier access |
| purchase_requests | id, tenant_id, company_id, request_number, requester_id, department, status, needed_by, total_estimate, currency | tenant_id + company_id | approval workflows, POs | tenant_id,company_id,status,requester | requester reads; approvers/admins by permission |
| purchase_orders | id, tenant_id, company_id, supplier_id, po_number, status, currency, subtotal, vat_total, total, exchange_rate_id | tenant_id + company_id | items, receipts, invoices, payments | tenant_id,company_id,status,supplier | permission by Soko role; approved POs immutable fields |
| purchase_order_items | id, tenant_id, purchase_order_id, sku, description, quantity, unit_price, tax_rate_id, received_quantity | tenant_id required | purchase_orders, tax_rates | purchase_order_id,sku | inherits PO access |
| approvals | id, tenant_id, company_id, workflow_type, resource_type, resource_id, status, current_step | tenant_id + company_id | approval_steps | tenant_id,resource,status | approvers read assigned; managers read by scope |
| approval_steps | id, tenant_id, approval_id, sequence, approver_profile_id, approver_role_id, status, decision_note, decided_at | tenant_id required | approvals | approval_id,sequence,status | assigned approver can decide pending step |
| goods_receipts | id, tenant_id, company_id, purchase_order_id, receipt_number, received_by, status, received_at | tenant_id + company_id | inventory movements, PO items | tenant_id,company_id,po | warehouse users manage |
| inventory_movements | id, tenant_id, company_id, goods_receipt_id, sku, quantity, movement_type, external_inventory_id | tenant_id + company_id | goods receipts, integrations | tenant_id,company_id,sku | inventory permission; integration service insert |
| invoices | id, tenant_id, company_id, supplier_id, purchase_order_id, invoice_number, status, currency, vat_total, total, due_date | tenant_id + company_id | payments, finance sync | tenant_id,company_id,status,due_date | finance roles manage |
| payments | id, tenant_id, company_id, invoice_id, amount, currency, status, paid_at, external_payment_ref | tenant_id + company_id | invoices | tenant_id,company_id,status | finance roles manage; auditors read |
| currencies | code, name, decimal_places, symbol | global reference | exchange_rates, money columns | primary(code) | authenticated read |
| exchange_rates | id, tenant_id, base_currency, quote_currency, rate, effective_at, source | tenant_id optional for custom rates | purchase_orders, invoices | tenant_id,base,quote,effective | finance managers manage tenant rates |
| tax_rates | id, tenant_id, company_id, name, country, rate_percent, tax_type, active_from, active_to | tenant_id + optional company | PO items, invoices | tenant_id,company,country | finance/admin manage; Soko users read |
| offline_sync_queue | id, tenant_id, company_id, profile_id, client_id, operation, payload_json, status, conflict_json, last_attempt_at | tenant_id required | edge sync process | tenant_id,profile,status,client | owner reads; sync function processes |
| integration_events | id, tenant_id, company_id, provider, direction, event_type, payload_json, status, retry_count, idempotency_key | tenant_id required | inventory/finance adapters | tenant_id,provider,status,idempotency | integration service writes; admins/auditors read |

### Additional schema rules

- Money values store decimal numeric amounts and ISO currency code; never infer currency from tenant alone.
- VAT and tax calculations preserve source tax rate id and calculated amount for auditability.
- `tenant_id` must be duplicated on child rows such as purchase_order_items and approval_steps to simplify RLS and partitioning.
- Every mutating Edge Function writes `audit_logs` and, where external systems are involved, `integration_events`.
- Search and analytics denormalize only fields that the user is allowed to access in the source system.

## API contracts

All protected endpoints require Supabase JWT, `X-Tenant-ID`, `X-Request-ID`, and authorization through RBACPolicyEngine. Mutations require `Idempotency-Key`. Responses include `tenant_id` and never return records from another tenant. Example shapes are abbreviated but implementation-ready.

| API group | Method | Path | Request shape | Response shape | Authorization | Tenant-context requirement | Validation rules |
|---|---|---|---|---|---|---|---|
| Session | GET | `/api/session/context` | headers: auth token | memberships[], activeWorkspace, permissions[], branding, featureFlags | authenticated | derives tenant list from memberships | user must be active |
| Tenants | GET | `/api/tenants` | query status | tenants[] | `core.tenant.read` | member tenant only | no cross-tenant enumeration |
| Workspaces | POST | `/api/workspaces/switch` | tenant_id, company_id? | activeWorkspace, permissions | membership required | target tenant/company must be allowed | clears server permission cache |
| Users | GET | `/api/core/users` | filters: status, company_id | users[], page | `core.user.read` | tenant header required | company filter must be accessible |
| Users | POST | `/api/core/users/invite` | email, roles[], company_ids[] | invitation | `core.user.invite` | tenant header required | email valid; roles in tenant |
| Roles | GET | `/api/core/roles` | scope_type? | roles with permissions | `core.role.read` | tenant header required | include system and custom roles |
| Roles | POST | `/api/core/roles` | name, permissions[], scope_type | role | `core.role.write` | tenant header required | no duplicate key; permissions exist |
| Audit | GET | `/api/core/audit-logs` | resource_type?, actor?, date range | audit_logs[], page | `core.audit.read` | tenant header required | date range bounded; immutable rows |
| Notifications | GET | `/api/core/notifications` | unreadOnly?, cursor | notifications[] | authenticated member | tenant header required | only recipient or admin view |
| Notifications | POST | `/api/core/notifications/read` | notification_ids[] | updated count | notification owner | tenant header required | ids belong to tenant/profile |
| Files | POST | `/api/core/files/sign-upload` | owner_resource_type, owner_resource_id, mime_type, size | signedUploadUrl, file_id | owner resource write permission | tenant header + optional company | size/mime allowlist; path includes tenant_id |
| Files | GET | `/api/core/files/{id}/download` | id | signedDownloadUrl | owner resource read permission | tenant header required | file row tenant must match |
| Reports | GET | `/api/core/reports` | module, company_id? | reports[] | `core.report.read` | tenant header required | company accessible |
| Reports | POST | `/api/core/reports` | name, definition_json, schedule | report | `core.report.write` | tenant header required | allowed fields only; schedule quota |
| Dashboards | GET | `/api/core/dashboards` | visibility, company_id? | dashboards[] | `core.dashboard.read` | tenant header required | widget permissions evaluated |
| Dashboards | PUT | `/api/core/dashboards/{id}` | layout_json, visibility | dashboard | `core.dashboard.write` | tenant header required | dashboard tenant matches |
| Search | GET | `/api/core/search` | q, module?, limit | results[] | source resource permission | tenant header required | limit <= 50; filter inaccessible resources |
| Suppliers | GET | `/api/soko/suppliers` | q, status, category, company_id | suppliers[], page | `soko.supplier.read` | tenant + company as applicable | company accessible |
| Suppliers | POST | `/api/soko/suppliers` | name, tax_id, vat_number, contacts[], currency | supplier | `soko.supplier.write` | tenant + company | unique supplier_code per company |
| Suppliers | PUT | `/api/soko/suppliers/{id}` | patch fields | supplier | `soko.supplier.write` | tenant + company | cannot update deleted supplier |
| Purchase requests | POST | `/api/soko/purchase-requests` | items[], justification, needed_by, estimate | purchase_request | `soko.purchase_request.create` | tenant + company | non-empty items; budget threshold validation |
| Purchase requests | POST | `/api/soko/purchase-requests/{id}/submit` | note | approval, status | requester or manager | tenant + company | status must be draft/rejected |
| Purchase orders | POST | `/api/soko/purchase-orders` | supplier_id, items[], currency, source_request_id? | purchase_order | `soko.purchase_order.create` | tenant + company | supplier active; tax rates valid |
| Purchase orders | POST | `/api/soko/purchase-orders/{id}/issue` | delivery_terms, note | purchase_order | `soko.purchase_order.issue` | tenant + company | status approved; supplier contact exists |
| Approvals | GET | `/api/soko/approvals/queue` | status=pending | approval_steps[] | `soko.approval.read` | tenant + company/group | only assigned or scoped manager |
| Approvals | POST | `/api/soko/approvals/{id}/decision` | decision approve/reject/request_changes, note | approval status, next_step | assigned approver | tenant + company | step pending; no self-approval if policy forbids |
| Inventory sync | POST | `/api/soko/inventory/sync` | goods_receipt_id | integration_event | `soko.inventory.sync` | tenant + company | receipt accepted; idempotency key required |
| Finance sync | POST | `/api/soko/finance/sync` | invoice_id or po_id | integration_event | `soko.finance.sync` | tenant + company | balanced totals; VAT present where required |
| VAT/tax | GET | `/api/soko/tax-rates` | country, company_id | tax_rates[] | `soko.tax.read` | tenant + optional company | active dates applied |
| Currency rates | GET | `/api/soko/currency-rates` | base, quote, date | exchange_rate | `soko.currency.read` | tenant header required | no future rates unless scheduled |
| Offline sync | POST | `/api/soko/offline-sync/merge` | client_id, operations[] | accepted[], rejected[], conflicts[] | authenticated member | tenant + company for each op | operation ids unique; conflict strategy explicit |
| Analytics | POST | `/api/core/analytics/events` | events[] | accepted count | authenticated or service | tenant header required | allowed event names; PII policy enforced |

### API error model

| Status | Code | Meaning | Example |
|---|---|---|---|
| 400 | `VALIDATION_FAILED` | Request shape or domain validation failed | PO item quantity <= 0 |
| 401 | `UNAUTHENTICATED` | Missing/invalid Supabase JWT | expired session |
| 403 | `FORBIDDEN` | Membership or permission missing | buyer attempts finance sync |
| 404 | `NOT_FOUND` | Resource not found in active tenant | supplier id belongs to another tenant |
| 409 | `CONFLICT` | State machine or offline conflict | approving already rejected step |
| 422 | `WORKFLOW_BLOCKED` | Business rule blocks transition | PO cannot issue before approval |
| 429 | `RATE_LIMITED` | Quota exceeded | offline sync batch too large |

## Role and permission matrix

### Predefined roles

| Role | Scope | Intended users | Notes |
|---|---|---|---|
| Platform Owner | platform/internal | THOS operators | no tenant data access without break-glass grant |
| Tenant Admin | tenant | customer super admins | manages tenant users, roles, branding, subscription view |
| Company Admin | company | local company admins | manages company users and settings |
| Finance Manager | company/group | AP, finance controllers | invoices, payments, VAT, finance sync |
| Procurement Manager | company/group | procurement leads | suppliers, PR/PO lifecycle, policies |
| Buyer | company | buyers/request coordinators | creates PRs and POs within thresholds |
| Approver | company/group | budget owners | approval queue decisions |
| Warehouse Manager | company | receiving/inventory | goods receipt and inventory sync |
| Auditor | tenant/group/company | auditors/compliance | read-only reports and immutable audit logs |
| Analyst | tenant/group/company | BI users | dashboards, reports, analytics aggregates |
| Employee | company | requesters | creates and tracks own purchase requests |

Custom roles may be created per tenant by copying a system role template and selecting individual permissions. Custom roles cannot grant permissions the granting admin does not already possess.

### Core platform permissions

| Permission | Owner | Tenant Admin | Company Admin | Finance Manager | Procurement Manager | Buyer | Approver | Warehouse Manager | Auditor | Analyst | Employee |
|---|---|---|---|---|---|---|---|---|---|---|---|
| `core.tenant.read` | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `core.tenant.write` | N | Y | N | N | N | N | N | N | N | N | N |
| `core.user.read` | N | Y | Y | N | Y | N | N | N | Y | N | N |
| `core.user.invite` | N | Y | Y | N | N | N | N | N | N | N | N |
| `core.role.read` | N | Y | Y | N | N | N | N | N | Y | N | N |
| `core.role.write` | N | Y | N | N | N | N | N | N | N | N | N |
| `core.audit.read` | N | Y | Y | Y | Y | N | N | N | Y | N | N |
| `core.file.read` | N | Y | Y | Y | Y | Y | Y | Y | Y | Y | own |
| `core.file.write` | N | Y | Y | Y | Y | Y | N | Y | N | N | own |
| `core.report.read` | N | Y | Y | Y | Y | N | N | Y | Y | Y | N |
| `core.report.write` | N | Y | N | Y | Y | N | N | N | N | Y | N |
| `core.dashboard.read` | N | Y | Y | Y | Y | Y | Y | Y | Y | Y | Y |
| `core.dashboard.write` | N | Y | Y | Y | Y | N | N | N | N | Y | N |
| `core.analytics.read` | N | Y | N | Y | Y | N | N | N | Y | Y | N |

### Soko Ledger permissions

| Permission | Tenant Admin | Company Admin | Finance Manager | Procurement Manager | Buyer | Approver | Warehouse Manager | Auditor | Analyst | Employee |
|---|---|---|---|---|---|---|---|---|---|---|
| `soko.supplier.read` | Y | Y | Y | Y | Y | Y | Y | Y | Y | N |
| `soko.supplier.write` | Y | Y | N | Y | Y | N | N | N | N | N |
| `soko.purchase_request.create` | Y | Y | Y | Y | Y | N | N | N | N | Y |
| `soko.purchase_request.read_all` | Y | Y | Y | Y | Y | Y | Y | Y | Y | N |
| `soko.purchase_order.create` | Y | Y | N | Y | Y | N | N | N | N | N |
| `soko.purchase_order.approve` | Y | Y | N | Y | threshold | Y | N | N | N | N |
| `soko.purchase_order.issue` | Y | Y | N | Y | N | N | N | N | N | N |
| `soko.goods_receipt.create` | Y | Y | N | Y | N | N | Y | N | N | N |
| `soko.inventory.sync` | Y | Y | N | Y | N | N | Y | N | N | N |
| `soko.invoice.manage` | Y | Y | Y | N | N | N | N | N | N | N |
| `soko.payment.manage` | Y | N | Y | N | N | N | N | N | N | N |
| `soko.finance.sync` | Y | N | Y | N | N | N | N | N | N | N |
| `soko.tax.read` | Y | Y | Y | Y | Y | Y | N | Y | Y | N |
| `soko.tax.write` | Y | N | Y | N | N | N | N | N | N | N |
| `soko.currency.read` | Y | Y | Y | Y | Y | Y | Y | Y | Y | N |
| `soko.offline_sync.use` | Y | Y | Y | Y | Y | Y | Y | N | N | Y |

## Soko Ledger

### Domain capabilities

Soko Ledger manages supplier onboarding, procurement requests, purchase order generation, approvals, goods receipts, inventory postings, invoice matching, payment tracking, VAT/tax calculations, multi-currency conversions, and reporting. It uses core platform services for auth, RBAC, audit, notifications, files, search, analytics, and dashboards.

### Supplier management

- Supplier records are company-bound but can be promoted to group-preferred suppliers through policy metadata.
- Required fields: name, status, supplier_code, primary contact, default currency, payment terms, tax_id or VAT number where applicable.
- Files: contracts, compliance certificates, tax documents, and bank verification are attached through tenant-scoped file rows.
- Supplier changes emit `supplier.created`, `supplier.updated`, `supplier.status_changed`, and `supplier.file_attached` audit events.
- Duplicate detection checks name, tax_id, VAT number, and normalized bank metadata within a tenant/company.

### Purchase request state machine

| State | Allowed transitions | Trigger | Audit event | Notifications |
|---|---|---|---|---|
| Draft | Submitted, Cancelled | requester edits and submits | `purchase_request.created/updated` | none |
| Submitted | In Review, Rejected, Cancelled | approval workflow starts | `purchase_request.submitted` | approvers notified |
| In Review | Approved, Rejected, Changes Requested | approval decision | `purchase_request.approval_progressed` | requester and next approver |
| Changes Requested | Submitted, Cancelled | requester revises | `purchase_request.changes_requested` | requester notified |
| Approved | Converted to PO, Closed | procurement creates PO | `purchase_request.approved` | procurement notified |
| Rejected | Submitted | requester resubmits if allowed | `purchase_request.rejected` | requester notified |
| Cancelled | none | requester/admin cancels | `purchase_request.cancelled` | approvers notified |
| Closed | none | linked PO complete | `purchase_request.closed` | requester notified |

### Purchase order state machine

| State | Allowed transitions | Trigger | Audit event | Integration event |
|---|---|---|---|---|
| Draft | Pending Approval, Cancelled | buyer builds PO | `purchase_order.created/updated` | none |
| Pending Approval | Approved, Rejected, Changes Requested | approval workflow | `purchase_order.submitted_for_approval` | none |
| Changes Requested | Pending Approval, Cancelled | buyer revises | `purchase_order.changes_requested` | none |
| Approved | Issued, Cancelled | final approval | `purchase_order.approved` | optional finance reservation |
| Issued | Partially Received, Fully Received, Cancelled | sent to supplier | `purchase_order.issued` | supplier dispatch/finance pre-commit |
| Partially Received | Fully Received, Closed | goods receipt | `purchase_order.partially_received` | inventory movement |
| Fully Received | Invoiced, Closed | all items received | `purchase_order.fully_received` | inventory movement |
| Invoiced | Paid, Closed | invoice matched | `purchase_order.invoiced` | finance payable |
| Paid | Closed | payment recorded | `purchase_order.paid` | finance payment sync |
| Rejected | Draft | buyer reopens | `purchase_order.rejected` | none |
| Cancelled | none | authorized cancellation | `purchase_order.cancelled` | supplier/finance reversal if needed |
| Closed | none | lifecycle complete | `purchase_order.closed` | reporting materialization |

### Approval routing

- Routing inputs: company, department, category, supplier risk, amount threshold, currency-converted base amount, requester role, budget owner, and conflict-of-interest rules.
- Steps may target a specific approver profile or a role such as Finance Manager.
- Sequential approvals are default; parallel approval groups are allowed for legal/finance review.
- ApprovalEngine prevents self-approval when requester and approver are the same person unless tenant policy explicitly permits it.
- Every decision writes `approval_steps`, updates `approvals`, emits audit_logs, sends notifications, and records analytics event `soko_approval_decision`.

### Inventory and finance integration

| Integration | Source event | Destination | Idempotency | Failure behavior |
|---|---|---|---|---|
| Inventory receipt | goods_receipts accepted | inventory system stock movement | `goods_receipt_id + sku` | retry with exponential backoff; manual reconcile queue |
| Finance payable | invoice approved | accounting/AP system | `invoice_id` | block payment status until synced or waived |
| Finance payment | payment recorded | accounting/bank connector | `payment_id` | mark integration_event failed after retry limit |
| Supplier master | supplier approved | ERP/vendor master | `supplier_id` | supplier remains active but sync badge shows error |
| Budget reservation | PO approved | finance/budget system | `purchase_order_id` | PO cannot issue if reservation required and failed |

### Multi-currency and VAT/tax handling

- Purchase requests may estimate in supplier currency; approval thresholds compare base-currency value using `exchange_rates` effective on submission date.
- Purchase orders store currency, exchange_rate_id, subtotal, VAT total, tax total, and total.
- VAT/tax rates are selected by company jurisdiction, supplier tax status, item category, and transaction date.
- Finance sync sends original currency, base currency, exchange rate, VAT breakdown, and tax_rate_id per line.
- Reports show both transaction currency and tenant/company base currency.

### Mobile and offline behavior

- Mobile app/web PWA caches supplier lookup, draft purchase requests, approval queue summaries, and pending goods receipt forms for the active tenant/company only.
- Offline sync queues operations in `offline_sync_queue` with client-generated ids, base record version, and idempotency key.
- Allowed offline operations: draft PR create/update, approval decision on already-cached assigned step, goods receipt draft, attachment metadata staging.
- Disallowed offline operations: issuing purchase orders, finance sync, payment recording, supplier activation, and role changes.
- Conflict handling: server compares version and state; accepted operations return canonical record, rejected operations return `conflict_json` with current state and required user action.
- Optimistic updates: UI marks records as `pending sync`; on conflict the UI rolls back to server state and shows side-by-side diff.

### Reporting and analytics

- Soko dashboards: spend by supplier, PO cycle time, approval SLA, open commitments, VAT by jurisdiction, multi-currency exposure, supplier risk, offline sync failures.
- Materialized reporting tables should be considered for high-volume tenants after MVP.
- PostHog events include `soko_supplier_created`, `soko_pr_submitted`, `soko_po_approved`, `soko_offline_sync_conflict`; all include tenant_id, company_id, role bucket, and module.
- Sentry breadcrumbs include request id, tenant id hash, module, workflow state, and Edge Function name; do not include secrets or bank details.

## UI/UX mockups

The UI follows THOS Design System: neutral enterprise surfaces, high-contrast status chips, compact density options, accessible tables, and tenant branding through tokens.

### Enterprise shell

```text
+--------------------------------------------------------------------------------+
| THOS logo | Acme Group v | Search everything...      | 🔔 12 | ? | Ada ▾       |
+--------------------------------------------------------------------------------+
| Sidebar                  | Breadcrumbs: Acme / Soko Ledger / Purchase Orders    |
| - Dashboard              | Workspace: Acme Group | Company: Nairobi Foods ▾     |
| - Soko Ledger            | Theme: Brand / Light ▾ | Sync: Online                |
|   - Suppliers            |------------------------------------------------------|
|   - Purchase Requests    | Main content                                          |
|   - Purchase Orders      |                                                      |
|   - Approvals            |                                                      |
|   - Reports              |                                                      |
| - Core Admin             |                                                      |
+--------------------------------------------------------------------------------+
```

### Dashboard cards

```text
[Open PRs: 42] [Pending approvals: 9] [PO value this month: KES 12.4M]
[Supplier risk alerts: 3] [Offline sync conflicts: 2] [VAT pending review: KES 480K]
```

### Supplier list and detail

```text
Suppliers
Filters: Company ▾ | Status ▾ | Category ▾ | Search [________]
| Code | Supplier | Status | VAT No. | Currency | Payment terms | Risk | Actions |
| SUP-001 | Karibu Paper Ltd | Active | P051... | KES | Net 30 | Low | View |

Detail tabs: Overview | Contacts | Contracts & files | Purchase history | Audit trail
Actions: Edit supplier | Attach document | Deactivate | Sync to ERP
```

### Purchase request form

```text
New Purchase Request
Company: Nairobi Foods | Department: Operations | Needed by: [date]
Justification: [text area]
Items:
| Description | Qty | Est. unit price | Currency | Category | VAT | Supplier optional |
Footer: Estimated total | Base-currency total | Approval route preview
Buttons: Save draft | Submit for approval
```

### Approval queue

```text
My approvals
| Priority | Resource | Requester | Amount | Age | Step | Conflict? | Action |
| High | PR-2025-103 | A. Otieno | KES 750,000 | 2d | Finance | No | Review |
Review drawer: summary, line items, budget, supplier, audit timeline
Buttons: Approve | Reject | Request changes
```

### Purchase order detail

```text
PO-2025-0042  Status: Issued
Supplier: Karibu Paper Ltd | Currency: KES | VAT: 16% | Total: 1,160,000
Timeline: Draft -> Approved -> Issued -> Partially Received
Tabs: Items | Receipts | Invoices | Payments | Files | Audit
Actions by permission: Issue | Receive goods | Create invoice | Sync finance | Close
```

### Reporting screens

```text
Report builder
Metric: Spend | Dimension: Supplier | Date range: Quarter | Company: All allowed
Columns: Supplier, PO Count, Subtotal, VAT, Total, Base Currency Total
Actions: Save report | Schedule email | Export CSV | Add to dashboard
```

### Mobile procurement flow

```text
Mobile Home: Pending approvals (3), Draft PRs (2), Sync status
Tap approval -> Summary card -> Line items -> Approve/Reject with note
Offline banner: "Offline: 4 changes queued for Acme/Nairobi Foods"
Sync conflict screen: Local change | Server version | Resolve button
```

## Security and compliance checklist

| Control area | Requirement | Implementation expectation | Evidence later |
|---|---|---|---|
| Authentication | MFA, SSO-ready, secure sessions | Supabase Auth with MFA policies; SAML roadmap | auth configuration and tests |
| Authorization | least privilege RBAC | permission checks in UI/API/RLS | role permission snapshots |
| Row-level security | tenant isolation | RLS enabled on all tenant tables using tenant_id | policy tests and migration review |
| Encryption | data in transit/at rest | HTTPS, Supabase encryption, signed URLs | provider attestations |
| Secrets | no secrets in repo/client | environment vault, Vercel/Supabase secrets | secret scanning reports |
| Audit immutability | tamper-evident business events | append-only audit_logs, restricted update/delete | audit table policy tests |
| GDPR access | data subject export | export profile, memberships, activity, module data | DSR runbook |
| GDPR deletion | right to erasure with legal holds | anonymize profile, retain required financial audit data | deletion logs |
| Retention | configurable retention policies | scheduled jobs for notifications/files/analytics | retention policy records |
| ISO27001/SOC2 | access, change, incident, backup controls | GitHub reviews, CI gates, audit logs, runbooks | control mapping matrix |
| Incident response | detect, triage, notify, recover | Sentry alerts, status page, severity matrix | incident tickets/postmortems |
| Logging | safe structured logs | no secrets/PII; include request id and tenant hash | log sampling review |
| On-premise | regulated deployment option | Docker compose/Kubernetes profile, customer-managed keys | deployment checklist |

### Compliance details

- Data subject requests search profiles by email/auth id, then enumerate tenant memberships and module records subject to tenant legal basis.
- Financial, VAT, purchase order, invoice, payment, and audit records may be retained under statutory requirements even when profile PII is anonymized.
- Break-glass support access requires approval, expiry, purpose, ticket link, and audit log visible to tenant admins.
- Storage deletion must remove file metadata and object storage path; legal holds block deletion.

## Observability and operations

| Concern | Tooling | Standard |
|---|---|---|
| Error monitoring | Sentry | capture frontend and Edge Function errors with release, environment, tenant hash, request id |
| Product analytics | PostHog | track feature adoption, funnels, flags, but avoid sensitive supplier/bank details |
| Logs | structured JSON | fields: timestamp, level, service, request_id, tenant_id_hash, actor_id_hash, event_type |
| Metrics | Supabase/Vercel/PostHog | p95 API latency, RLS denial rate, sync conflicts, approval SLA, queue depth |
| Alerts | Sentry + uptime checks | high error rate, failed Edge Function jobs, integration retries exhausted, realtime backlog |
| Backups | Supabase PITR and exports | documented RPO/RTO; restore drills before enterprise GA |
| Runbooks | docs/ops later | incident response, restore, tenant suspension, support access, integration retry |

## CI/CD pipeline setup plan

This is the target pipeline; it should be implemented after architecture approval.

| Stage | Trigger | Checks | Artifact/output |
|---|---|---|---|
| Install | PR/push | lockfile install, dependency audit | cached dependencies |
| Static quality | PR/push | lint, format check, TypeScript, dead code | annotated PR feedback |
| Unit tests | PR/push | services, hooks, policy helpers, schema validation | coverage report |
| Integration tests | PR/push | Supabase local DB, RLS policy tests, Edge Function tests | test database logs |
| E2E smoke | PR/main | auth, workspace switch, supplier create, PR approval, PO issue | Playwright traces |
| Security | PR/main | secret scan, dependency scan, SAST, RLS migration review | security report |
| Build | PR/main | Next.js production build | deployable app bundle |
| Preview | PR | Vercel preview + Supabase branch/seed | preview URL |
| Release | main tag | migrations, Edge Functions, app deploy | production release |
| Post-deploy | production | smoke tests, Sentry release, PostHog annotation | deployment evidence |

### Deployment shape

- Web: Vercel project with preview deployments per PR and production deployments from protected main.
- Backend: Supabase project per environment; migrations are reviewed and applied through CI.
- Edge Functions: versioned, tested, and deployed with environment-specific secrets.
- Docker: container image for app server and worker profile for on-premise or private cloud deployments.
- On-premise: customer-managed PostgreSQL-compatible deployment must still enforce RLS, audit immutability, and tenant isolation.

## Performance and scalability strategy

| Area | Strategy | MVP threshold | Scale-out path |
|---|---|---|---|
| Frontend loading | lazy load modules, route-level code splitting | initial shell < 250KB gz target | prefetch active module and cache design tokens |
| Server state | React Query by tenant/company query keys | cache invalidated on workspace switch | persisted cache for mobile/offline |
| Pagination | cursor pagination for lists | default limit 50 | keyset pagination and virtualized tables |
| PostgreSQL indexes | tenant_id-leading composite indexes | all common filters indexed | partition high-volume tables by tenant/time |
| RLS performance | stable helper functions, prepared policies | p95 list query < 300ms | policy benchmarks and materialized access maps |
| Realtime | tenant-scoped channels | notifications and approvals only | fan-out limits, backpressure, polling fallback |
| Storage | tenant-prefixed paths | signed URLs only | lifecycle policies, regional buckets |
| Offline sync | bounded batches and idempotency | max 100 ops per merge | per-device watermarks and conflict dashboards |
| Search | denormalized search_index | Postgres full-text | external search service if volume requires |
| Reporting | transactional queries for MVP | small tenant dashboards | materialized views, scheduled aggregates, warehouse export |
| Edge Functions | short-running workflows | < 10s normal execution | queues/background workers for heavy integrations |
| Load testing | scripted tenant scenarios | before MVP pilot | periodic tests for approval, PO, sync, reporting |
| Feature flags | PostHog flags | module rollout by tenant | entitlement-aware flags and kill switches |

## Roadmap

| Phase | Scope | Exit criteria |
|---|---|---|
| 0 Architecture sign-off | review this document, agree tenant/RBAC/schema/API direction | approved ADRs for tenancy, RBAC, Supabase, Soko workflow |
| 1 Platform foundation | Next.js shell, Supabase auth, tenant context, RBAC, audit, files, notifications | workspace switch and RLS policy tests pass |
| 2 Soko MVP | suppliers, PRs, approval workflow, purchase orders, basic reports | pilot tenant completes PR-to-PO flow |
| 3 Finance/inventory | goods receipts, invoices, payments, VAT, multi-currency, integration events | reconciled PO-to-invoice path with audit trail |
| 4 Mobile/offline | PWA/mobile flows, offline sync queue, conflict handling | offline approval/PR drafts sync reliably |
| 5 Enterprise hardening | SSO, advanced audit, retention, backups, SOC2 evidence, preview environments | enterprise readiness review passed |
| 6 Scale-out | materialized reporting, partitioning, external search, fan-out controls | load test targets met for large tenants |
| 7 Commercial readiness | subscriptions, licensing, feature flags, billing exports, tenant lifecycle | plan entitlements enforced and observable |

## Implementation readiness checklist

- [ ] Tenant context helper functions defined before any module table is created.
- [ ] RLS policy tests prove cross-tenant reads and writes are denied.
- [ ] Permission catalog seeded for core and Soko Ledger.
- [ ] AppShell blocks protected pages until session context loads.
- [ ] Every API mutation includes idempotency, validation, audit, and analytics event design.
- [ ] Soko state machines are encoded in service tests before UI work.
- [ ] Storage paths, realtime topics, audit_logs, and analytics_events include tenant_id.
- [ ] Sentry and PostHog are configured per environment with privacy controls.
- [ ] CI/CD pipeline stages are implemented incrementally with preview environments.
- [ ] Performance tests cover list pagination, approval queue, offline sync, and reporting.
