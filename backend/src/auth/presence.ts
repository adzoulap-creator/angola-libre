export const EN_LIGNE_MS = 3 * 60 * 1000

export const estEnLigne = (derniere: Date | null | undefined) =>
  !!derniere && Date.now() - new Date(derniere).getTime() < EN_LIGNE_MS
