// functions/index.js
// Cloud Functions for Firebase
// These functions run on the server side to ensure data consistency and perform logic
// that shouldn't be trusted to the client.

const functions = require('firebase-functions');
const admin = require('firebase-admin');
admin.initializeApp();
const db = admin.firestore();

// SRS 2.9: Trigger to Calculate Downtime automatically
exports.calculateDowntime = functions.firestore
    .document('events/{eventId}')
    .onWrite(async (change, context) => {
        const newData = change.after.data();
        const oldData = change.before.data();

        // If deleted, ignore
        if (!newData) return null;

        // Check if dates changed to avoid infinite loop
        const startChanged = !oldData || newData.startDate.toDate().getTime() !== oldData.startDate.toDate().getTime();
        const endChanged = !oldData || (newData.endDate && (!oldData.endDate || newData.endDate.toDate().getTime() !== oldData.endDate.toDate().getTime()));

        if (startChanged || endChanged) {
            if (newData.endDate) {
                const start = newData.startDate.toDate();
                const end = newData.endDate.toDate();

                // Calculate hours
                const diffMs = end.getTime() - start.getTime();
                const downtime = diffMs / (1000 * 60 * 60);

                // Update the document with calculated downtime
                // Note: This triggers onWrite again, but the checks above prevent infinite loop
                return change.after.ref.update({ downtime: downtime });
            }
        }
        return null;
    });

// SRS 2.8: Audit Log (Security Log)
// Trigger to log changes in FMEA risks or sensitive data
exports.auditFMEAChanges = functions.firestore
    .document('fmea_master/{fmeaId}')
    .onUpdate(async (change, context) => {
        const newData = change.after.data();
        const oldData = change.before.data();

        // Check for NPR change
        if (newData.npr !== oldData.npr) {
            await db.collection('audit_log').add({
                collection: 'fmea_master',
                recordId: context.params.fmeaId,
                field: 'npr',
                oldValue: oldData.npr,
                newValue: newData.npr,
                user: newData.revisedBy || 'SYSTEM', // In real app, get from context if Callable, or store userId in doc
                timestamp: admin.firestore.FieldValue.serverTimestamp()
            });
        }
    });

// SRS 5.2: Financial Algorithm (Optional: Aggregation Trigger)
// Could be used to update a 'total_cost' field on the Asset document for fast querying
exports.aggregateAssetCost = functions.firestore
    .document('events/{eventId}')
    .onWrite(async (change, context) => {
        // Retrieve assetId
        const data = change.after.data() || change.before.data();
        const assetId = data.assetId;

        // Re-calculate total cost for this asset
        const eventsSnapshot = await db.collection('events').where('assetId', '==', assetId).get();
        let totalCost = 0;
        eventsSnapshot.forEach(doc => {
            const ev = doc.data();
            totalCost += (ev.partsCost || 0) + (ev.laborCost || 0);
        });

        // Update Asset stats (Denormalization for performance)
        await db.collection('assets').doc(assetId).update({
            totalMaintenanceCost: totalCost,
            lastUpdated: admin.firestore.FieldValue.serverTimestamp()
        });
    });
