import { useCallback, useEffect, useState, type FormEvent } from 'react'
import api from '../api/client'
import {
  BookCard,
  FluxListe,
  FluxVideos,
  ImageCard,
  VideoCard,
  type Illustration,
  type Livre,
  type PageVideos,
  type Video,
} from './ApprentissageParts'
import type { CycleCode } from '../cycles'

type Onglet = 'tout' | 'videos' | 'documents' | 'images'

interface Reponse {
  videos: Video[]
  suiviVideos: string | null
  documents: Livre[]
  suiviDocuments: string | null
  images: Illustration[]
  suiviImages: string | null
  erreurs: { videos?: string; documents?: string; images?: string }
}

const onglets: { key: Onglet; label: string }[] = [
  { key: 'tout', label: 'Tout' },
  { key: 'videos', label: 'Vidéos' },
  { key: 'documents', label: 'Documents' },
  { key: 'images', label: 'Images' },
]

const MATIERES_COURS: Record<CycleCode, string[]> = {
  PRESCOLAIRE: ['Alphabet', 'Chiffres', 'Comptines', 'Couleurs', 'Dessin', 'Éveil'],
  PRIMAIRE: ['Calcul', 'Français', 'Lecture', 'Dictée', 'Sciences', 'Histoire-Géo', 'Anglais'],
  COLLEGE: ['Maths', 'Physique-Chimie', 'SVT', 'Français', 'Histoire-Géo', 'Anglais', 'Éducation civique'],
  LYCEE: ['Maths', 'Physique-Chimie', 'SVT', 'Français', 'Philosophie', 'Histoire-Géo', 'Anglais', 'Économie'],
}

const MATIERES_EXAMEN: Record<'BAC' | 'BEPC', string[]> = {
  BAC: ['Maths', 'Physique-Chimie', 'SVT', 'Français', 'Philosophie', 'Histoire-Géo', 'Anglais', 'Économie'],
  BEPC: ['Maths', 'Physique-Chimie', 'SVT', 'Français', 'Histoire-Géo', 'Anglais', 'Éducation civique'],
}

export default function Contenu({
  mode,
  cycle,
  examen,
  onOpenVideo,
  onRead,
  onPhoto,
}: {
  mode: 'cours' | 'examen'
  cycle: CycleCode
  examen?: 'BAC' | 'BEPC'
  onOpenVideo: (v: Video) => void
  onRead: (l: Livre) => void
  onPhoto: (i: Illustration) => void
}) {
  const [saisie, setSaisie] = useState('')
  const [recherche, setRecherche] = useState('')
  const [annee, setAnnee] = useState('')
  const [matiere, setMatiere] = useState('')
  const [choix, setChoix] = useState(false)
  const [onglet, setOnglet] = useState<Onglet>('tout')
  const [apercu, setApercu] = useState<Reponse | null>(null)
  const [chargement, setChargement] = useState(false)
  const [erreur, setErreur] = useState('')

  const anneeCourante = new Date().getFullYear()
  const annees = Array.from({ length: anneeCourante - 1999 }, (_, i) => String(anneeCourante - i))

  const base = useCallback(
    (type: Onglet, page?: string) => ({
      mode,
      cycle,
      examen: mode === 'examen' ? examen : undefined,
      q: [matiere, recherche].filter(Boolean).join(' ') || undefined,
      annee: mode === 'examen' && annee ? annee : undefined,
      type,
      page,
    }),
    [mode, cycle, examen, recherche, annee, matiere],
  )

  useEffect(() => {
    if (onglet !== 'tout') return
    let actif = true
    setChargement(true)
    setErreur('')
    setApercu(null)
    api
      .get<Reponse>('/apprentissage/contenu', { params: base('tout') })
      .then(({ data }) => {
        if (actif) setApercu(data)
      })
      .catch(() => {
        if (actif) setErreur('Impossible de charger le contenu. Vérifiez votre connexion.')
      })
      .finally(() => {
        if (actif) setChargement(false)
      })
    return () => {
      actif = false
    }
  }, [onglet, base])

  const chargerVideos = useCallback(
    (page?: string) =>
      api
        .get<Reponse>('/apprentissage/contenu', { params: base('videos', page) })
        .then(({ data }): PageVideos => ({ videos: data.videos, suivant: data.suiviVideos, erreur: data.erreurs.videos })),
    [base],
  )

  const chargerDocuments = useCallback(
    (page?: string) =>
      api
        .get<Reponse>('/apprentissage/contenu', { params: base('documents', page) })
        .then(({ data }) => ({ items: data.documents, suivant: data.suiviDocuments, erreur: data.erreurs.documents })),
    [base],
  )

  const chargerImages = useCallback(
    (page?: string) =>
      api
        .get<Reponse>('/apprentissage/contenu', { params: base('images', page) })
        .then(({ data }) => ({ items: data.images, suivant: data.suiviImages, erreur: data.erreurs.images })),
    [base],
  )

  const cle = `${mode}|${cycle}|${examen ?? ''}|${recherche}|${annee}|${matiere}`
  const matieres = mode === 'examen' && examen ? MATIERES_EXAMEN[examen] : MATIERES_COURS[cycle]

  const lancer = (e: FormEvent) => {
    e.preventDefault()
    setRecherche(saisie.trim())
  }

  const effacer = () => {
    setSaisie('')
    setRecherche('')
  }

  useEffect(() => {
    if (!choix) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setChoix(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [choix])

  const erreurs = apercu ? Object.values(apercu.erreurs).filter(Boolean) : []
  const vide = apercu && !apercu.videos.length && !apercu.documents.length && !apercu.images.length

  return (
    <div className="ct">
      <form className="ap-search" role="search" onSubmit={lancer}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="ap-search-icon">
          <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="m16 16 4.5 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          type="search"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          placeholder={mode === 'examen' ? 'Maths, philo, anglais...' : 'Exercices, cours, sujets...'}
          maxLength={60}
          aria-label="Rechercher"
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

      {mode === 'examen' && (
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
      )}

      <div className="ap-matiere-row">
        <button type="button" className={`ap-matiere-btn${matiere ? ' is-set' : ''}`} onClick={() => setChoix(true)} aria-haspopup="dialog">
          <span>Matière :</span>
          <b>{matiere || 'Toutes'}</b>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {matiere && (
          <button type="button" className="ap-matiere-x" onClick={() => setMatiere('')} aria-label="Retirer la matière">
            ✕
          </button>
        )}
      </div>

      {choix && (
        <div className="ap-sheet" role="dialog" aria-modal="true" aria-label="Choisir une matière" onClick={() => setChoix(false)}>
          <div className="ap-sheet-box" onClick={(e) => e.stopPropagation()}>
            <div className="ap-sheet-head">
              <b>Choisir une matière</b>
              <button type="button" onClick={() => setChoix(false)} aria-label="Fermer">
                ✕
              </button>
            </div>
            <div className="ap-sheet-list">
              {['', ...matieres].map((m) => (
                <button
                  key={m || 'toutes'}
                  type="button"
                  className={`ap-sheet-item${matiere === m ? ' is-active' : ''}`}
                  aria-pressed={matiere === m}
                  onClick={() => {
                    setMatiere(m)
                    setChoix(false)
                  }}
                >
                  {m || 'Toutes les matières'}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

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

      {onglet === 'tout' && (
        <>
          {chargement && <p className="ap-state">Chargement...</p>}
          {erreur && <div className="ap-error">{erreur}</div>}
          {!chargement && erreurs.map((m) => <div className="ap-error" key={m}>{m}</div>)}
          {!chargement && vide && erreurs.length === 0 && (
            <div className="ap-empty">Aucun résultat. Essayez d'autres mots{mode === 'examen' ? ' ou une autre année' : ''}.</div>
          )}
          {!chargement && apercu && apercu.videos.length > 0 && (
            <div className="ap-block">
              <div className="ap-block-head">
                <h2>Vidéos</h2>
                <button type="button" onClick={() => setOnglet('videos')}>Voir tout</button>
              </div>
              <div className="ap-grid ap-grid-videos">
                {apercu.videos.map((v) => (
                  <VideoCard key={v.id} video={v} onOpen={onOpenVideo} />
                ))}
              </div>
            </div>
          )}
          {!chargement && apercu && apercu.documents.length > 0 && (
            <div className="ap-block">
              <div className="ap-block-head">
                <h2>Documents</h2>
                <button type="button" onClick={() => setOnglet('documents')}>Voir tout</button>
              </div>
              <div className="ap-grid ap-grid-books">
                {apercu.documents.map((d) => (
                  <BookCard key={d.id} livre={d} onRead={onRead} />
                ))}
              </div>
            </div>
          )}
          {!chargement && apercu && apercu.images.length > 0 && (
            <div className="ap-block">
              <div className="ap-block-head">
                <h2>Images</h2>
                <button type="button" onClick={() => setOnglet('images')}>Voir tout</button>
              </div>
              <div className="ap-grid ap-grid-images">
                {apercu.images.map((i) => (
                  <ImageCard key={i.id} image={i} onOpen={onPhoto} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {onglet === 'videos' && <FluxVideos key={`v|${cle}`} charger={chargerVideos} onOpen={onOpenVideo} />}

      {onglet === 'documents' && (
        <FluxListe<Livre>
          key={`d|${cle}`}
          charger={chargerDocuments}
          carte={(d) => <BookCard key={d.id} livre={d} onRead={onRead} />}
          grille="ap-grid-books"
          vide="Aucun document lisible dans l'application pour cette recherche."
          attente="Chargement des documents..."
        />
      )}

      {onglet === 'images' && (
        <FluxListe<Illustration>
          key={`i|${cle}`}
          charger={chargerImages}
          carte={(i) => <ImageCard key={i.id} image={i} onOpen={onPhoto} />}
          grille="ap-grid-images"
          vide="Aucune image trouvée pour cette recherche."
          attente="Chargement des images..."
        />
      )}
    </div>
  )
}