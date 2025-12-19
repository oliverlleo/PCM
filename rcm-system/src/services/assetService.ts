// src/services/assetService.ts
import { db } from '../firebaseConfig';
import { collection, addDoc, getDocs, query, orderBy, serverTimestamp } from 'firebase/firestore';
import type { Asset } from '../types';

const COLLECTION_NAME = 'assets';

export const getAssets = async (): Promise<Asset[]> => {
  try {
    const q = query(collection(db, COLLECTION_NAME), orderBy('tag'));
    const snapshot = await getDocs(q);
    // Handle date conversion from Timestamp
    return snapshot.docs.map(doc => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            installationDate: data.installationDate?.toDate ? data.installationDate.toDate() : new Date(data.installationDate),
            createdAt: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
            updatedAt: data.updatedAt?.toDate ? data.updatedAt.toDate() : new Date(),
        } as Asset;
    });
  } catch (error) {
    console.error("Error fetching assets:", error);
    return [];
  }
};

export const addAsset = async (asset: Omit<Asset, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> => {
  // Validation (SRS 3.1.1 & 6.1)
  if (asset.installationDate > new Date()) {
    throw new Error("A data de instalação não pode ser posterior à data atual.");
  }

  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      ...asset,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    return docRef.id;
  } catch (error) {
    console.error("Error adding asset:", error);
    throw error;
  }
};
