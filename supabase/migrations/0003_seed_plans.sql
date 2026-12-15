-- ===========================================================================
-- SELAH — 0003 catálogo de planos
-- ===========================================================================
insert into public.plans (id, tier, name, description, price_cents, interval, features, ai_monthly_quota, sort_order)
values
  ('free', 'free', 'Gratuito',
   'Experimente a rotina SELAH sem compromisso.',
   0, 'MONTHLY',
   '["3 devocionais por semana","1 jornada demonstrativa","Diário de oração com até 10 registros","Progresso semanal"]'::jsonb,
   3, 0),

  ('individual', 'individual', 'SELAH Individual',
   'Para quem quer construir uma rotina espiritual consistente.',
   1490, 'MONTHLY',
   '["Devocionais diários ilimitados","Planos de leitura bíblica","Diário de oração completo","Todas as jornadas espirituais","Histórico e retrospectivas"]'::jsonb,
   40, 1),

  ('family', 'family', 'SELAH Família',
   'A experiência completa para o núcleo familiar.',
   2490, 'MONTHLY',
   '["Tudo do plano Individual","Experiências em família","Devocionais para casais","SELAH Kids","Atividades e desafios familiares","Calendário familiar","Histórico compartilhado"]'::jsonb,
   120, 2),

  ('premium', 'premium', 'SELAH Premium',
   'Personalização profunda com inteligência artificial.',
   3490, 'MONTHLY',
   '["Tudo do plano Família","Devocionais gerados sob medida","Jornadas personalizadas com IA","Planos de leitura personalizados","Retrospectivas espirituais mensais","Experiências exclusivas"]'::jsonb,
   400, 3)
on conflict (id) do update set
  name = excluded.name,
  description = excluded.description,
  price_cents = excluded.price_cents,
  features = excluded.features,
  ai_monthly_quota = excluded.ai_monthly_quota,
  sort_order = excluded.sort_order;
