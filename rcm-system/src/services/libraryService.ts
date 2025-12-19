// src/services/libraryService.ts
import { db } from '../firebaseConfig';
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp } from 'firebase/firestore';
import type { FailureModeLibrary } from '../types';

const COLLECTION_NAME = 'library_modes';

export const getFailureModes = async (): Promise<FailureModeLibrary[]> => {
  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy('description'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as FailureModeLibrary));
  } catch (error) {
    console.error("Error fetching library modes:", error);
    // Return empty array or throw depending on need. For mock/empty DB, empty array is fine.
    return [];
  }
};

export const addFailureMode = async (mode: Omit<FailureModeLibrary, 'id' | 'createdAt'>): Promise<string> => {
  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      ...mode,
      createdAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding failure mode:", error);
    throw error;
  }
};
