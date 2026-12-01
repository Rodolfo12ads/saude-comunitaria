import React from 'react';
import { BarChart3, ClipboardList, Database } from 'lucide-react';
const images = { '/': 'dashboard', '/moradores': 'moradores', '/atendimentos': 'atendimentos', '/visitas': 'visitas', '/alertas': 'alertas', '/admin': 'admin' };
const symbols = { '/relatorios': BarChart3, '/auditoria': ClipboardList, '/backup': Database };
export function BrandIcon({ className = '' }) {
  return <img className={`sc-brand-img ${className}`} src={`${import.meta.env.BASE_URL}brand-icon.png`} alt="" aria-hidden="true" />;
}
export function ModuleIcon({ path, className = '' }) {
  const image = images[path];
  const Symbol = symbols[path];
  return image ? <img className={`sc-module-img ${className}`} src={`${import.meta.env.BASE_URL}page-icons/${image}.png`} alt="" aria-hidden="true"/> : Symbol ? <span className={`sc-module-symbol ${className}`} aria-hidden="true"><Symbol size={20}/></span> : <BrandIcon className={className}/>;
}
