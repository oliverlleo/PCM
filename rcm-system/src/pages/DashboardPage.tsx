import { useEffect, useState } from 'react';
import {
    Box, Typography, Paper, Card, CardContent, CircularProgress,
    Table, TableBody, TableCell, TableHead, TableRow
} from '@mui/material';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { getEvents } from '../services/eventService';
import { getAssets } from '../services/assetService';
import { calculateWeibull } from '../utils/weibull';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

export default function DashboardPage() {
    const [loading, setLoading] = useState(true);
    const [kpis, setKpis] = useState({
        mtbf: 0,
        mttr: 0,
        availability: 0,
        totalCost: 0
    });
    const [paretoData, setParetoData] = useState<any>(null);
    const [betaAnalysis, setBetaAnalysis] = useState<{ assetName: string, beta: number, status: string }[]>([]);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        const events = await getEvents();
        const assets = await getAssets();

        // 1. KPI Calculation (Mock/Simple Logic)
        const totalDowntime = events.reduce((sum, e) => sum + (e.downtime || 0), 0);
        const failures = events.filter(e => e.type === 'FALHA_FUNCIONAL');
        const countFailures = failures.length || 1;

        // MTBF = (Total Time - Downtime) / Failures. (Simplified: Total Time estimated 30 days * 24h * assets)
        // In real app, Total Time is sum of asset operation time in the period.
        const totalAssetTime = assets.length * 30 * 24; // Mock 30 days window
        const mtbf = (totalAssetTime - totalDowntime) / countFailures;
        const mttr = totalDowntime / countFailures;
        const avail = ((totalAssetTime - totalDowntime) / totalAssetTime) * 100;
        const totalCost = events.reduce((sum, e) => sum + (e.partsCost + e.laborCost), 0);

        setKpis({ mtbf, mttr, availability: avail, totalCost });

        // 2. Pareto (Failures by Component) - SRS 3.4
        const failureCounts: Record<string, number> = {};
        events.forEach(e => {
            const label = e.componentId || 'Desconhecido';
            // Ideally we map ID to Name here.
            failureCounts[label] = (failureCounts[label] || 0) + 1;
        });

        // Prepare Chart Data
        const sortedLabels = Object.keys(failureCounts).sort((a, b) => failureCounts[b] - failureCounts[a]);
        setParetoData({
            labels: sortedLabels,
            datasets: [
                {
                    label: 'Número de Falhas',
                    data: sortedLabels.map(l => failureCounts[l]),
                    backgroundColor: 'rgba(53, 162, 235, 0.5)',
                }
            ]
        });

        // 3. Weibull Beta Analysis
        const betas: any[] = [];
        assets.forEach(asset => {
            const assetEvents = events.filter(e => e.assetId === asset.id);
            const result = calculateWeibull(assetEvents, asset.installationDate);
            if (result) {
                let status = 'Aleatório';
                if (result.beta < 1) status = 'Mortalidade Infantil (Prematura)';
                if (result.beta > 1.2) status = 'Desgaste (Fim de Vida)'; // Tolerance

                betas.push({
                    assetName: asset.name,
                    beta: result.beta.toFixed(2),
                    status
                });
            }
        });
        setBetaAnalysis(betas);

        setLoading(false);
    };

    if (loading) return <Box display="flex" justifyContent="center" mt={10}><CircularProgress /></Box>;

    return (
        <Box>
            <Typography variant="h4" gutterBottom>Dashboard de Confiabilidade</Typography>

            <Box display="flex" flexWrap="wrap" gap={3} mb={4}>
                <Box flexBasis={{ xs: '100%', sm: '48%', md: '23%' }}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>Disponibilidade Global</Typography>
                            <Typography variant="h4">{kpis.availability.toFixed(1)}%</Typography>
                        </CardContent>
                    </Card>
                </Box>
                <Box flexBasis={{ xs: '100%', sm: '48%', md: '23%' }}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>MTBF (Horas)</Typography>
                            <Typography variant="h4">{kpis.mtbf.toFixed(1)}</Typography>
                        </CardContent>
                    </Card>
                </Box>
                <Box flexBasis={{ xs: '100%', sm: '48%', md: '23%' }}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>MTTR (Horas)</Typography>
                            <Typography variant="h4">{kpis.mttr.toFixed(1)}</Typography>
                        </CardContent>
                    </Card>
                </Box>
                <Box flexBasis={{ xs: '100%', sm: '48%', md: '23%' }}>
                    <Card>
                        <CardContent>
                            <Typography color="textSecondary" gutterBottom>Custo Total (Mês)</Typography>
                            <Typography variant="h4">R$ {kpis.totalCost.toFixed(2)}</Typography>
                        </CardContent>
                    </Card>
                </Box>
            </Box>

            <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} gap={3}>
                <Box flexBasis={{ xs: '100%', md: '50%' }}>
                    <Paper sx={{ p: 2 }}>
                        <Typography variant="h6" gutterBottom>Pareto de Falhas (Bad Actors)</Typography>
                        {paretoData && <Bar options={{ responsive: true }} data={paretoData} />}
                        {(!paretoData || paretoData.labels.length === 0) && <Typography variant="body2">Sem dados suficientes.</Typography>}
                    </Paper>
                </Box>
                <Box flexBasis={{ xs: '100%', md: '50%' }}>
                    <Paper sx={{ p: 2 }}>
                        <Typography variant="h6" gutterBottom>Análise Weibull (Ativos Críticos)</Typography>
                        <Table size="small">
                            <TableHead>
                                <TableRow>
                                    <TableCell>Ativo</TableCell>
                                    <TableCell>Beta (β)</TableCell>
                                    <TableCell>Diagnóstico</TableCell>
                                </TableRow>
                            </TableHead>
                            <TableBody>
                                {betaAnalysis.map((row, idx) => (
                                    <TableRow key={idx}>
                                        <TableCell>{row.assetName}</TableCell>
                                        <TableCell>{row.beta}</TableCell>
                                        <TableCell>{row.status}</TableCell>
                                    </TableRow>
                                ))}
                                {betaAnalysis.length === 0 && <TableRow><TableCell colSpan={3}>Dados insuficientes (Mín 3 falhas)</TableCell></TableRow>}
                            </TableBody>
                        </Table>
                    </Paper>
                </Box>
            </Box>
        </Box>
    );
}
