// Saved on the customer's current browser so a repeat QR visit can reopen a card.
export function savedCards(programId) {
  try { return JSON.parse(localStorage.getItem("brewstamp-cards:"+programId) || "[]"); }
  catch { return []; }
}

export function rememberCard(programId, card) {
  try {
    const list = savedCards(programId).filter(c=>c.id!==card.id);
    localStorage.setItem("brewstamp-cards:"+programId, JSON.stringify([{id:card.id, name:card.customer},...list]));
  } catch {}
}
