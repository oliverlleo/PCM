# RCM-System (SRS v14.0) - YOUWARE Guide

This project is an Integrated Reliability Management and PCM System (RCM-System) built with React and Supabase, following the SRS v14.0 "Full Verbose" specification.

## Project Architecture

### Tech Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS.
- **Backend**: Supabase (PostgreSQL).
- **State Management**: React Context (Auth) / Local State.
- **Charts**: Recharts.
- **Icons**: Lucide React.
- **Reports**: jsPDF, autoTable.
- **Import**: PapaParse.

### Database Schema (Supabase)
The system follows a strict hierarchy with `tb_` prefix. **All columns are lowercase** in the database (e.g., `tag_sistema`, `nome_ativo`).

1.  **tb_biblioteca_modos** (Level 0): Global Library of Failure Modes.
2.  **tb_ativos** (Level 1): Assets (`tag_sistema`, `nome_ativo`, `data_instalacao`, `cost`).
3.  **tb_componentes** (Level 2): Components (Linked to Asset).
4.  **tb_fmea_master** (Level 3): FMEA (`severidade_s`, `ocorrencia_o`, `deteccao_d`, `npr_calculado`). Linked to Component & Library.
5.  **tb_eventos** (Level 4): Events (Failures, PMs). Linked to FMEA. Has `status_evento`.
6.  **tb_rca_analysis** (Level 5): Root Cause Analysis (5 Whys, Ishikawa). Linked to Event.
7.  **tb_planos_acao** (Level 6): Action Plans (PDCA). Linked to RCA or FMEA.
8.  **tb_audit_log**: Audit Trail (Populated by Triggers).

**Key Business Rules (Enforced by DB Triggers & UI):**
- **Blind Node**: Events must be linked to an existing FMEA.
- **Birth Constraint**: Event Date >= Asset Install Date (Trigger `trg_check_birth`).
- **Soft Delete**: `is_active` flag for Components.
- **RCA Trigger**: If Downtime > 4h OR NPR > 150, RCA is mandatory.
- **NPR Calculation**: `S * O * D` (Stored generated column).
- **Audit Trail**: Triggers on INSERT/UPDATE/DELETE log changes to `tb_audit_log`.

### Key Directories
- `src/pages/`: Main application screens.
  - `AssetsPage`, `AssetDetailPage`: Asset & FMEA Management.
  - `OperationalPage`: Downtime Register.
  - `DashboardPage`: BI (Pareto, Weibull, Availability, Heatmap).
  - `RCAPage`: Root Cause Analysis.
  - `ActionPlansPage`: PDCA Management.
  - `LibraryPage`: Global Mode Library.
  - `AuditPage`: Audit Log Viewer.
  - `ReportsPage`: PDF Export.
- `src/services/`: Business Logic.
  - `reliabilityService.ts`: Weibull, Pareto, Heatmap.
  - `importService.ts`: CSV Parsing.
  - `reportService.ts`: PDF Generation.
- `src/contexts/`:
  - `AuthContext.tsx`: RBAC (Role Based Access Control).

## Development

### Setup
1.  Install dependencies: `npm install`
2.  Environment Variables:
    - `VITE_SUPABASE_URL`: Your Supabase Project URL.
    - `VITE_SUPABASE_ANON_KEY`: Your Supabase Anon Key.

### Commands
- **Dev Server**: `npm run dev`
- **Build**: `npm run build`
- **Lint**: `npm run lint` (if configured)

### Deployment
- Build the project (`npm run build`).
- Deploy the `dist/` folder to any static host.
- Ensure Supabase URL/Key are set in the production environment variables.

## Common Issues
- **Column Case Sensitivity**: The database uses **lowercase** column names. Ensure all frontend code uses lowercase keys (e.g., `ativo.tag_sistema`, not `ativo.TAG_SISTEMA`) when accessing data returned by Supabase.
- **Foreign Key Relationships**: When querying with Supabase, ensure to use the correct table names or aliases if the frontend expects singular names (e.g., `tb_fmea_master!inner(...)`).
- **Triggers**: Logic for validation (Dates, Downtime calc) is in Postgres Triggers.
