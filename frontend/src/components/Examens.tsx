import { useCallback, useEffect, useState, type FormEvent } from 'react'
import api from '../api/client'
import { BookCard, FluxListe, FluxVideos, VideoCard, type Livre, type PageVideos, type Video } from './ApprentissageParts'

type Examen = 'BAC' | 'BEPC'
type Onglet = 'tout' | 'videos' | 'documents'

interface ReponseExamens {
  videos: Video[]
  suiviVideos: string | null
  documents: Livre[]
  suiviDocuments: string | null
  erreurs: { videos?: string; documents?: string }
}

const onglets: { key: Onglet; label: string }[] = [
  { key: 'tout', label: 'Tout' },
  { key: 'videos', label: 'Vidéos' },
  { key: 'documents', label: 'Documents' },
]

export default function Examens({ examen, onOpen }: { examen: Examen; onOpen: (v: Video) => void }) {
  const [saisie, setSaisie] = useState('')
  const [recherche, setRecherche] = useState('')
  const [annee, setAnnee] = useState('')
  const [onglet, setOnglet] = useState<Onglet>('tout')
  const [apercu, setApercu] = useState<ReponseExamens | null>(null)
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState('')

  const anneeCourante = new Date().getFullYear()
  const annees = Array.from({ length: anneeCourante - 1999 }, (_, i) => String(anneeCourante - i))

  useEffect(() => {
    setSaisie('')
    setRecherche('')
    setAnnee('')
    setOnglet('tout')
  }, [examen])

  useEffect(() => {
    if (onglet !== 'tout') return
    let actif = true
    setChargement(true)
    setErreur('')
    setApercu(null)
    api
      .get<ReponseExamens>('/apprentissage/examens', {
        params: { examen, q: recherche || undefined, annee: annee || undefined, type: 'tout' },
      })
      .then(({ data }) => {
        if (actif) setApercu(data)
      })
      .catch(() => {
        if (actif) setErreur('Impossible de charger les résultats. Vérifiez votre connexion.')
      })
      .finally(() => {
        if (actif) setChargement(false)
      })
    return () => {
      actif = false
    }
  }, [examen, recherche, annee, onglet])

  const chargerVideos = useCallback(
    (page?: string) =>
      api
        .get<ReponseExamens>('/apprentissage/examens', {
          params: { examen, q: recherche || undefined, annee: annee || undefined, type: 'videos', page },
        })
        .then(({ data }): PageVideos => ({ videos: data.videos, suivant: data.suiviVideos, erreur: data.erreurs.videos })),
    [examen, recherche, annee],
  )

  const chargerDocuments = useCallback(
    (page?: string) =>
      api
        .get<ReponseExamens>('/apprentissage/examens', {
          params: { examen, q: recherche || undefined, annee: annee || undefined, type: 'documents', page },
        })
        .then(({ data }) => ({ items: data.documents, suivant: data.suiviDocuments, erreur: data.erreurs.documents })),
    [examen, recherche, annee],
  )

  const titre = [examen, recherche, annee].filter(Boolean).join(' · ')
  const clefFiltre = `${examen}|${recherche}|${annee}`

  const lancer = (e: FormEvent) => {
    e.preventDefault()
    setRecherche(saisie.trim())
  }

  const effacer = () => {
    setSaisie('')
    setRecherche('')
  }
  const erreurs = apercu ? Object.values(apercu.erreurs).filter(Boolean) : []
  const vide = apercu && !apercu.videos.length && !apercu.documents.length

  return (
    <section className="ex">
      <div className="ex-head">
        <h2>Examens · {examen}</h2>
        <p>Sujets, corrigés et annales trouvés sur Internet. Les sujets officiels du Congo seront ajoutés par l'administration.</p>
      </div>

      <form className="ap-search" role="search" onSubmit={lancer}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="ap-search-icon">
          <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          placeholder="Maths, philo, anglais..."
          maxLength={60}
          aria-label="Rechercher une matière ou un sujet"
        />
        {saisie && (
          <button type="button" className="ap-clear" onClick={effacer} aria-label="Effacer la recherche">
            ✕
          </button>
        )}
        <button type="submit" className="ap-go">
          Rechercher
        </button>
      </form>

      <label className="ex-annee">
        <span>Année</span>
        <select value={annee} onChange={(e) => setAnnee(e.target.value)}>
          <option value="">Toutes les années</option>
          {annees.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </label>

      <div className="ap-tabs" role="tablist">
        {onglets.map((o) => (
          <button
            key={o.key}
            type="button"
            role="tab"
            aria-selected={onglet === o.key}
            className={`ap-tab${onglet === o.key ? ' is-active' : ''}`}
            onClick={() => setOnglet(o.key)}
          >
            {o.label}
          </button>
        ))}
      </div>

      <h3 className="ex-titre">{titre}</h3>

      {onglet === 'tout' && (
        <>
          {chargement && <p className="ap-state">Recherche en cours...</p>}
          {erreur && <div className="ap-error">{erreur}</div>}
          {!chargement && erreurs.map((m) => <div className="ap-error" key={m}>{m}</div>)}
          {!chargement && vide && erreurs.length === 0 && (
            <div className="ap-empty">Aucun résultat pour cette recherche. Essayez d'autres mots ou une autre année.</div>
          )}
          {!chargement && apercu && apercu.videos.length > 0 && (
            <div className="ap-block">
              <div className="ap-block-head">
                <h2>Vidéos de corrigés</h2>
                <button type="button" onClick={() => setOnglet('videos')}>Voir tout</button>
              </div>
              <div className="ap-grid ap-grid-videos">
                {apercu.videos.map((v) => (
                  <VideoCard key={v.id} video={v} onOpen={onOpen} />
                ))}
              </div>
            </div>
          )}
          {!chargement && apercu && apercu.documents.length > 0 && (
            <div className="ap-block">
              <div className="ap-block-head">
                <h2>Documents et annales</h2>
                <button type="button" onClick={() => setOnglet('documents')}>Voir tout</button>
              </div>
              <div className="ap-grid ap-grid-books">
                {apercu.documents.map((d) => (
                  <BookCard key={d.id} livre={d} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {onglet === 'videos' && <FluxVideos key={`v|${clefFiltre}`} charger={chargerVideos} onOpen={onOpen} />}

      {onglet === 'documents' && (
        <FluxListe<Livre>
          key={`d|${clefFiltre}`}
          charger={chargerDocuments}
          carte={(d) => <BookCard key={d.id} livre={d} />}
          grille="ap-grid-books"
          vide="Aucun document trouvé. Essayez d'autres mots ou une autre année."
          attente="Chargement des documents..."
        />
      )}
    </section>
  )
}