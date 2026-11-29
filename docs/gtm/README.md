# Rascunho GTM da LP (NÃO PUBLICADO)

`rascunho-conversoes-lp.json` é um rascunho para o contêiner `GTM-MNHZG36Q`. **Nada foi importado nem publicado.** O Marcos revisa, preenche e publica.

## O que tem
- Tag de conversão do Google Ads (`AW-16574881068`, rótulo = `PREENCHER_ROTULO_DA_CONVERSAO`).
- Tag do Meta Pixel com o evento `Lead` (ID = `PREENCHER_ID_DO_PIXEL`).
- Gatilhos nos eventos `whatsapp_click` e `generate_lead` do dataLayer, e variáveis `cta_id`, `plano`, `ref`.
- As duas tags exigem consentimento de anúncios (`ad_storage`).

## Antes de publicar
1. **Consentimento de anúncios:** o banner da LP só pergunta sobre análise (GA4/Clarity) e mantém `ad_storage` sempre negado. Com isso as duas tags **nunca vão disparar**. Para medir conversão de anúncios é preciso decidir uma opção de consentimento de anúncios no banner e atualizar a política de privacidade (hoje ela diz que não há pixel de remarketing). Isso não foi mexido neste PR.
2. **Meta Pixel:** usar o template "Facebook Pixel" da Galeria de modelos do GTM. HTML personalizado com `fbq(...)` inline é bloqueado pela CSP da LP. A CSP já libera `connect.facebook.net`, `facebook.com` e os domínios do Google Ads.
3. Importar com "Mesclar" (nunca "Substituir"), preencher o rótulo e o ID, testar no Preview e só então publicar.
4. `generate_lead` não dispara na LP: o pré-diagnóstico por formulário é concluído no blog (o blog só tem links de WhatsApp e e-mail, sem API para receber POST). O evento só passa a existir se o blog emitir `generate_lead`.
5. Marcar `whatsapp_click` e `generate_lead` como eventos principais no GA4 (Cowork, pelo painel).
