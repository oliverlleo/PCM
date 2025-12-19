import { useState, useEffect } from 'react';
import {
  Box, Button, Dialog, DialogTitle, DialogContent, TextField,
  DialogActions, Typography, Paper, Table,
  TableBody, TableCell, TableContainer, TableHead, TableRow, Chip
} from '@mui/material';
import { Add } from '@mui/icons-material';
import { getAssets, addAsset } from '../services/assetService';
import type { Asset, AssetStatus } from '../types';

const initialAssetForm = {
  tag: '',
  name: '',
  installationDate: '',
  costCenter: '',
  area: '',
  costPerHour: 0,
  hoursPerDay: 24,
  status: 'OPERACIONAL' as AssetStatus
};

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(initialAssetForm);
  const [error, setError] = useState<string | null>(null);

  // Mock data for display if DB is empty
  const mockAssets: Asset[] = [
    {
      id: '1', tag: 'TR-001', name: 'Transportador de Correia',
      installationDate: new Date('2022-01-15'), costCenter: 'CC-2020',
      area: 'Produção', costPerHour: 1500, status: 'OPERACIONAL',
      hoursPerDay: 24, isActive: true, createdAt: new Date(), updatedAt: new Date()
    }
  ];

  useEffect(() => {
    loadAssets();
  }, []);

  const loadAssets = async () => {
    const data = await getAssets();
    if (data.length > 0) {
      setAssets(data);
    } else {
        // Fallback for demo
        setAssets(mockAssets);
    }
  };

  const handleSave = async () => {
    setError(null);
    try {
        const installDate = new Date(form.installationDate);
        // SRS Validations
        if (installDate > new Date()) throw new Error("A data de instalação não pode ser futura.");

        await addAsset({
            tag: form.tag,
            name: form.name,
            installationDate: installDate,
            costCenter: form.costCenter,
            area: form.area,
            costPerHour: Number(form.costPerHour),
            status: form.status,
            hoursPerDay: Number(form.hoursPerDay),
            isActive: true
        });

        setOpen(false);
        setForm(initialAssetForm);
        loadAssets(); // Reload
    } catch (err: any) {
        setError(err.message || "Erro ao salvar ativo.");
    }
  };

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Gestão de Ativos</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpen(true)}>
          Novo Ativo
        </Button>
      </Box>

      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Tag</TableCell>
              <TableCell>Nome</TableCell>
              <TableCell>Área</TableCell>
              <TableCell>Instalação</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {assets.map((asset) => (
              <TableRow key={asset.id || asset.tag}>
                <TableCell>{asset.tag}</TableCell>
                <TableCell>{asset.name}</TableCell>
                <TableCell>{asset.area}</TableCell>
                <TableCell>{asset.installationDate.toLocaleDateString()}</TableCell>
                <TableCell>
                  <Chip
                    label={asset.status}
                    color={asset.status === 'OPERACIONAL' ? 'success' : 'error'}
                    size="small"
                  />
                </TableCell>
                <TableCell>
                  <Button size="small">Editar</Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Novo Ativo</DialogTitle>
        <DialogContent>
          <Box component="form" sx={{ mt: 1 }}>
            {error && <Typography color="error" variant="body2" sx={{ mb: 2 }}>{error}</Typography>}
            <Box display="flex" flexWrap="wrap" gap={2}>
                <Box flexBasis="48%">
                    <TextField fullWidth label="Tag do Sistema" value={form.tag} onChange={(e) => setForm({...form, tag: e.target.value})} />
                </Box>
                <Box flexBasis="48%">
                    <TextField fullWidth label="Nome do Ativo" value={form.name} onChange={(e) => setForm({...form, name: e.target.value})} />
                </Box>
                <Box flexBasis="48%">
                    <TextField fullWidth type="date" label="Data Instalação" InputLabelProps={{ shrink: true }} value={form.installationDate} onChange={(e) => setForm({...form, installationDate: e.target.value})} error={!!error && error.includes('data')} />
                </Box>
                <Box flexBasis="48%">
                    <TextField fullWidth label="Centro de Custo" value={form.costCenter} onChange={(e) => setForm({...form, costCenter: e.target.value})} />
                </Box>
                <Box flexBasis="48%">
                    <TextField fullWidth label="Área" value={form.area} onChange={(e) => setForm({...form, area: e.target.value})} />
                </Box>
                <Box flexBasis="48%">
                    <TextField fullWidth type="number" label="Custo Hora (R$)" value={form.costPerHour} onChange={(e) => setForm({...form, costPerHour: Number(e.target.value)})} />
                </Box>
            </Box>
          </Box>
        </DialogContent>
        <DialogActions>
            <Button onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} variant="contained">Salvar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
