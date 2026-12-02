import { createTheme } from '@mui/material/styles'

export const theme = createTheme({
  palette: {
    primary: { main: '#1d4ed8', dark: '#0b2a8a' },
    background: { default: '#eef4ff' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif",
    button: { textTransform: 'none', fontWeight: 700 },
  },
})
