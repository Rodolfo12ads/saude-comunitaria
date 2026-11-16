# Saúde Comunitária Pro

Versão completa em React Vite + Firebase.

## Incluído
- Moradores com foto, CPF/CNS único e validado, CEP automático, vacinação, medicamentos, gestante, acamado e deficiência.
- Histórico de atendimentos e visitas dentro do morador.
- Visitas com GPS, data/hora automática, foto e assinatura digital.
- Dashboard com moradores, idosos, gestantes, hipertensos, diabéticos e visitas pendentes.
- Administração com aprovar/bloquear usuário, alterar perfil e reset de senha por e-mail.
- Auditoria de ações.
- Backup manual em JSON.
- Regras Firestore por perfil no arquivo FIRESTORE_RULES.txt.

## Rodar
```bash
npm install
npm run dev
```

## Firebase
Crie `.env` baseado no `.env.example`, ative Authentication E-mail/senha e Google se desejar.

## Observação
Fotos estão em Base64 para protótipo/TCC. Para produção, use Firebase Storage.
