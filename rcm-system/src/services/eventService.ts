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
    // --- ERRO 1: Validação de Nó Cego (Crítico) ---
    if (!event.fmeaId) {
        throw new Error("Violação de Regra (Nó Cego): É proibido salvar um evento sem um Modo de Falha (FMEA) vinculado.");
    }

    // --- ERRO 5: Trava Financeira ---
    // Costs must be explicitly numeric and non-negative.
    if (event.partsCost === undefined || event.partsCost === null || event.partsCost < 0) {
        throw new Error("Erro Financeiro: O Custo de Peças é obrigatório (pode ser 0, mas não vazio).");
    }
    if (event.laborCost === undefined || event.laborCost === null || event.laborCost < 0) {
        throw new Error("Erro Financeiro: O Custo de M.O. é obrigatório.");
    }

    // Validations (SRS 3.3.2)
    if (event.startDate < assetInstallationDate) {
        throw new Error("Erro Cronológico: Data de início anterior à instalação do ativo.");
    }
    if (event.endDate && event.endDate <= event.startDate) {
        throw new Error("Erro Cronológico: Data final deve ser posterior à data inicial.");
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
