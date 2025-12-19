// src/utils/weibull.ts
// SRS 5.1: Weibull Algorithm Logic
// This logic runs on client-side for the demo, but in production with massive data,
// this function would be inside a Cloud Function that aggregates the data.

import type { EventRecord } from "../types";

interface WeibullResult {
    beta: number; // Slope
    eta: number;  // Characteristic Life
    rSquared: number; // Fit quality
    plotPoints: { x: number; y: number }[]; // For chart
}

export function calculateWeibull(events: EventRecord[], installationDate: Date): WeibullResult | null {
    // 1. Filter: Valid Functional Failures (not outliers)
    const failures = events
        .filter(e => e.type === 'FALHA_FUNCIONAL' && !e.isOutlier)
        .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

    // SRS 5.1 Check Sample
    if (failures.length < 3) return null;

    // 2. Calculate TBF (Time Between Failures)
    let tbfs: number[] = [];
    let lastDate = installationDate;

    failures.forEach(f => {
        const diffMs = f.startDate.getTime() - lastDate.getTime();
        const diffHours = diffMs / (1000 * 60 * 60);
        if (diffHours > 0) tbfs.push(diffHours);
        lastDate = f.startDate;
    });

    // Sort TBFs asc for Ranking
    tbfs.sort((a, b) => a - b);

    // 3. Median Ranks (Benard's Approx)
    const points: { x: number; y: number }[] = [];
    const N = tbfs.length;

    for (let i = 0; i < N; i++) {
        const rank = i + 1;
        const medianRank = (rank - 0.3) / (N + 0.4);

        // Linearization:
        // X = ln(t)
        // Y = ln(-ln(1 - F(t))) where F(t) is medianRank
        const x = Math.log(tbfs[i]);
        const y = Math.log(-Math.log(1 - medianRank));

        if (isFinite(x) && isFinite(y)) {
            points.push({ x, y });
        }
    }

    // 4. Linear Regression (Least Squares)
    // y = mx + c -> Beta is m, Eta is exp(-c/m)
    let sumX = 0, sumY = 0, sumXY = 0, sumXX = 0;
    const nPoints = points.length;

    points.forEach(p => {
        sumX += p.x;
        sumY += p.y;
        sumXY += p.x * p.y;
        sumXX += p.x * p.x;
    });

    const beta = (nPoints * sumXY - sumX * sumY) / (nPoints * sumXX - sumX * sumX);
    const intercept = (sumY - beta * sumX) / nPoints;
    const eta = Math.exp(-intercept / beta);

    return {
        beta,
        eta,
        rSquared: 0, // Placeholder
        plotPoints: points
    };
}
