export function limparNumeros(v = "") {
  return String(v).replace(/\D/g, "");
}
export function validarCPF(cpf) {
  cpf = limparNumeros(cpf);
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false;
  let s = 0;
  for (let i = 0; i < 9; i++) s += Number(cpf[i]) * (10 - i);
  let r = (s * 10) % 11;
  if (r === 10) r = 0;
  if (r !== Number(cpf[9])) return false;
  s = 0;
  for (let i = 0; i < 10; i++) s += Number(cpf[i]) * (11 - i);
  r = (s * 10) % 11;
  if (r === 10) r = 0;
  return r === Number(cpf[10]);
}
export function validarCNS(cns) {
  cns = limparNumeros(cns);
  if (cns.length !== 15) return false;
  let s = 0;
  for (let i = 0; i < 15; i++) s += Number(cns[i]) * (15 - i);
  return s % 11 === 0;
}
export function formatarCep(v) {
  const cep = limparNumeros(v).slice(0, 8);
  return cep.length <= 5 ? cep : `${cep.slice(0, 5)}-${cep.slice(5)}`;
}
export function formatarCPF(v) {
  const cpf = limparNumeros(v).slice(0, 11);
  return cpf
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}
export function formatarCNS(v) {
  const c = limparNumeros(v).slice(0, 15);
  return c
    .replace(/^(\d{3})(\d)/, "$1 $2")
    .replace(/^(\d{3})\s(\d{4})(\d)/, "$1 $2 $3")
    .replace(/^(\d{3})\s(\d{4})\s(\d{4})(\d)/, "$1 $2 $3 $4");
}
export function formatarDocumento(v) {
  return limparNumeros(v).length <= 11 ? formatarCPF(v) : formatarCNS(v);
}
export function calcularIdade(d) {
  if (!d) return null;
  const n = new Date(d);
  if (Number.isNaN(n.getTime())) return null;
  const h = new Date();
  let i = h.getFullYear() - n.getFullYear();
  const m = h.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && h.getDate() < n.getDate())) i--;
  return i;
}
export function arquivoParaBase64(file) {
  return new Promise((res, rej) => {
    if (!file) {
      res("");
      return;
    }
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}
export function dataHoraLocalISO() {
  const a = new Date();
  const local = new Date(a.getTime() - a.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}
export function baixarJSON(nome, dados) {
  const blob = new Blob([JSON.stringify(dados, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  a.click();
  URL.revokeObjectURL(url);
}
