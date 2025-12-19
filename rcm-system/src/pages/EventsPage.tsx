import { useState, useEffect } from 'react';
import {
    Box, Typography, Button, TextField, MenuItem, Paper, FormControl,
    InputLabel, Select, Table, TableHead, TableRow, TableCell, TableBody, Chip,
    Alert, Snackbar, TableContainer, Checkbox, FormControlLabel, Dialog, DialogTitle, DialogContent, DialogActions
} from '@mui/material';
import { getAssets } from '../services/assetService';
import { getComponentsByAsset, getFMEARecords } from '../services/fmeaService';
import { addEvent, getEvents } from '../services/eventService';
import type { Asset, Component, FMEARecord, EventRecord, EventType } from '../types';

export default function EventsPage() {
    // Selection Context
    const [assets, setAssets] = useState<Asset[]>([]);
    const [selectedAsset, setSelectedAsset] = useState<string>('');
    const [components, setComponents] = useState<Component[]>([]);
    const [selectedComponent, setSelectedComponent] = useState<string>('');
    const [fmeaOptions, setFmeaOptions] = useState<FMEARecord[]>([]);

    // Form
    const [form, setForm] = useState({
        fmeaId: '',
        startDate: '',
        startTime: '',
        endDate: '',
        endTime: '',
        type: 'FALHA_FUNCIONAL' as EventType,
        partsCost: 0,
        laborCost: 0,
        hhTotal: 0,
        isOutlier: false, // ERRO 4: Outlier Flag
        observations: ''
    });

    const [eventsList, setEventsList] = useState<EventRecord[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [rcaAlert, setRcaAlert] = useState(false); // ERRO 6: RCA Trigger

    useEffect(() => {
        loadAssets();
        loadHistory();
    }, []);

    const loadAssets = async () => {
        setAssets(await getAssets());
    };

    const loadHistory = async () => {
        setEventsList(await getEvents());
    };

    const handleAssetChange = async (id: string) => {
        setSelectedAsset(id);
        setSelectedComponent('');
        setFmeaOptions([]);
        setComponents(await getComponentsByAsset(id));
    };

    const handleComponentChange = async (id: string) => {
        setSelectedComponent(id);
        setForm({ ...form, fmeaId: '' });
        setFmeaOptions(await getFMEARecords(id));
    };

    const handleSubmit = async () => {
        setError(null);
        try {
            if (!selectedAsset || !selectedComponent || !form.fmeaId) {
                throw new Error("Selecione Ativo, Componente e Modo de Falha.");
            }

            const assetObj = assets.find(a => a.id === selectedAsset);
            if (!assetObj) throw new Error("Ativo inválido");

            const start = new Date(`${form.startDate}T${form.startTime}`);
            const end = form.endDate ? new Date(`${form.endDate}T${form.endTime}`) : undefined;

            if (isNaN(start.getTime())) throw new Error("Data de início inválida");

            // Calculate potential downtime for RCA check
            let calcDowntime = 0;
            if (end) {
                calcDowntime = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
            }

            // Fetch NPR for RCA check
            const selectedFmea = fmeaOptions.find(f => f.id === form.fmeaId);
            const currentNPR = selectedFmea ? selectedFmea.npr : 0;

            await addEvent({
                fmeaId: form.fmeaId,
                assetId: selectedAsset,
                componentId: selectedComponent,
                startDate: start,
                endDate: end,
                type: form.type,
                partsCost: Number(form.partsCost),
                laborCost: Number(form.laborCost),
                totalLaborHours: Number(form.hhTotal),
                isOutlier: form.isOutlier,
                observations: form.observations,
            }, assetObj.installationDate);

            setSuccess("Evento registrado com sucesso!");
            loadHistory();

            // --- ERRO 6: Gatilho de RCA ---
            // If Downtime > 4h OR NPR > 150
            if (calcDowntime > 4 || currentNPR > 150) {
                setRcaAlert(true);
            }

            // Reset crucial fields
            setForm({ ...form, observations: '', partsCost: 0, laborCost: 0, hhTotal: 0, fmeaId: '', isOutlier: false });
        } catch (e: any) {
            setError(e.message);
        }
    };

    return (
        <Box>
            <Typography variant="h4" gutterBottom>Registro de Eventos (Chão de Fábrica)</Typography>

            <Snackbar open={!!error} autoHideDuration={6000} onClose={() => setError(null)}>
                <Alert severity="error">{error}</Alert>
            </Snackbar>
            <Snackbar open={!!success} autoHideDuration={6000} onClose={() => setSuccess(null)}>
                <Alert severity="success">{success}</Alert>
            </Snackbar>

            {/* RCA Trigger Dialog */}
            <Dialog open={rcaAlert} onClose={() => setRcaAlert(false)}>
                <DialogTitle color="error">ATENÇÃO: Gatilho de RCA Ativado</DialogTitle>
                <DialogContent>
                    <Typography>
                        Este evento ultrapassou os limites de tolerância (Downtime &gt; 4h ou NPR &gt; 150).
                        É obrigatória a abertura de uma Análise de Causa Raiz (RCA).
                    </Typography>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setRcaAlert(false)} color="primary">Vou abrir depois</Button>
                    <Button variant="contained" color="error" onClick={() => { alert("Redirecionando para RCA Wizard..."); setRcaAlert(false); }}>
                        ABRIR RCA AGORA
                    </Button>
                </DialogActions>
            </Dialog>

            <Box display="flex" flexDirection={{ xs: 'column', md: 'row' }} gap={3}>
                <Box flexBasis={{ xs: '100%', md: '41.6%' }}>
                    <Paper sx={{ p: 2 }}>
                        <Typography variant="h6" gutterBottom>Lançar Novo Evento</Typography>

                        <FormControl fullWidth margin="dense">
                            <InputLabel>Ativo</InputLabel>
                            <Select value={selectedAsset} label="Ativo" onChange={(e) => handleAssetChange(e.target.value)}>
                                {assets.map(a => <MenuItem key={a.id} value={a.id}>{a.tag} - {a.name}</MenuItem>)}
                            </Select>
                        </FormControl>

                        <FormControl fullWidth margin="dense" disabled={!selectedAsset}>
                            <InputLabel>Componente</InputLabel>
                            <Select value={selectedComponent} label="Componente" onChange={(e) => handleComponentChange(e.target.value)}>
                                {components.map(c => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                            </Select>
                        </FormControl>

                        {/* SRS 3.3.1: Cascade Selection & Blind Node Rule */}
                        {selectedComponent && fmeaOptions.length === 0 && (
                             <Alert severity="warning" sx={{ mt: 1 }}>Não há FMEA cadastrado para este componente. (Nó Cego)</Alert>
                        )}

                        <FormControl fullWidth margin="dense" disabled={!selectedComponent || fmeaOptions.length === 0}>
                            <InputLabel>Modo de Falha (FMEA)</InputLabel>
                            <Select value={form.fmeaId} label="Modo de Falha (FMEA)" onChange={(e) => setForm({...form, fmeaId: e.target.value})}>
                                {fmeaOptions.map(f => <MenuItem key={f.id} value={f.id}>{f.modeDescription} (NPR: {f.npr})</MenuItem>)}
                            </Select>
                        </FormControl>

                        <Box display="flex" flexWrap="wrap" gap={2} mt={1}>
                            <Box flexBasis="48%">
                                <TextField type="date" label="Data Início" fullWidth InputLabelProps={{ shrink: true }} value={form.startDate} onChange={e => setForm({...form, startDate: e.target.value})} />
                            </Box>
                            <Box flexBasis="48%">
                                <TextField type="time" label="Hora Início" fullWidth InputLabelProps={{ shrink: true }} value={form.startTime} onChange={e => setForm({...form, startTime: e.target.value})} />
                            </Box>
                            <Box flexBasis="48%">
                                <TextField type="date" label="Data Fim" fullWidth InputLabelProps={{ shrink: true }} value={form.endDate} onChange={e => setForm({...form, endDate: e.target.value})} />
                            </Box>
                            <Box flexBasis="48%">
                                <TextField type="time" label="Hora Fim" fullWidth InputLabelProps={{ shrink: true }} value={form.endTime} onChange={e => setForm({...form, endTime: e.target.value})} />
                            </Box>
                        </Box>

                        <Box display="flex" flexWrap="wrap" gap={2} mt={1}>
                            <Box flexBasis="30%">
                                <TextField label="Custo Peças" type="number" fullWidth value={form.partsCost} onChange={e => setForm({...form, partsCost: Number(e.target.value)})} />
                            </Box>
                            <Box flexBasis="30%">
                                <TextField label="Custo M.O." type="number" fullWidth value={form.laborCost} onChange={e => setForm({...form, laborCost: Number(e.target.value)})} />
                            </Box>
                            <Box flexBasis="30%">
                                <TextField label="HH Total" type="number" fullWidth value={form.hhTotal} onChange={e => setForm({...form, hhTotal: Number(e.target.value)})} />
                            </Box>
                        </Box>

                        <FormControl fullWidth margin="normal">
                            <InputLabel>Tipo de Evento</InputLabel>
                            <Select value={form.type} label="Tipo de Evento" onChange={(e) => setForm({...form, type: e.target.value as EventType})}>
                                <MenuItem value="FALHA_FUNCIONAL">Falha Funcional</MenuItem>
                                <MenuItem value="FALHA_POTENCIAL">Falha Potencial</MenuItem>
                                <MenuItem value="PREVENTIVA">Preventiva</MenuItem>
                                <MenuItem value="MELHORIA">Melhoria</MenuItem>
                            </Select>
                        </FormControl>

                        {/* ERRO 4: Outlier Checkbox */}
                        <FormControlLabel
                            control={<Checkbox checked={form.isOutlier} onChange={e => setForm({...form, isOutlier: e.target.checked})} />}
                            label="Marcar como Outlier (Ignorar no Weibull)"
                        />

                        <TextField label="Observações" multiline rows={2} fullWidth margin="normal" value={form.observations} onChange={e => setForm({...form, observations: e.target.value})} />

                        <Button variant="contained" fullWidth size="large" onClick={handleSubmit} disabled={fmeaOptions.length === 0}>
                            REGISTRAR EVENTO
                        </Button>
                    </Paper>
                </Box>

                <Box flexBasis={{ xs: '100%', md: '58.3%' }}>
                    <Paper sx={{ p: 2 }}>
                        <Typography variant="h6">Histórico Recente</Typography>
                        <TableContainer sx={{ maxHeight: 600 }}>
                            <Table stickyHeader>
                                <TableHead>
                                    <TableRow>
                                        <TableCell>Data</TableCell>
                                        <TableCell>Tipo</TableCell>
                                        <TableCell>Downtime (h)</TableCell>
                                        <TableCell>Status</TableCell>
                                    </TableRow>
                                </TableHead>
                                <TableBody>
                                    {eventsList.map(ev => (
                                        <TableRow key={ev.id}>
                                            <TableCell>{ev.startDate.toLocaleDateString()} {ev.startDate.toLocaleTimeString()}</TableCell>
                                            <TableCell>
                                                {ev.type}
                                                {ev.isOutlier && <Chip label="OUTLIER" size="small" color="secondary" sx={{ ml: 1 }} />}
                                            </TableCell>
                                            <TableCell>{ev.downtime?.toFixed(2)}</TableCell>
                                            <TableCell>
                                                <Chip label={ev.status} color={ev.status === 'ABERTO' ? 'warning' : 'default'} size="small" />
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {eventsList.length === 0 && <TableRow><TableCell colSpan={4}>Sem registros.</TableCell></TableRow>}
                                </TableBody>
                            </Table>
                        </TableContainer>
                    </Paper>
                </Box>
            </Box>
        </Box>
    );
}
