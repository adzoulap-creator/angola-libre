import { infosRessource, type Ressource } from './bibliotheque'

export function CarteDocument({ ressource, onOpen }: { ressource: Ressource; onOpen: (r: Ressource) => void }) {
  return (
    <button type="button" className="bib-doc" onClick={() => onOpen(ressource)}>
      <span className="bib-cover">
        <img src={ressource.couverture} alt="" loading="lazy" />
      </span>
      <span className="bib-doc-text">
        <b>{ressource.titre}</b>
        <small>{infosRessource(ressource)}</small>
        <em>Ouvrir</em>
      </span>
    </button>
  )
}

export function CarteImage({ ressource, onOpen }: { ressource: Ressource; onOpen: (r: Ressource) => void }) {
  return (
    <button type="button" className="bib-img" onClick={() => onOpen(ressource)}>
      <span className="bib-img-box">
        <img src={ressource.couverture} alt={ressource.titre} loading="lazy" />
      </span>
      <b>{ressource.titre}</b>
      <small>{infosRessource(ressource)}</small>
    </button>
  )
}
