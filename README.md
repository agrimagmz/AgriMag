🌱 AgriMag — Infraestrutura e Arquitetura Técnica

Bem-vindo ao repositório oficial da plataforma AgriMag (agrimag.co.mz). Este documento serve como um guia rápido para a equipa e para a administração compreenderem como a nossa estrutura digital está organizada.

🔐 Centralização e Propriedade

Todos os serviços e ferramentas críticas da plataforma estão centralizados e vinculados à conta oficial da empresa:

Conta Principal: agrimagmz@gmail.com

Esta abordagem garante que a AgriMag mantenha total propriedade, segurança, continuidade e autonomia sobre os seus ativos digitais, independentemente de alterações na equipa técnica.

🛠️ Arquitetura da Plataforma

A infraestrutura do site está dividida em três pilares principais que trabalham em conjunto:

1. GitHub — Repositório de Código ("O Cofre")

Função: Armazenamento seguro de todo o código-fonte do projeto e histórico completo de versões.

Importância: Permite acompanhar todas as atualizações e correções feitas no sistema. Caso seja necessária uma intervenção futura por qualquer outro técnico, todo o código estará devidamente organizado e acessível aqui.

2. Firebase — Alojamento (Hosting)

Função: Servidor onde a aplicação web está hospedada.

Importância: Mantém o site online, rápido e disponível 24 horas por dia para todos os visitantes e utilizadores.

3. Cloudflare — Gestão de DNS e Segurança

Função: Intermediação entre o domínio oficial (agrimag.co.mz) e os servidores do Firebase.

Importância: Gere os registos de DNS, acelera o carregamento das páginas (CDN) e fornece uma camada extra de proteção e certificados de segurança (SSL/HTTPS).

💰 Custos de Operação

Plano Atual: Gratuito (Free Tier) em todas as plataformas acima mencionadas (GitHub, Firebase e Cloudflare).

Objetivo: A arquitetura foi desenhada para operar com custo zero de infraestrutura pelo maior tempo possível, mantendo alta performance e escalabilidade conforme o crescimento do tráfego da AgriMag.

Documentação mantida pela Equipa Técnica — AgriMag.
