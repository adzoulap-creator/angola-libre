import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import api from '../api/client'
import { FluxListe, FluxVideos, VideoCard, type PageVideos, type Video } from './ApprentissageParts'
import { MATIERES_COURS, type PageRessources, type Ressource } from './bibliotheque'
import { CarteDocument, CarteImage } from './CartesRessources'
import EnvoiRessource from './EnvoiRessource'
import Fab from './Fab'
import type { CycleCode } from '../cycles'

type Onglet = 'tout' | 'videos' | 'documents' | 'images'

interface ReponseVideos {
  videos: Video[]
  suiviVideos: string | null
  erreurs: { videos?: string }
}

interface Apercu<T> {
  donnees: T | null
  chargement: boolean
  erreur: string
}

const onglets: { key: Onglet; label: string }[] = [
  { key: 'tout', label: 'Tout' },
  { key: 'videos', label: 'Vidéos' },
  { key: 'documents', label: 'Documents' },
  { key: 'images', label: 'Images' },
]

const MATIERES_EXAMEN: Record<'BAC' | 'BEPC', string[]> = {
  BAC: MATIERES_COURS.LYCEE,
  BEPC: MATIERES_COURS.COLLEGE,
}

function useApercu<T>(actif: boolean, charger: () => Promise<T>, cle: string): Apercu<T> {
  const [etat, setEtat] = useState<Apercu<T>>({ donnees: null, chargement: false, erreur: '' })
  const chargerRef = useRef(charger)
  chargerRef.current = charger
  useEffect(() => {
    if (!actif) return
    let vivant = true
    setEtat({ donnees: null, chargement: true, erreur: '' })
    chargerRef
      .current()
      .then((donnees) => {
        if (vivant) setEtat({ donnees, chargement: false, erreur: '' })
      })
      .catch(() => {
        if (vivant) setEtat({ donnees: null, chargement: false, erreur: 'Impossible de charger. Vérifiez votre connexion.' })
      })
    return () => {
      vivant = false
    }
  }, [actif, cle])
  return etat
}

export default function Contenu({
  mode,
  cycle,
  examen,
  peutAjouter,
  version,
  onOpenVideo,
  onOpenRessource,
  onChange,
}: {
  mode: 'cours' | 'examen'
  cycle: CycleCode
  examen?: 'BAC' | 'BEPC'
  peutAjouter: boolean
  version: number
  onOpenVideo: (v: Video) => void
  onOpenRessource: (liste: Ressource[], index: number) => void
  onChange: () => void
}) {
  const [saisie, setSaisie] = useState('')
  const [recherche, setRecherche] = useState('')
  const [annee, setAnnee] = useState('')
  const [annees, setAnnees] = useState<number[]>([])
  const [matiere, setMatiere] = useState('')
  const [choix, setChoix] = useState(false)
  const [envoi, setEnvoi] = useState(false)
  const [onglet, setOnglet] = useState<Onglet>('tout')
  const chargees = useRef<Ressource[]>([])

  const matieres = mode === 'examen' && examen ? MATIERES_EXAMEN[examen] : MATIERES_COURS[cycle]

  useEffect(() => {
    if (mode !== 'examen' || !examen) return
    let vivant = true
    api
      .get<number[]>('/bibliotheque/annees', { params: { examen } })
      .then(({ data }) => {
        if (vivant) setAnnees(data)
      })
      .catch(() => {
        if (vivant) setAnnees([])
      })
    return () => {
      vivant = false
    }
  }, [mode, examen, version])

  const filtreBib = useCallback(
    (genre: 'documents' | 'images', page?: string) => ({
      genre,
      ...(mode === 'examen' ? { examen } : { cycle }),
      matiere: matiere || undefined,
      annee: mode === 'examen' && annee ? annee : undefined,
      q: recherche || undefined,
      page,
    }),
    [mode, examen, cycle, matiere, annee, recherche],
  )

  const paramsVideos = useCallback(
    (type: 'tout' | 'videos', page?: string) => ({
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

  const cle = `${mode}|${cycle}|${examen ?? ''}|${recherche}|${annee}|${matiere}|${version}`

  const apVideos = useApercu(
    onglet === 'tout',
    () => api.get<ReponseVideos>('/apprentissage/contenu', { params: paramsVideos('tout') }).then(({ data }) => data),
    cle,
  )
  const apDocs = useApercu(
    onglet === 'tout',
    () => api.get<PageRessources>('/bibliotheque', { params: filtreBib('documents') }).then(({ data }) => data),
    cle,
  )
  const apImages = useApercu(
    onglet === 'tout',
    () => api.get<PageRessources>('/bibliotheque', { params: filtreBib('images') }).then(({ data }) => data),
    cle,
  )

  const chargerVideos = useCallback(
    (page?: string) =>
      api
        .get<ReponseVideos>('/apprentissage/contenu', { params: paramsVideos('videos', page) })
        .then(({ data }): PageVideos => ({ videos: data.videos, suivant: data.suiviVideos, erreur: data.erreurs.videos })),
    [paramsVideos],
  )

  const chargerRessources = useCallback(
    (genre: 'documents' | 'images') => (page?: string) =>
      api.get<PageRessources>('/bibliotheque', { params: filtreBib(genre, page) }).then(({ data }) => {
        if (genre === 'images') {
          if (!page) chargees.current = []
          const vus = new Set(chargees.current.map((r) => r.id))
          chargees.current = [...chargees.current, ...data.elements.filter((r) => !vus.has(r.id))]
        }
        return { items: data.elements, suivant: data.suivant }
      }),
    [filtreBib],
  )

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

  const docs = apDocs.donnees?.elements ?? []
  const images = apImages.donnees?.elements ?? []
  const videos = apVideos.donnees?.videos ?? []
  const attente = apVideos.chargement || apDocs.chargement || apImages.chargement
  const erreurs = [apVideos.erreur, apVideos.donnees?.erreurs.videos, apDocs.erreur, apImages.erreur].filter(Boolean) as string[]
  const vide = !attente && erreurs.length === 0 && !videos.length && !docs.length && !images.length

  const ouvrirImage = (r: Ressource) => {
    const liste = onglet === 'images' && chargees.current.length ? chargees.current : images
    const i = liste.findIndex((x) => x.id === r.id)
    onOpenRessource(liste, i < 0 ? 0 : i)
  }

  const videIci = (genre: string) =>
    peutAjouter ? `Aucun ${genre} pour le moment. Utilisez le bouton + pour en ajouter.` : `Aucun ${genre} pour le moment.`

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

      {mode === 'examen' && annees.length > 0 && (
        <label className="ex-annee">
          <span>Année</span>
          <select value={annee} onChange={(e) => setAnnee(e.target.value)}>
            <option value="">Toutes les années</option>
            {annees.map((a) => (
              <option key={a} value={String(a)}>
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
          {attente && <p className="ap-state">Chargement...</p>}
          {erreurs.map((m) => (
            <div className="ap-error" key={m}>
              {m}
            </div>
          ))}
          {vide && (
            <div className="ap-empty">
              Rien pour le moment. Essayez d'autres mots{mode === 'examen' ? ' ou une autre année' : ''}.
              {peutAjouter ? ' Vous pouvez aussi ajouter un document avec le bouton +.' : ''}
            </div>
          )}
          {images.length > 0 && (
            <div className="ap-block">
              <div className="ap-block-head">
                <h2>Sujets et images</h2>
                <button type="button" onClick={() => setOnglet('images')}>
                  Voir tout
                </button>
              </div>
              <div className="bib-grid-img">
                {images.slice(0, 6).map((r) => (
                  <CarteImage key={r.id} ressource={r} onOpen={ouvrirImage} />
                ))}
              </div>
            </div>
          )}
          {docs.length > 0 && (
            <div className="ap-block">
              <div className="ap-block-head">
                <h2>Documents</h2>
                <button type="button" onClick={() => setOnglet('documents')}>
                  Voir tout
                </button>
              </div>
              <div className="bib-grid-doc">
                {docs.slice(0, 4).map((r) => (
                  <CarteDocument key={r.id} ressource={r} onOpen={(x) => onOpenRessource([x], 0)} />
                ))}
              </div>
            </div>
          )}
          {videos.length > 0 && (
            <div className="ap-block">
              <div className="ap-block-head">
                <h2>Vidéos</h2>
                <button type="button" onClick={() => setOnglet('videos')}>
                  Voir tout
                </button>
              </div>
              <div className="ap-grid ap-grid-videos">
                {videos.map((v) => (
                  <VideoCard key={v.id} video={v} onOpen={onOpenVideo} />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {onglet === 'videos' && <FluxVideos key={`v|${cle}`} charger={chargerVideos} onOpen={onOpenVideo} />}

      {onglet === 'documents' && (
        <FluxListe<Ressource>
          key={`d|${cle}`}
          charger={chargerRessources('documents')}
          carte={(r) => <CarteDocument key={r.id} ressource={r} onOpen={(x) => onOpenRessource([x], 0)} />}
          grille="bib-grid-doc"
          vide={videIci('document')}
          attente="Chargement des documents..."
        />
      )}

      {onglet === 'images' && (
        <FluxListe<Ressource>
          key={`i|${cle}`}
          charger={chargerRessources('images')}
          carte={(r) => <CarteImage key={r.id} ressource={r} onOpen={ouvrirImage} />}
          grille="bib-grid-img"
          vide={videIci('sujet ni image')}
          attente="Chargement des images..."
        />
      )}

      {peutAjouter && <Fab label="Ajouter un document" onClick={() => setEnvoi(true)} />}
      {envoi && (
        <EnvoiRessource
          cycle={cycle}
          examenActif={mode === 'examen' ? examen : undefined}
          onClose={() => setEnvoi(false)}
          onDone={() => {
            setEnvoi(false)
            onChange()
          }}
        />
      )}
    </div>
  )
}
