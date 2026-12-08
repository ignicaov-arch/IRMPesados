# IRM System

Sistema operacional interno para gestão comercial de vendas de máquinas pesadas (fichas pré-aprovadas em diante).

## Recursos Principais

- **Kanban Operacional (6 etapas):** Ficha Pré-Aprovada, Documentação, Estruturação, Contrato, 1º Pagamento e Liberado / Entregue.
- **Numeração Automática:** Tickets sequenciais (`IRM-YYYY-NNNN`) gerados de forma atômica no Cloudflare D1.
- **4 Pilares em Cada Ficha:** Primeiro Pagamento do Cliente, Documentação do Cliente, Contrato de Cliente e Toda Estruturação, todos com cofre de fotos e PDFs no Cloudflare R2.
- **Arquitetura 100% Cloudflare:** Pages + Pages Functions + D1 + R2 + KV + Worker agendado de manutenção.

## Scripts

```bash
npm run dev
npm run lint
npm run typecheck
npm test
npm run build
```
