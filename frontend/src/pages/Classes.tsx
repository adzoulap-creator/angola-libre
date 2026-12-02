import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import {
  Alert,
  AppBar,
  Box,
  Button,
  Container,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Toolbar,
  Typography,
} from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'
import api from '../api/client'
import MobileMenu from '../components/MobileMenu'

interface Classe {
  id: number
  nom: string
  niveau: string
  eleves: unknown[]
}

export default function Classes() {
  const [classes, setClasses] = useState<Classe[]>([])
  const [nom, setNom] = useState('')
  const [niveau, setNiveau] = useState('')
  const [error, setError] = useState('')
  const navigate = useNavigate()
  const role = localStorage.getItem('role')
  const canWrite = role === 'ADMIN'
  const canDelete = role === 'ADMIN'

  const clearSession = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('role')
  }

  const logout = () => {
    clearSession()
    navigate('/')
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
      await api.post('/classes', { nom, niveau })
      setNom('')
      setNiveau('')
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
    <Box sx={{ minHeight: '100dvh', background: 'linear-gradient(180deg, #eef4ff 0%, #f7faff 45%, #ffffff 100%)' }}>
      <AppBar position="static" sx={{ background: 'linear-gradient(135deg, #071a4d 0%, #0b2a8a 60%, #1236b8 100%)' }}>
        <Toolbar sx={{ gap: 1 }}>
          <Typography variant="h6" noWrap sx={{ flexGrow: 1, cursor: 'pointer' }} onClick={() => navigate('/tableau-de-bord')}>
            🎓 Angola Libre
          </Typography>
          <Button
            color="inherit"
            sx={{ display: { xs: 'none', sm: 'inline-flex' }, textTransform: 'none' }}
            onClick={() => navigate('/tableau-de-bord')}
          >
            Tableau de bord
          </Button>
          <Typography sx={{ display: { xs: 'none', sm: 'block' }, mr: 1 }}>{role}</Typography>
          <Button color="inherit" sx={{ display: { xs: 'none', sm: 'inline-flex' } }} onClick={logout}>
            Déconnexion
          </Button>
          <MobileMenu current="classes" role={role ?? ''} onLogout={logout} variant="dark" />
        </Toolbar>
      </AppBar>
      <Container sx={{ py: { xs: 2, sm: 4 }, px: { xs: 1.5, sm: 3 } }}>
        <Typography variant="h5" sx={{ fontWeight: 800, color: '#071a4d' }}>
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
        {canWrite && (
          <Paper sx={{ p: 2, mb: 3 }}>
            <form onSubmit={handleCreate}>
              <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                <TextField
                  label="Nom"
                  size="small"
                  value={nom}
                  onChange={(e) => setNom(e.target.value)}
                  required
                  sx={{ flex: '1 1 160px' }}
                />
                <TextField
                  label="Niveau"
                  size="small"
                  value={niveau}
                  onChange={(e) => setNiveau(e.target.value)}
                  required
                  sx={{ flex: '1 1 160px' }}
                />
                <Button type="submit" variant="contained" sx={{ minHeight: 40, width: { xs: '100%', sm: 'auto' } }}>
                  Ajouter
                </Button>
              </Box>
            </form>
          </Paper>
        )}
        <Paper sx={{ overflow: 'hidden' }}>
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Nom</TableCell>
                  <TableCell>Niveau</TableCell>
                  <TableCell>Élèves</TableCell>
                  {canDelete && <TableCell />}
                </TableRow>
              </TableHead>
              <TableBody>
                {classes.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>{c.nom}</TableCell>
                    <TableCell>{c.niveau}</TableCell>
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
