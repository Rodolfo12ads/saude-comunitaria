# Atualização: busca, demonstração, início e visitas

## Antes de usar
1. Faça backup do Firestore e teste em ambiente de demonstração.
2. Atualize a versão local e instale dependências com npm install.
3. Execute node scripts/seed-dados.js atualizar-dados na raiz do projeto, com .env.local configurado. Use uma conta administradora ativa e aprovada. Confirme com ATUALIZAR.
4. Aguarde a mensagem de conclusão. A migração é repetível: somente escreve campos alterados. Ela lê os registros de moradores, visitas e atendimentos e pode consumir leituras/escritas do Firestore.
5. Execute npm run build, npm run dev e teste as quatro mudanças. Para Android, execute npx cap sync android e npx cap open android.

A busca utiliza os campos nomeBusca e moradorNomeBusca, preenchidos por essa migração e nos novos registros. É uma busca pelo início do nome, com acentos e capitalização ignorados. Registros antigos sem o índice não aparecem na busca até a migração terminar.

O script atualiza somente o índice de busca em dados não demonstrativos. Os textos e documentos de exemplo são ajustados apenas quando o ID e a marca de demonstração correspondem ao gerador original; a marca Demonstração permanece visível. Os CPFs gerados são deliberadamente inválidos, não são documentos reais. Não rode seed ou cleanup para fazer a migração: esses comandos têm outras finalidades.

As triagens ficam na coleção atendimentos, vinculadas por visitaId. A migração associa somente registros gerados pelo script original com IDs correspondentes, mesmo morador e visita realizada. Não presume vínculos de registros reais existentes. A edição do motivo/data preserva GPS, assinatura, foto, morador e status. A edição e criação de triagem e a edição da visita gravam a auditoria no mesmo lote.

No início, deslize para baixo partindo do topo da tela, ou gire a roda do mouse para cima no topo, para atualizar indicadores e atendimentos recentes.

## Validação
- Busque maria, MARIA e nomes com/sem acento; selecione um morador em nova visita e atendimento.
- Confirme a identificação Demonstração e os textos revisados.
- Teste o gesto no Android e a roda do mouse no navegador.
- Abra visita realizada, consulte triagem, edite motivo e atendimento; verifique o histórico e a auditoria.
- Verifique que as regras publicadas do Firestore permitem apenas usuários ativos e aprovados e que agentes não conseguem alterar o próprio perfil. Este pacote não altera as regras.
