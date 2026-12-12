import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import axios from 'axios'
import api from '../api/client'
import type { CycleCode } from '../cycles'
import { cycles } from '../cycles'
import { LIBELLES_TYPE, MATIERES_COURS, type Ressource, type TypeDocument } from './bibliotheque'

const TAILLE_MAX = 10 * 1024 * 1024

interface Signature {
  nomCloud: string
  cleApi: string
  timestamp: number
  folder: string
  formats: string
  signature: string
}

function traduire(brut: string | undefined) {
  const m = (brut ?? '').toLowerCase()
  if (m.includes('raw file format') || m.includes('invalid image file') || m.includes('not allowed'))
    return "Ce fichier n'est pas lisible par la bibliothèque. Ouvrez-le, faites Imprimer puis Enregistrer au format PDF, et réessayez avec le nouveau fichier."
  if (m.includes('too large') || m.includes('file size') || m.includes('maximum'))
    return 'Ce fichier est trop lourd (10 Mo maximum). Compressez-le et réessayez.'
  if (m.includes('signature') || m.includes('api_key') || m.includes('unauthorized'))
    return "Le service d'envoi est mal configuré. Prévenez l'administrateur."
  return "L'envoi du fichier a échoué. Vérifiez le fichier et réessayez."
}

function message(err: unknown, secours: string) {
  if (axios.isAxiosError(err)) {
    if (!err.response) return 'Serveur injoignable. Vérifiez votre connexion.'
    if (err.response.status >= 500) return "Le serveur a rencontré un problème. Réessayez dans un instant."
    const m = err.response.data?.message
    if (Array.isArray(m)) return String(m[0])
    if (typeof m === 'string') return m
  }
  return err instanceof Error && err.message ? err.message : secours
}

async function reduire(fichier: File): Promise<Blob> {
  if (!fichier.type.startsWith('image/')) return fichier
  try {
    const bitmap = await createImageBitmap(fichier)
    const echelle = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(bitmap.width * echelle)
    canvas.height = Math.round(bitmap.height * echelle)
    const ctx = canvas.getContext('2d')
    if (!ctx) return fichier
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.85))
    return blob && blob.size < fichier.size ? blob : fichier
  } catch {
    return fichier
  }
}

function envoyer(corps: Blob, nom: string, sig: Signature, progression: (p: number) => void) {
  return new Promise<string>((ok, ko) => {
    const form = new FormData()
    form.append('file', corps, nom)
    form.append('api_key', sig.cleApi)
    form.append('timestamp', String(sig.timestamp))
    form.append('signature', sig.signature)
    form.append('folder', sig.folder)
    form.append('allowed_formats', sig.formats)
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sig.nomCloud}/image/upload`)
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) progression(Math.round((e.loaded / e.total) * 100))
    }
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText) as { public_id?: string; error?: { message?: string } }
        if (xhr.status >= 200 && xhr.status < 300 && data.public_id) ok(data.public_id)
        else ko(new Error(traduire(data.error?.message)))
      } catch {
        ko(new Error("L'envoi du fichier a échoué."))
      }
    }
    xhr.onerror = () => ko(new Error('Connexion perdue pendant l’envoi. Réessayez.'))
    xhr.send(form)
  })
}

export default function EnvoiRessource({
  cycle,
  examenActif,
  onClose,
  onDone,
}: {
  cycle: CycleCode
  examenActif?: 'BAC' | 'BEPC'
  onClose: () => void
  onDone: (r: Ressource) => void
}) {
  const [fichier, setFichier] = useState<File | null>(null)
  const [titre, setTitre] = useState('')
  const [cycleChoisi, setCycleChoisi] = useState<CycleCode>(cycle)
  const [matiere, setMatiere] = useState(MATIERES_COURS[cycle][0])
  const [type, setType] = useState<TypeDocument>(examenActif ? 'SUJET' : 'COURS')
  const [annee, setAnnee] = useState(String(new Date().getFullYear() - 1))
  const [erreur, setErreur] = useState('')
  const [etat, setEtat] = useState<'saisie' | 'envoi' | 'classement'>('saisie')
  const [progres, setProgres] = useState(0)
  const entree = useRef<HTMLInputElement>(null)

  const matieres = useMemo(() => [...MATIERES_COURS[cycleChoisi], 'Autre'], [cycleChoisi])
  const examen = cycleChoisi === 'LYCEE' ? 'BAC' : cycleChoisi === 'COLLEGE' ? 'BEPC' : null
  const avecExamen = (type === 'SUJET' || type === 'CORRIGE') && examen !== null
  const annees = Array.from({ length: 30 }, (_, i) => String(new Date().getFullYear() - i))
  const occupe = etat !== 'saisie'

  useEffect(() => {
    if (!matieres.includes(matiere)) setMatiere(matieres[0])
  }, [matieres, matiere])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !occupe) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, occupe])

  const choisir = (f: File | null) => {
    setErreur('')
    if (!f) return
    const pdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name)
    if (!pdf && !f.type.startsWith('image/')) {
      setErreur('Choisissez un PDF ou une image (JPG, PNG).')
      return
    }
    if (pdf && f.size > TAILLE_MAX) {
      setErreur('Ce PDF dépasse 10 Mo. Compressez-le ou envoyez-le en plusieurs parties.')
      return
    }
    setFichier(f)
    const an = f.name.match(/(?:19|20)\d{2}/)
    if (an && Number(an[0]) <= new Date().getFullYear()) setAnnee(an[0])
    if (!titre) setTitre(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 120))
  }

  const valider = async (e: FormEvent) => {
    e.preventDefault()
    setErreur('')
    if (!fichier) {
      setErreur('Choisissez un fichier.')
      return
    }
    if (titre.trim().length < 3) {
      setErreur('Le titre doit contenir au moins 3 caractères.')
      return
    }
    setEtat('envoi')
    setProgres(0)
    try {
      const corps = await reduire(fichier)
      if (corps.size > TAILLE_MAX) throw new Error('Ce fichier dépasse 10 Mo.')
      const { data: sig } = await api.post<Signature>('/bibliotheque/signature')
      const publicId = await envoyer(corps, fichier.name, sig, setProgres)
      setEtat('classement')
      const { data } = await api.post<Ressource>('/bibliotheque', {
        titre: titre.trim(),
        cycle: cycleChoisi,
        matiere,
        type,
        ...(avecExamen ? { examen, annee: Number(annee) } : {}),
        publicId,
      })
      onDone(data)
    } catch (err) {
      setErreur(message(err, "L'envoi a échoué. Réessayez."))
      setEtat('saisie')
    }
  }

  return (
    <div className="cy-sheet-wrap bib-envoi" role="dialog" aria-modal="true" aria-label="Ajouter un document" onClick={() => !occupe && onClose()}>
      <form className="bib-form" onSubmit={valider} onClick={(e) => e.stopPropagation()}>
        <div className="bib-form-head">
          <b>Ajouter un document</b>
          <button type="button" onClick={onClose} disabled={occupe} aria-label="Fermer">
            ✕
          </button>
        </div>

        <input
          ref={entree}
          type="file"
          accept="application/pdf,image/*"
          hidden
          onChange={(e) => choisir(e.target.files?.[0] ?? null)}
        />
        <button type="button" className="bib-pick" onClick={() => entree.current?.click()} disabled={occupe}>
          {fichier ? fichier.name : 'Choisir un PDF ou une photo'}
        </button>

        <label>
          <span>Titre</span>
          <input value={titre} onChange={(e) => setTitre(e.target.value)} maxLength={120} disabled={occupe} placeholder="Ex : Sujet BAC Maths 2024" />
        </label>

        <div className="bib-row">
          <label>
            <span>Cycle</span>
            <select value={cycleChoisi} onChange={(e) => setCycleChoisi(e.target.value as CycleCode)} disabled={occupe}>
              {cycles.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.nom}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Matière</span>
            <select value={matiere} onChange={(e) => setMatiere(e.target.value)} disabled={occupe}>
              {matieres.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="bib-row">
          <label>
            <span>Type</span>
            <select value={type} onChange={(e) => setType(e.target.value as TypeDocument)} disabled={occupe}>
              {(Object.keys(LIBELLES_TYPE) as TypeDocument[]).map((t) => (
                <option key={t} value={t}>
                  {LIBELLES_TYPE[t]}
                </option>
              ))}
            </select>
          </label>
          {avecExamen && (
            <label>
              <span>Année {examen}</span>
              <select value={annee} onChange={(e) => setAnnee(e.target.value)} disabled={occupe}>
                {annees.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {etat === 'envoi' && (
          <div className="bib-progress" aria-live="polite">
            <span style={{ width: `${progres}%` }} />
            <small>Envoi en cours... {progres} %</small>
          </div>
        )}
        {etat === 'classement' && <p className="bib-info">Enregistrement dans la bibliothèque...</p>}
        {erreur && <p className="bib-error">{erreur}</p>}

        <button type="submit" className="bib-submit" disabled={occupe}>
          {occupe ? 'Patientez...' : 'Ajouter à la bibliothèque'}
        </button>
      </form>
    </div>
  )
}
