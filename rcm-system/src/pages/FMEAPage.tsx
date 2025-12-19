import React, { useState, useEffect } from 'react';
import {
    Box, Typography, Paper, FormControl, InputLabel, Select, MenuItem,
    Button, Table, TableHead, TableRow, TableCell, TableBody, Slider, Chip, TableContainer
} from '@mui/material';
import { getAssets } from '../services/assetService';
import { getComponentsByAsset, addFMEARecord, getFMEARecords } from '../services/fmeaService';
import { getFailureModes } from '../services/libraryService';
import type { Asset, Component, FMEARecord, FailureModeLibrary } from '../types';

export default function FMEAPage() {
    // Selection State
    const [assets, setAssets] = useState<Asset[]>([]);
    const [selectedAsset, setSelectedAsset] = useState<string>('');
    const [components, setComponents] = useState<Component[]>([]);
    const [selectedComponent, setSelectedComponent] = useState<string>('');
    const [fmeaRecords, setFmeaRecords] = useState<FMEARecord[]>([]);
    const [libraryModes, setLibraryModes] = useState<FailureModeLibrary[]>([]);

    // Form State
    const [selectedMode, setSelectedMode] = useState<string>('');
    const [riskS, setRiskS] = useState<number>(1);
    const [riskO, setRiskO] = useState<number>(1);
    const [riskD, setRiskD] = useState<number>(1);

    useEffect(() => {
        loadAssets();
        loadLibrary();
    }, []);

    const loadAssets = async () => {
        const data = await getAssets();
        // Fallback for UI testing if empty
        if (data.length === 0) {
            setAssets([{ id: '1', tag: 'TR-01', name: 'Demo Asset' } as Asset]);
        } else {
            setAssets(data);
        }
    };

    const loadLibrary = async () => {
        const data = await getFailureModes();
        if (data.length === 0) {
            setLibraryModes([
                { id: 'm1', description: 'Desgaste Prematuro', category: 'MECANICA' } as FailureModeLibrary,
                { id: 'm2', description: 'Curto Circuito', category: 'ELETRICA' } as FailureModeLibrary
            ]);
        } else {
            setLibraryModes(data);
        }
    };

    const handleAssetChange = async (assetId: string) => {
        setSelectedAsset(assetId);
        setSelectedComponent('');
        setFmeaRecords([]);
        // Fetch components
        const comps = await getComponentsByAsset(assetId);
        // Mock components if empty for demo
        if (comps.length === 0) {
             setComponents([{ id: 'c1', assetId, name: 'Motor Principal', isCritical: true, isActive: true }]);
        } else {
            setComponents(comps);
        }
    };

    const handleComponentChange = async (compId: string) => {
        setSelectedComponent(compId);
        // Fetch FMEA
        const recs = await getFMEARecords(compId);
        setFmeaRecords(recs);
    };

    const calculateNPR = () => riskS * riskO * riskD;
    const npr = calculateNPR();

    const handleAddFMEA = async () => {
        if (!selectedComponent || !selectedMode) return;
        try {
            await addFMEARecord({
                componentId: selectedComponent,
                modeId: selectedMode,
                modeDescription: libraryModes.find(m => m.id === selectedMode)?.description,
                s: riskS,
                o: riskO,
                d: riskD,
                revisedBy: 'Admin'
            });
            // Reload
            handleComponentChange(selectedComponent);
            // Reset form
            setRiskS(1); setRiskO(1); setRiskD(1); setSelectedMode('');
        } catch (e: any) {
            alert(e.message);
        }
    };

    return (
        <Box>
            <Typography variant="h4" gutterBottom>FMEA Builder</Typography>

            <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} gap={3}>
                <Box flexBasis={{ xs: '100%', md: '33%' }}>
                    <Paper sx={{ p: 2 }}>
                        <Typography variant="h6">Seleção de Contexto</Typography>
                        <FormControl fullWidth margin="normal">
                            <InputLabel>Ativo</InputLabel>
                            <Select value={selectedAsset} label="Ativo" onChange={(e) => handleAssetChange(e.target.value)}>
                                {assets.map(a => <MenuItem key={a.id} value={a.id}>{a.tag} - {a.name}</MenuItem>)}
                            </Select>
                        </FormControl>
                        <FormControl fullWidth margin="normal" disabled={!selectedAsset}>
                            <InputLabel>Componente</InputLabel>
                            <Select value={selectedComponent} label="Componente" onChange={(e) => handleComponentChange(e.target.value)}>
                                {components.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                            </Select>
                        </FormControl>
                    </Paper>

                    {selectedComponent && (
                         <Paper sx={{ p: 2, mt: 2 }}>
                            <Typography variant="h6">Adicionar Modo de Falha</Typography>
                            <FormControl fullWidth margin="normal">
                                <InputLabel>Modo de Falha (Biblioteca)</InputLabel>
                                <Select value={selectedMode} label="Modo de Falha" onChange={(e) => setSelectedMode(e.target.value)}>
                                    {libraryModes.map(m => <MenuItem key={m.id} value={m.id}>{m.description} ({m.category})</MenuItem>)}
                                </Select>
                            </FormControl>

                            <Typography gutterBottom>Severidade (S): {riskS}</Typography>
                            <Slider value={riskS} min={1} max={10} step={1} onChange={(_, v) => setRiskS(v as number)} marks />

                            <Typography gutterBottom>Ocorrência (O): {riskO}</Typography>
                            <Slider value={riskO} min={1} max={10} step={1} onChange={(_, v) => setRiskO(v as number)} marks />

                            <Typography gutterBottom>Detecção (D): {riskD}</Typography>
                            <Slider value={riskD} min={1} max={10} step={1} onChange={(_, v) => setRiskD(v as number)} marks />

                            <Box sx={{ mt: 2, p: 2, bgcolor: npr >= 125 ? '#ffebee' : '#e8f5e9', borderRadius: 1 }}>
                                <Typography variant="h6" align="center">NPR Calculado: {npr}</Typography>
                            </Box>

                            <Button variant="contained" fullWidth sx={{ mt: 2 }} onClick={handleAddFMEA}>
                                Vincular Risco
                            </Button>
                         </Paper>
                    )}
                </Box>

                <Box flexBasis={{ xs: '100%', md: '66%' }}>
                    <Paper sx={{ p: 2 }}>
                        <Typography variant="h6">Matriz de Risco (FMEA)</Typography>
                        <TableContainer>
                            <Table>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Modo de Falha</TableCell>
                                        <TableCell>S</TableCell>
                                        <TableCell>O</TableCell>
                                        <TableCell>D</TableCell>
                                        <TableCell>NPR</TableCell>
                                        <TableCell>Classificação</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {fmeaRecords.length === 0 ? (
                                        <TableRow><TableCell colSpan={6} align="center">Nenhum registro encontrado</TableCell></TableRow>
                                    ) : (
                                        fmeaRecords.map(rec => (
                                            <TableRow
                                                key={rec.id}
                                                sx={{ backgroundColor: rec.npr >= 125 ? '#FFEBEE' : 'inherit' }} // SRS 4.2 Highlighting
                                            >
                                                <TableCell>{rec.modeDescription || 'N/A'}</TableCell>
                                                <TableCell>{rec.s}</TableCell>
                                                <TableCell>{rec.o}</TableCell>
                                                <TableCell>{rec.d}</TableCell>
                                                <TableCell><b>{rec.npr}</b></TableCell>
                                                <TableCell>
                                                    {rec.npr >= 125 ?
                                                        <Chip label="CRÍTICO" color="error" size="small"/> :
                                                        <Chip label="ACEITÁVEL" color="success" size="small"/>
                                                    }
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Paper>
                </Box>
            </Box>
        </Box>
    );
}
