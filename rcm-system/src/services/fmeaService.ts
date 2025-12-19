// src/services/fmeaService.ts
import { db } from '../firebaseConfig';
import { collection, addDoc, getDocs, query, where } from 'firebase/firestore';
import type { Component, FMEARecord } from '../types';

const COMPONENT_COLLECTION = 'components';
const FMEA_COLLECTION = 'fmea_master';

export const getComponentsByAsset = async (assetId: string): Promise<Component[]> => {
  const q = query(collection(db, COMPONENT_COLLECTION), where("assetId", "==", assetId));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as Component));
};

export const addComponent = async (comp: Omit<Component, 'id'>) => {
    return await addDoc(collection(db, COMPONENT_COLLECTION), comp);
};

export const getFMEARecords = async (componentId: string): Promise<FMEARecord[]> => {
  const q = query(collection(db, FMEA_COLLECTION), where("componentId", "==", componentId));
  const snap = await getDocs(q);
  return snap.docs.map(d => ({ id: d.id, ...d.data() } as FMEARecord));
};

export const addFMEARecord = async (record: Omit<FMEARecord, 'id' | 'npr' | 'revisionDate'>) => {
  // Logic from SRS 3.2.1: Check duplicate (Component + Mode)
  // Firestore doesn't support multi-field unique constraint natively without compound ID or rules.
  // We will query to check.
  const q = query(
      collection(db, FMEA_COLLECTION),
      where("componentId", "==", record.componentId),
      where("modeId", "==", record.modeId)
  );
  const existing = await getDocs(q);
  if (!existing.empty) {
      throw new Error("Este modo de falha já está cadastrado para este componente.");
  }

  const npr = record.s * record.o * record.d;

  return await addDoc(collection(db, FMEA_COLLECTION), {
      ...record,
      npr,
      revisionDate: new Date()
  });
};
