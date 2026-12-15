import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Container,
  IconButton,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'
import api from '../api/client'
import Fab from '../components/Fab'
import TopBar from '../components/TopBar'
import { etablissement } from '../etablissement'
import { nomSite, sites } from '../sites'

interface Classe {
  id: number
  nom: string
  niveau: string
  site?: string | null
  eleves: unknown[]
}

export default function Classes() {
  const [classes, setClasses] = useState<Classe[]>([])
  const [nom, setNom] = useState('')
  const [niveau, setNiveau] = useState('')
  const [site, setSite] = useState('')
  const [error, setError] = useState('')
  const [ouvert, setOuvert] = useState(false)
  const navigate = useNavigate()
  const role = localStorage.getItem('role')
  const canWrite = role === 'ADMIN'
  const canDelete = role === 'ADMIN'

  const clearSession = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
  }

  const load = async () => {
    try {
      const { data } = await api.get<Classe[]>('/classes')
      setClasses(data)
    } catch (e) {
      if (axios.isAxiosError(e) && e.response?.status === 403) {
        navigate('/tableau-de-bord')
      } else {
        clearSession()
        navigate('/login')
      }
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    try {
      await api.post('/classes', { nom, niveau, ...(sites.length > 0 && site ? { site } : {}) })
      setNom('')
      setNiveau('')
      setSite('')
      setOuvert(false)
      load()
    } catch {
      setError('Création impossible')
    }
  }

  const handleDelete = async (id: number) => {
    setError('')
    try {
      await api.delete(`/classes/${id}`)
      load()
    } catch {
      setError('Suppression impossible')
    }
  }

  return (
    <Box sx={{ minHeight: '100dvh', background: `linear-gradient(180deg, ${etablissement.couleurs.fond} 0%, #f7faff 45%, #ffffff 100%)` }}>
      <TopBar />
      <Container sx={{ py: { xs: 2, sm: 4 }, px: { xs: 1.5, sm: 3 } }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: etablissement.couleurs.encre }}>
          Gestion des classes
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Espace réservé à l'administration : créez ici les classes qui accueilleront vos élèves.
        </Typography>
        {error && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {canWrite && <Fab label="Ajouter une classe" onClick={() => setOuvert(true)} />}
        {canWrite && (
          <Dialog open={ouvert} onClose={() => setOuvert(false)} fullWidth maxWidth="xs">
            <form onSubmit={handleCreate}>
              <DialogTitle>Nouvelle classe</DialogTitle>
              <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
                <TextField label="Nom" size="small" value={nom} onChange={(e) => setNom(e.target.value)} required autoFocus />
                <TextField label="Niveau" size="small" value={niveau} onChange={(e) => setNiveau(e.target.value)} required />
                {sites.length > 0 && (
                  <TextField select label="Site" size="small" value={site} onChange={(e) => setSite(e.target.value)} required>
                    {sites.map((s) => (
                      <MenuItem key={s.id} value={s.id}>
                        {s.nom}
                      </MenuItem>
                    ))}
                  </TextField>
                )}
              </DialogContent>
              <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={() => setOuvert(false)}>Annuler</Button>
                <Button type="submit" variant="contained">
                  Ajouter
                </Button>
              </DialogActions>
            </form>
          </Dialog>
        )}
        <Paper sx={{ overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Nom</TableCell>
                  <TableCell>Niveau</TableCell>
                  {sites.length > 0 && <TableCell>Site</TableCell>}
                  <TableCell>Élèves</TableCell>
                  {canDelete && <TableCell />}
                </TableRow>
              </TableHead>
              <TableBody>
                {classes.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>{c.nom}</TableCell>
                    <TableCell>{c.niveau}</TableCell>
                    {sites.length > 0 && <TableCell>{nomSite(c.site) || '–'}</TableCell>}
                    <TableCell>{c.eleves.length}</TableCell>
                    {canDelete && (
                      <TableCell align="right">
                        <IconButton onClick={() => handleDelete(c.id)}>
                          <DeleteIcon />
                        </IconButton>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Paper>
      </Container>
    </Box>
  )
}
