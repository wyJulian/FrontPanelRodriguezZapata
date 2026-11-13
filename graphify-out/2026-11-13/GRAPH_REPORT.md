# Graph Report - PanelRodriguezZapataFront  (2026-11-13)

## Corpus Check
- 87 files · ~28,213 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 37 file(s) not represented in the graph (top: .css 34, (none) 3)
- WARNING: 37 of 159 files seen (23%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 781 nodes · 1782 edges · 42 communities (24 shown, 18 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.81)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- auth.store.ts
- Registros de la volqueta
- @angular/core
- package.json y dependencias
- page-catalog-page.ts
- angular.json (proyecto)
- expenses-page.ts
- BillingStatementsPage
- Configuración de build y serve
- expenses-page.ts
- TripsPage
- Usuarios
- tsconfig (compilador)
- errorMessage
- @angular/core
- Arquitectura documentada
- tsconfig.app
- tsconfig.spec
- HomePage
- Ruta /registro
- Ambientes (environment)
- Plantilla app
- Plantilla confirm-button
- Plantilla icon
- Plantilla page-header
- index.html
- ToastService
- sidebar.ts
- SearchPalette
- DialogService
- Shell
- ResultsPage
- AlertsPanel
- SessionWarning
- AuthStore
- panel-web
- DialogHost
- options
- development

## God Nodes (most connected - your core abstractions)
1. `errorMessage()` - 86 edges
2. `@angular/core` - 60 edges
3. `CrudApi` - 39 edges
4. `ToastService` - 32 edges
5. `rxjs` - 32 edges
6. `PageHeader` - 31 edges
7. `@angular/common` - 28 edges
8. `AuthStore` - 26 edges
9. `BillingStatementsPage` - 25 edges
10. `ConfirmButton` - 22 edges

## Surprising Connections (you probably didn't know these)
- `not-found-page template` --references--> `PageHeader`  [EXTRACTED]
  src/app/pages/not-found/not-found-page.html → src/app/shared/ui/page-header/page-header.ts
- `truck-sheet-page template` --references--> `PageHeader`  [EXTRACTED]
  src/app/pages/truck-sheet/truck-sheet-page.html → src/app/shared/ui/page-header/page-header.ts
- `truck-sheet-page template` --references--> `RecordSection`  [EXTRACTED]
  src/app/pages/truck-sheet/truck-sheet-page.html → src/app/shared/ui/record-section/record-section.ts
- `clients-page template` --references--> `ConfirmButton`  [EXTRACTED]
  src/app/pages/clients/clients-page.html → src/app/shared/ui/confirm-button/confirm-button.ts
- `expenses-page template` --references--> `ConfirmButton`  [EXTRACTED]
  src/app/pages/expenses/expenses-page.html → src/app/shared/ui/confirm-button/confirm-button.ts

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **CRUD page templates sharing PageHeader and ConfirmButton** — src_app_pages_clients_clients_page_template, src_app_pages_expenses_expenses_page_template, src_app_pages_payables_payables_page_template, src_app_pages_trips_trips_page_template, src_app_pages_trucks_trucks_page_template, src_app_pages_worksites_worksites_page_template, src_app_shared_ui_page_header_page_header_pageheader, src_app_shared_ui_confirm_button_confirm_button_confirmbutton [INFERRED 0.85]

## Communities (42 total, 18 thin omitted)

### Community 0 - "auth.store.ts"
Cohesion: 0.10
Nodes (13): ChangePasswordInput, LoginInput, LoginResult, Permissions, RefreshResult, CreateUserInput, SessionUser, UpdateUserInput (+5 more)

### Community 1 - "Registros de la volqueta"
Cohesion: 0.07
Nodes (33): Audit, DOCUMENT_NAMES, DocumentExpiration, DocumentExpirationInput, Incident, IncidentInput, Maintenance, MAINTENANCE_TYPE_LABELS (+25 more)

### Community 2 - "@angular/core"
Cohesion: 0.06
Nodes (44): @angular/forms, ComposeInput, ComposeTripInput, Invoice, InvoicePaymentInput, IssueInvoiceInput, Portfolio, PORTFOLIO_STATE_LABELS (+36 more)

### Community 3 - "package.json y dependencias"
Cohesion: 0.06
Nodes (35): dependencies, @angular/common@^22.2.0, @angular/compiler@^22.2.0, @angular/core@^22.2.0, @angular/forms@^22.2.0, @angular/platform-browser@^22.2.0, @angular/router@^22.2.0, rxjs@~7.8.0 (+27 more)

### Community 4 - "page-catalog-page.ts"
Cohesion: 0.11
Nodes (9): Page, PageInput, Role, RoleInput, orNull(), PageCatalogPage, RolesPage, PageApi (+1 more)

### Community 5 - "angular.json (proyecto)"
Cohesion: 0.11
Nodes (18): schematics, skipTests, skipTests, style, skipTests, skipTests, skipTests, skipTests (+10 more)

### Community 6 - "expenses-page.ts"
Cohesion: 0.10
Nodes (12): currentMonthIso(), MONTHS, pad(), todayIso(), Expense, EXPENSE_CATEGORIES, ExpenseInput, CalendarPage (+4 more)

### Community 7 - "BillingStatementsPage"
Cohesion: 0.10
Nodes (8): fileNameFrom(), saveBlob(), showInNewTab(), BillingStatement, BillingStatementsPage, cents(), normalize(), orNull()

### Community 8 - "Configuración de build y serve"
Cohesion: 0.17
Nodes (13): build, serve, builder, configurations, defaultConfiguration, production, architect, budgets (+5 more)

### Community 9 - "expenses-page.ts"
Cohesion: 0.08
Nodes (18): AccountPayable, AccountPayableInput, PAYABLE_STATE_LABELS, PayableState, PayableStatus, Truck, TruckInput, ORDER (+10 more)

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
Nodes (12): errorMessage(), InvoicePayment, PortfolioInvoice, AccountPage, ClientsPage, orNull(), LoginPage, PayablesPage (+4 more)

### Community 14 - "@angular/core"
Cohesion: 0.05
Nodes (54): @angular/common, @angular/core, @angular/router, rxjs, routes, API_URL, authGuard(), pageGuard() (+46 more)

### Community 15 - "Arquitectura documentada"
Cohesion: 0.29
Nodes (4): How to run (DB, JWT key, API, front), Pending work, Permissions: authGuard, roleGuard, 15-min token, PanelWeb Angular CLI README

### Community 16 - "tsconfig.app"
Cohesion: 0.29
Nodes (6): compilerOptions, types, exclude, extends, include, ./tsconfig.json

### Community 17 - "tsconfig.spec"
Cohesion: 0.33
Nodes (5): compilerOptions, types, extends, include, ./tsconfig.json

### Community 26 - "ToastService"
Cohesion: 0.12
Nodes (7): ToastService, truck-sheet-page template, RecordSection, SectionBadge, SectionColumn, SectionField, SectionOption

### Community 27 - "sidebar.ts"
Cohesion: 0.24
Nodes (7): route /inicio, MenuItem, shell template, Sidebar, not-found-page template, Icon, IconName

### Community 31 - "DialogService"
Cohesion: 0.25
Nodes (3): DialogRequest, DialogService, OpenDialog

### Community 38 - "panel-web"
Cohesion: 0.15
Nodes (12): cli, analytics, packageManager, newProjectRoot, prefix, projectType, root, sourceRoot (+4 more)

### Community 40 - "options"
Cohesion: 0.33
Nodes (6): options, assets, browser, inlineStyleLanguage, styles, tsConfig

### Community 41 - "development"
Cohesion: 0.33
Nodes (6): development, buildTarget, extractLicenses, fileReplacements, optimization, sourceMap

## Knowledge Gaps
- **16 isolated node(s):** `./tsconfig.json`, `./tsconfig.json`, `Permissions: authGuard, roleGuard, 15-min token`, `Pending work`, `PanelWeb Angular CLI README` (+11 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 245 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `errorMessage()` connect `errorMessage` to `auth.store.ts`, `ResultsPage`, `@angular/core`, `Registros de la volqueta`, `page-catalog-page.ts`, `expenses-page.ts`, `BillingStatementsPage`, `expenses-page.ts`, `TripsPage`, `Usuarios`, `@angular/core`, `HomePage`, `ToastService`, `SearchPalette`?**
  _High betweenness centrality (0.198) - this node is a cross-community bridge._
- **What connects `./tsconfig.json`, `./tsconfig.json`, `Permissions: authGuard, roleGuard, 15-min token` to the rest of the system?**
  _16 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `auth.store.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09759759759759759 - nodes in this community are weakly interconnected._
- **Why does `@angular/core` connect `@angular/core` to `auth.store.ts`, `Registros de la volqueta`, `@angular/core`, `package.json y dependencias`, `page-catalog-page.ts`, `expenses-page.ts`, `expenses-page.ts`, `Usuarios`, `ToastService`, `sidebar.ts`, `DialogService`?**
  _High betweenness centrality (0.145) - this node is a cross-community bridge._
- **Should `Registros de la volqueta` be split into smaller, more focused modules?**
  _Cohesion score 0.07197763801537387 - nodes in this community are weakly interconnected._
- **Why does `rxjs` connect `@angular/core` to `auth.store.ts`, `Registros de la volqueta`, `@angular/core`, `package.json y dependencias`, `page-catalog-page.ts`, `expenses-page.ts`, `expenses-page.ts`, `Usuarios`?**
  _High betweenness centrality (0.049) - this node is a cross-community bridge._
- **Should `@angular/core` be split into smaller, more focused modules?**
  _Cohesion score 0.06296656929568321 - nodes in this community are weakly interconnected._