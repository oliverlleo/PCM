// src/types/index.ts

// Enum for Failure Categories (from SRS 2.1)
export type FailureCategory =
  | 'MECANICA'
  | 'ELETRICA'
  | 'HIDRAULICA'
  | 'PNEUMATICA'
  | 'INSTRUMENTACAO'
  | 'CIVIL'
  | 'SOFTWARE'
  | 'OPERACIONAL';

// Enum for Asset Status (from SRS 2.2)
export type AssetStatus = 'OPERACIONAL' | 'FALHA' | 'MANUTENCAO' | 'DESATIVADO';

// Enum for Event Type (from SRS 2.5)
export type EventType = 'FALHA_FUNCIONAL' | 'FALHA_POTENCIAL' | 'PREVENTIVA' | 'MELHORIA';

// --- Interfaces adapted for Firestore ---

// Collection: library_modes
export interface FailureModeLibrary {
  id?: string; // Firestore Doc ID
  description: string;
  category: FailureCategory;
  createdBy: string;
  createdAt: Date; // Timestamp in Firestore
}

// Collection: assets
export interface Asset {
  id?: string;
  tag: string;
  name: string;
  installationDate: Date;
  costCenter: string;
  area: string;
  costPerHour: number;
  status: AssetStatus;
  hoursPerDay: number; // 1-24
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

// Collection: components (or subcollection of assets)
// Decision: Subcollection of 'assets' makes sense for strict hierarchy, but Root collection with assetId allows easier querying for "All Components" views.
// Given SRS 2.3 has 'ID_ATIVO', we'll use a Root collection 'components' to act like SQL table for flexibility in querying stats.
export interface Component {
  id?: string;
  assetId: string;
  name: string;
  isCritical: boolean;
  isActive: boolean;
}

// Collection: fmea_master
export interface FMEARecord {
  id?: string;
  componentId: string;
  modeId: string; // Refers to FailureModeLibrary.id
  modeDescription?: string; // Denormalized for easier display (NoSQL best practice)
  s: number; // 1-10
  o: number; // 1-10
  d: number; // 1-10
  npr: number; // Calculated S*O*D
  revisionDate: Date;
  revisedBy: string;
}

// Collection: events
export interface EventRecord {
  id?: string;
  fmeaId: string; // Required FK
  assetId: string; // Denormalized for querying
  componentId: string; // Denormalized
  startDate: Date;
  endDate?: Date;
  downtime?: number; // Calculated hours
  partsCost: number;
  laborCost: number;
  totalLaborHours: number;
  type: EventType;
  isOutlier: boolean;
  observations: string;
  status: 'ABERTO' | 'FECHADO';
}

// Collection: rca_analysis
export interface RCAAnalysis {
  id?: string;
  eventId: string;
  methodology: '5_PORQUES' | 'ISHIKAWA';
  analysisData: Record<string, any>; // JSON content
  rootCauseText: string;
  validatedBy?: string;
  analysisDate: Date;
}

// Collection: audit_log
export interface AuditLog {
  id?: string;
  collection: string;
  recordId: string;
  field: string;
  oldValue: any;
  newValue: any;
  user: string;
  timestamp: Date;
}
