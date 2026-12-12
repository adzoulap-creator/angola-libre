import { createTheme } from '@mui/material/styles'
import { etablissement } from './etablissement'

export const theme = createTheme({
  palette: {
    primary: { main: etablissement.couleurs.primaire, dark: etablissement.couleurs.primaireFonce },
    background: { default: etablissement.couleurs.fond },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif",
    button: { textTransform: 'none', fontWeight: 700 },
  },
})
