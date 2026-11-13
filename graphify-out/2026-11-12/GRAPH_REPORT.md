# Graph Report - PanelRodriguezZapataFront  (2026-11-12)

## Corpus Check
- 81 files · ~25,133 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 33 file(s) not represented in the graph (top: .css 30, (none) 3)
- WARNING: 33 of 145 files seen (23%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 705 nodes · 1601 edges · 40 communities (25 shown, 15 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- auth.store.ts
- Registros de la volqueta
- billing-statements-page.ts
- package.json y dependencias
- @angular/core
- angular.json (proyecto)
- @angular/common
- BillingStatementsPage
- Configuración de build y serve
- Truck
- TripsPage
- Usuarios
- tsconfig (compilador)
- errorMessage
- home-page.ts
- Arquitectura documentada
- tsconfig.app
- tsconfig.spec
- AuthStore
- Ruta /registro
- Ambientes (environment)
- Plantilla app
- Plantilla confirm-button
- Plantilla icon
- Plantilla page-header
- index.html
- ToastService
- expenses-page.ts
- app.routes.ts
- DialogService
- shell.ts
- app.config.ts
- payables-page.ts
- SessionWarning
- DialogHost
- route /inicio

## God Nodes (most connected - your core abstractions)
1. `errorMessage()` - 78 edges
2. `@angular/core` - 55 edges
3. `CrudApi` - 39 edges
4. `PageHeader` - 30 edges
5. `ToastService` - 29 edges
6. `rxjs` - 28 edges
7. `AuthStore` - 25 edges
8. `@angular/common` - 25 edges
9. `BillingStatementsPage` - 21 edges
10. `ConfirmButton` - 21 edges

## Surprising Connections (you probably didn't know these)
- `not-found-page template` --references--> `PageHeader`  [EXTRACTED]
  src/app/pages/not-found/not-found-page.html → src/app/shared/ui/page-header/page-header.ts
- `truck-sheet-page template` --references--> `PageHeader`  [EXTRACTED]
  src/app/pages/truck-sheet/truck-sheet-page.html → src/app/shared/ui/page-header/page-header.ts
- `truck-sheet-page template` --references--> `RecordSection`  [EXTRACTED]
  src/app/pages/truck-sheet/truck-sheet-page.html → src/app/shared/ui/record-section/record-section.ts
- `shell template` --references--> `Icon`  [EXTRACTED]
  src/app/layout/shell/shell.html → src/app/shared/ui/icon/icon.ts
- `clients-page template` --references--> `ConfirmButton`  [EXTRACTED]
  src/app/pages/clients/clients-page.html → src/app/shared/ui/confirm-button/confirm-button.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **CRUD page templates sharing PageHeader and ConfirmButton** — src_app_pages_clients_clients_page_template, src_app_pages_expenses_expenses_page_template, src_app_pages_payables_payables_page_template, src_app_pages_trips_trips_page_template, src_app_pages_trucks_trucks_page_template, src_app_pages_worksites_worksites_page_template, src_app_shared_ui_page_header_page_header_pageheader, src_app_shared_ui_confirm_button_confirm_button_confirmbutton [INFERRED 0.85]

## Communities (40 total, 15 thin omitted)

### Community 0 - "auth.store.ts"
Cohesion: 0.16
Nodes (6): CreateUserInput, UpdateUserInput, User, orNull(), UsersPage, UsersApi

### Community 1 - "Registros de la volqueta"
Cohesion: 0.07
Nodes (35): Audit, DOCUMENT_NAMES, DocumentExpiration, DocumentExpirationInput, Incident, IncidentInput, Maintenance, MAINTENANCE_TYPE_LABELS (+27 more)

### Community 2 - "billing-statements-page.ts"
Cohesion: 0.06
Nodes (50): @angular/forms, BillingStatement, ComposeInput, ComposeTripInput, Invoice, InvoicePaymentInput, IssueInvoiceInput, Portfolio (+42 more)

### Community 3 - "package.json y dependencias"
Cohesion: 0.07
Nodes (33): dependencies, @angular/common@^22.2.0, @angular/compiler@^22.2.0, @angular/core@^22.2.0, @angular/forms@^22.2.0, @angular/platform-browser@^22.2.0, @angular/router@^22.2.0, rxjs@~7.8.0 (+25 more)

### Community 4 - "@angular/core"
Cohesion: 0.09
Nodes (20): @angular/core, rxjs, DURATIONS, Toast, ToastKind, Page, PageInput, Role (+12 more)

### Community 5 - "angular.json (proyecto)"
Cohesion: 0.06
Nodes (30): cli, analytics, packageManager, newProjectRoot, prefix, projectType, root, schematics (+22 more)

### Community 6 - "@angular/common"
Cohesion: 0.27
Nodes (5): @angular/common, RELATED_LABELS, relatedRecordsMessage(), relatedRecordsInterceptor(), LoginPage

### Community 7 - "BillingStatementsPage"
Cohesion: 0.14
Nodes (4): BillingStatementsPage, cents(), normalize(), orNull()

### Community 8 - "Configuración de build y serve"
Cohesion: 0.09
Nodes (25): build, serve, builder, configurations, defaultConfiguration, options, development, production (+17 more)

### Community 10 - "TripsPage"
Cohesion: 0.15
Nodes (4): Trip, normalize(), orNull(), TripsPage

### Community 11 - "Usuarios"
Cohesion: 0.19
Nodes (6): Company, CompanyInput, CompanyPage, orNull(), resizeImage(), CompanyApi

### Community 12 - "tsconfig (compilador)"
Cohesion: 0.11
Nodes (18): angularCompilerOptions, enableI18nLegacyMessageIdFormat, strictInjectionParameters, strictInputAccessModifiers, compileOnSave, compilerOptions, experimentalDecorators, importHelpers (+10 more)

### Community 13 - "errorMessage"
Cohesion: 0.06
Nodes (11): errorMessage(), InvoicePayment, PortfolioInvoice, ClientsPage, orNull(), orNull(), PortfolioPage, RolesPage (+3 more)

### Community 14 - "home-page.ts"
Cohesion: 0.06
Nodes (27): API_URL, currentMonthIso(), monthLabel(), MONTHS, pad(), todayIso(), Alerts, ClientTotal (+19 more)

### Community 15 - "Arquitectura documentada"
Cohesion: 0.29
Nodes (4): How to run (DB, JWT key, API, front), Pending work, Permissions: authGuard, roleGuard, 15-min token, PanelWeb Angular CLI README

### Community 16 - "tsconfig.app"
Cohesion: 0.29
Nodes (6): compilerOptions, types, exclude, extends, include, ./tsconfig.json

### Community 17 - "tsconfig.spec"
Cohesion: 0.33
Nodes (5): compilerOptions, types, extends, include, ./tsconfig.json

### Community 18 - "AuthStore"
Cohesion: 0.09
Nodes (11): AuthStore, SESSION_NOTICES, StoredSession, ChangePasswordInput, LoginInput, LoginResult, Permissions, RefreshResult (+3 more)

### Community 27 - "expenses-page.ts"
Cohesion: 0.20
Nodes (6): Expense, EXPENSE_CATEGORIES, ExpenseInput, ExpensesPage, orNull(), ExpenseApi

### Community 30 - "app.routes.ts"
Cohesion: 0.29
Nodes (5): @angular/router, authGuard(), pageGuard(), Shell, NotFoundPage

### Community 31 - "DialogService"
Cohesion: 0.24
Nodes (3): DialogRequest, DialogService, OpenDialog

### Community 32 - "shell.ts"
Cohesion: 0.33
Nodes (5): MENU, MenuItem, Sidebar, Icon, IconName

### Community 33 - "app.config.ts"
Cohesion: 0.31
Nodes (4): App, appConfig, routes, authInterceptor()

### Community 34 - "payables-page.ts"
Cohesion: 0.13
Nodes (9): AccountPayable, AccountPayableInput, PAYABLE_STATE_LABELS, PayableState, PayableStatus, ORDER, orNull(), PayablesPage (+1 more)

### Community 38 - "route /inicio"
Cohesion: 0.67
Nodes (3): route /inicio, shell template, not-found-page template

## Knowledge Gaps
- **16 isolated node(s):** `./tsconfig.json`, `./tsconfig.json`, `Permissions: authGuard, roleGuard, 15-min token`, `Pending work`, `PanelWeb Angular CLI README` (+11 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 219 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **15 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `errorMessage()` connect `errorMessage` to `auth.store.ts`, `Registros de la volqueta`, `billing-statements-page.ts`, `payables-page.ts`, `@angular/core`, `@angular/common`, `BillingStatementsPage`, `Truck`, `TripsPage`, `Usuarios`, `home-page.ts`, `AuthStore`, `expenses-page.ts`?**
  _High betweenness centrality (0.190) - this node is a cross-community bridge._
- **What connects `./tsconfig.json`, `./tsconfig.json`, `Permissions: authGuard, roleGuard, 15-min token` to the rest of the system?**
  _16 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Registros de la volqueta` be split into smaller, more focused modules?**
  _Cohesion score 0.06948051948051948 - nodes in this community are weakly interconnected._
- **Why does `@angular/core` connect `@angular/core` to `shell.ts`, `app.config.ts`, `billing-statements-page.ts`, `package.json y dependencias`, `payables-page.ts`, `Registros de la volqueta`, `@angular/common`, `auth.store.ts`, `SessionWarning`, `Usuarios`, `home-page.ts`, `AuthStore`, `expenses-page.ts`, `app.routes.ts`, `DialogService`?**
  _High betweenness centrality (0.151) - this node is a cross-community bridge._
- **Should `billing-statements-page.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.06018518518518518 - nodes in this community are weakly interconnected._
- **Why does `AuthStore` connect `AuthStore` to `shell.ts`, `app.config.ts`, `SessionWarning`, `@angular/common`, `home-page.ts`, `app.routes.ts`?**
  _High betweenness centrality (0.041) - this node is a cross-community bridge._
- **Should `package.json y dependencias` be split into smaller, more focused modules?**
  _Cohesion score 0.07308377896613191 - nodes in this community are weakly interconnected._