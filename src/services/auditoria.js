import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";
export async function registrarAuditoria({
  user,
  acao,
  entidade,
  entidadeId,
  detalhes = {},
}) {
  try {
    await addDoc(collection(db, "auditoria"), {
      acao,
      entidade,
      entidadeId: entidadeId || null,
      detalhes,
      usuarioId: user?.uid || null,
      usuarioNome: user?.displayName || user?.email || "Usuário",
      usuarioEmail: user?.email || "",
      criadoEm: serverTimestamp(),
    });
  } catch (e) {
    console.error("Erro auditoria:", e);
  }
}
