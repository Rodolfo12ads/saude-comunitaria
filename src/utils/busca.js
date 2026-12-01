// Índice de nomes compatível com consultas de prefixo no Firestore.
export function normalizarNome(value = '') {
  return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('pt-BR').trim().replace(/\s+/g, ' ');
}
