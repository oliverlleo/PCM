// src/services/eventService.ts
import { db } from '../firebaseConfig';
import { collection, addDoc, getDocs, query, orderBy } from 'firebase/firestore';
import type { EventRecord } from '../types';

const EVENT_COLLECTION = 'events';

export const getEvents = async (): Promise<EventRecord[]> => {
    try {
        const q = query(collection(db, EVENT_COLLECTION), orderBy('startDate', 'desc'));
        const snap = await getDocs(q);
        return snap.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                startDate: data.startDate?.toDate ? data.startDate.toDate() : new Date(data.startDate),
                endDate: data.endDate?.toDate ? data.endDate.toDate() : (data.endDate ? new Date(data.endDate) : undefined),
            } as EventRecord;
        });
    } catch (e) {
        console.error(e);
        return [];
    }
};

export const addEvent = async (event: Omit<EventRecord, 'id' | 'downtime' | 'status'>, assetInstallationDate: Date) => {
    // Validations (SRS 3.3.2)
    if (event.startDate < assetInstallationDate) {
        throw new Error("Data de início anterior à instalação do ativo.");
    }
    if (event.endDate && event.endDate <= event.startDate) {
        throw new Error("Data final deve ser posterior à data inicial.");
    }
    if (event.partsCost == null) { // Simple check, TS covers type but runtime needs check
        throw new Error("Custo de peças obrigatório.");
    }

    // Downtime Calculation (SRS 2.9 - Logic replicated in Frontend for UX, but Cloud Function should enforce)
    let downtime = 0;
    if (event.endDate) {
        const diffMs = event.endDate.getTime() - event.startDate.getTime();
        downtime = diffMs / (1000 * 60 * 60); // Hours
    }

    return await addDoc(collection(db, EVENT_COLLECTION), {
        ...event,
        downtime,
        status: event.endDate ? 'FECHADO' : 'ABERTO'
    });
};
