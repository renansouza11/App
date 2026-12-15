-- ===========================================================================
-- SELAH — 0004 conteúdo editorial inicial
--
-- IMPORTANTE SOBRE TEXTO BÍBLICO:
-- Os trechos abaixo seguem a tradução de João Ferreira de Almeida em edição
-- de domínio público (Revista e Corrigida, 1898/1911). O campo
-- scripture_version registra isso explicitamente. Antes do lançamento
-- comercial, confirme a situação de direitos com assessoria jurídica ou
-- substitua por uma tradução devidamente licenciada — o schema foi desenhado
-- para que a troca seja um UPDATE, sem alteração de código.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- Devocionais
-- ---------------------------------------------------------------------------
insert into public.devotionals
  (slug, title, theme, audience, scripture_reference, scripture_text, context, reflection,
   practical_application, reflection_question, suggested_prayer, reading_minutes, tags, is_premium, publish_on)
values
('o-descanso-que-restaura', 'O descanso que restaura', 'Descanso', 'individual',
 'Salmos 23:1-3',
 'O SENHOR é o meu pastor; nada me faltará. Deitar-me faz em verdes pastos, guia-me mansamente a águas tranquilas. Refrigera a minha alma; guia-me pelas veredas da justiça por amor do seu nome.',
 'Davi escreve como alguém que conheceu de perto o ofício de pastorear. Ele sabia o custo de conduzir um rebanho por terrenos áridos e o alívio de encontrar água parada — a única que uma ovelha bebe sem medo.',
 'Há uma diferença entre parar e descansar. Parar é ausência de movimento; descansar é presença de confiança. O salmo não descreve uma vida sem vales, mas uma vida conduzida. O pastor não retira a ovelha do caminho difícil: ele caminha junto, escolhe o ritmo e sabe onde ficam as águas tranquilas. Talvez o cansaço que você sente hoje não seja falta de tempo, mas excesso de autossuficiência — a tentativa de ser, ao mesmo tempo, a ovelha e o pastor.',
 'Antes de abrir o celular hoje, reserve três minutos em silêncio. Não peça nada. Apenas reconheça, em voz baixa, uma área da sua vida em que você tem tentado se conduzir sozinho.',
 'Em que área da sua vida você tem sido pastor de si mesmo?',
 'Senhor, reconheço o meu cansaço e entrego a direção que insisti em segurar. Conduz o meu ritmo hoje. Mostra-me onde estão as águas tranquilas que já preparaste. Amém.',
 5, array['descanso','confianca','salmos'], false, current_date),

('o-valor-do-perdao', 'O valor do perdão', 'Perdão', 'family',
 'Efésios 4:32',
 'Antes sede uns para com os outros benignos, misericordiosos, perdoando-vos uns aos outros, como também Deus vos perdoou em Cristo.',
 'Paulo escreve a uma igreja formada por pessoas de origens muito diferentes, que precisavam aprender a conviver. O perdão aparece não como sentimento, mas como prática comunitária.',
 'Em casa, as ofensas raramente são grandes. São pequenas: a palavra atravessada no fim do dia, a promessa esquecida, o tom que não precisava ser aquele. O perdão familiar não costuma exigir gestos heroicos — exige constância. Perdoar "como Deus perdoou" significa não guardar um registro. Em muitas famílias, o conflito não é resolvido, apenas arquivado; e um arquivo cheio pesa.',
 'Hoje, cada integrante escolhe uma pequena mágoa guardada e a entrega em voz alta, sem explicar quem errou. Só a entrega.',
 'Existe algo pequeno que ficou guardado entre nós nesta semana?',
 'Pai, ensina a nossa casa a perdoar antes que a noite chegue. Que o perdão seja o idioma que as nossas crianças aprendem ouvindo. Amém.',
 7, array['perdao','familia','relacionamentos'], false, current_date),

('quando-a-oracao-parece-silencio', 'Quando a oração parece silêncio', 'Oração', 'individual',
 'Salmos 13:1-2',
 'Até quando te esquecerás de mim, SENHOR? Para sempre? Até quando esconderás de mim o teu rosto? Até quando consultarei com a minha alma, tendo tristeza no meu coração cada dia?',
 'O Salmo 13 é uma das orações mais honestas da Bíblia. Davi não suaviza a pergunta nem pede desculpas por fazê-la.',
 'A Escritura abre espaço para a pergunta sem resposta. Isso diz algo importante sobre o tipo de relação que Deus propõe: uma em que a dúvida não precisa ser escondida para ser aceita. O salmo não termina em desespero, mas também não finge que a espera foi curta. Entre a pergunta e a confiança há seis versículos — e provavelmente muitos dias.',
 'Escreva no seu diário de oração uma pergunta que você ainda não teve coragem de formular. Não tente respondê-la hoje.',
 'Qual pergunta você tem evitado levar a Deus?',
 'Senhor, não entendo o teu silêncio, mas escolho continuar falando contigo dentro dele. Sustenta a minha confiança enquanto espero. Amém.',
 6, array['oracao','duvida','salmos'], false, null),

('o-que-construimos-juntos', 'O que construímos juntos', 'Casamento', 'couple',
 'Eclesiastes 4:9-10',
 'Melhores são dois do que um, porque têm melhor paga do seu trabalho. Porque se um cair, o outro levanta o seu companheiro; mas ai do que estiver só; pois, caindo, não haverá outro que o levante.',
 'O Eclesiastes observa a vida com realismo quase incômodo. Neste trecho, o autor avalia o valor prático da companhia.',
 'O texto não romantiza a união: ele a justifica pela queda. A pergunta que o versículo faz a um casal não é "vocês se amam?", mas "quem levanta quem?". Casamentos resistentes não são os que caem menos, e sim os que desenvolveram o hábito de estender a mão antes que o outro peça.',
 'Reservem dez minutos hoje. Cada um responde: "esta semana, eu precisei de você e não pedi".',
 'Em que momento desta semana você precisou do outro e não disse?',
 'Senhor, obrigado por não nos deixares sozinhos. Ensina-nos a pedir ajuda cedo e a oferecê-la sem cobrança. Amém.',
 6, array['casamento','uniao','eclesiastes'], true, null),

('gratidao-que-enxerga', 'Gratidão que enxerga', 'Gratidão', 'individual',
 '1 Tessalonicenses 5:18',
 'Em tudo dai graças, porque esta é a vontade de Deus em Cristo Jesus para convosco.',
 'Paulo escreve a uma comunidade jovem, sob pressão externa, e inclui a gratidão entre as instruções finais da carta.',
 'O texto diz "em tudo", não "por tudo". A diferença é decisiva. Gratidão não é fingir que a dor é boa; é treinar o olhar para enxergar o que permanece de pé no meio dela. Quem só agradece quando tudo vai bem não desenvolveu gratidão — desenvolveu entusiasmo, que é mais frágil.',
 'Liste três coisas concretas desta semana. Nada genérico: nomes, horários, detalhes.',
 'O que permaneceu de pé nesta semana que você ainda não agradeceu?',
 'Senhor, treina o meu olhar. Que eu veja hoje aquilo que a pressa apagou. Amém.',
 4, array['gratidao','rotina'], false, null),

('ensinar-pelo-que-se-vive', 'Ensinar pelo que se vive', 'Paternidade', 'family',
 'Deuteronômio 6:6-7',
 'E estas palavras, que hoje te ordeno, estarão no teu coração; e as intimarás a teus filhos, e delas falarás assentado em tua casa, e andando pelo caminho, e deitando-te, e levantando-te.',
 'A instrução é dada a uma geração prestes a se estabelecer em uma terra nova, com o risco de perder a memória da própria fé.',
 'O texto não pede uma aula. Pede conversa em trânsito: sentado, andando, deitando, levantando. A fé que atravessa gerações raramente é transmitida em momentos solenes; ela escorre pelas frestas do dia comum. Antes de "intimar a teus filhos", o texto diz "estarão no teu coração" — a ordem importa. Não se transmite o que não se habita.',
 'Escolha um trajeto curto do dia (o caminho da escola, o jantar) e, sem transformar em lição, conte uma coisa que você aprendeu com Deus esta semana.',
 'Que momento comum do dia pode virar um espaço de conversa sobre fé?',
 'Pai, que a nossa casa ensine mais pelo que vive do que pelo que fala. Amém.',
 6, array['filhos','familia','deuteronomio'], false, null),

('a-coragem-de-recomecar', 'A coragem de recomeçar', 'Recomeço', 'individual',
 'Lamentações 3:22-23',
 'As misericórdias do SENHOR são a causa de não sermos consumidos, porque as suas misericórdias não têm fim; novas são cada manhã; grande é a tua fidelidade.',
 'Lamentações é escrito diante de uma cidade destruída. O capítulo 3 é o ponto em que o lamento se vira para a esperança sem negar a ruína.',
 'A promessa não é de que não haverá perdas, mas de que a manhã seguinte não herda a dívida da anterior. Muita gente carrega para hoje a condenação de ontem, como se a misericórdia tivesse validade vencida. O texto desmonta isso com uma frase simples: novas a cada manhã.',
 'Nomeie uma falha que você continua pagando mentalmente e declare, em voz alta, que hoje é uma manhã nova.',
 'O que de ontem você ainda está carregando para hoje?',
 'Senhor, recebo a misericórdia desta manhã. Que eu não viva o dia de hoje pagando por ontem. Amém.',
 5, array['recomeco','misericordia','esperanca'], false, null),

('o-primeiro-passo-da-fe', 'O primeiro passo da fé', 'Fé', 'kids',
 'Hebreus 11:1',
 'Ora, a fé é o firme fundamento das coisas que se esperam, e a prova das coisas que se não veem.',
 'A carta aos Hebreus apresenta uma lista de pessoas comuns que confiaram em Deus antes de ver o resultado.',
 'Ter fé é como acender a lanterna numa trilha à noite: a luz não mostra o caminho inteiro, mostra o próximo passo. Deus costuma iluminar um passo de cada vez — não porque queira esconder algo, mas porque a confiança se aprende caminhando.',
 'Desenhe um caminho com pedras. Em cada pedra, escreva uma coisa que você quer pedir coragem a Deus.',
 'Qual é o próximo passo que você precisa de coragem para dar?',
 'Deus, obrigado por caminhar comigo. Me dá coragem para o próximo passo. Amém.',
 4, array['fe','criancas','coragem'], false, null)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Jornadas espirituais
-- ---------------------------------------------------------------------------
insert into public.spiritual_journeys (slug, title, subtitle, description, objective, audience, duration_days, tags, is_premium, sort_order)
values
('7-dias-de-oracao-em-familia', '7 dias de oração em família',
 'Uma semana para transformar a oração em hábito doméstico',
 'Sete encontros curtos — de dez a quinze minutos — pensados para famílias que querem começar a orar juntas sem constrangimento e sem roteiro rígido.',
 'Estabelecer um momento diário de oração compartilhada entre os integrantes da casa.',
 'family', 7, array['oracao','familia','iniciante'], false, 1),

('21-dias-de-gratidao', '21 dias de gratidão',
 'Treine o olhar para enxergar o que já está ali',
 'Três semanas de exercícios curtos de gratidão, com registros guiados e uma retrospectiva ao final.',
 'Desenvolver gratidão como prática diária e não como reação a boas notícias.',
 'individual', 21, array['gratidao','habito'], false, 2),

('14-dias-de-uniao-no-casamento', '14 dias de união no casamento',
 'Duas semanas de conversas que vocês vêm adiando',
 'Catorze encontros para casais, cada um com uma leitura breve, uma pergunta honesta e um gesto prático.',
 'Fortalecer a comunicação e a vida espiritual do casal.',
 'couple', 14, array['casamento','comunicacao'], true, 3),

('30-dias-fortalecendo-a-fe', '30 dias fortalecendo a fé',
 'Um mês de fundamentos para quem quer firmar o que crê',
 'Trinta leituras sequenciais sobre os alicerces da fé cristã, com aplicação prática diária.',
 'Consolidar os fundamentos da fé e criar constância na leitura bíblica.',
 'individual', 30, array['fe','fundamentos'], true, 4),

('14-dias-nos-salmos', '14 dias nos Salmos',
 'Aprenda a orar com as palavras que a Escritura já oferece',
 'Duas semanas percorrendo salmos de lamento, confiança e louvor.',
 'Ampliar o vocabulário de oração a partir dos Salmos.',
 'individual', 14, array['salmos','oracao'], false, 5),

('7-dias-de-comunhao-familiar', '7 dias de comunhão familiar',
 'Sete gestos simples para reaproximar a casa',
 'Uma semana de atividades curtas que reconstroem a convivência entre os integrantes da família.',
 'Criar momentos intencionais de convivência e escuta dentro de casa.',
 'family', 7, array['familia','convivencia'], false, 6)
on conflict (slug) do nothing;

-- Etapas da jornada "7 dias de oração em família"
insert into public.journey_steps (journey_id, day_number, title, scripture_reference, scripture_text, content, reflection_question, activity, suggested_prayer)
select j.id, s.day_number, s.title, s.ref, s.verse, s.content, s.question, s.activity, s.prayer
from public.spiritual_journeys j,
(values
 (1, 'Começar sem fórmula', 'Mateus 6:7',
  'E, orando, não useis de vãs repetições, como os gentios, que pensam que por muito falarem serão ouvidos.',
  'O primeiro obstáculo da oração em família costuma ser a vergonha. Ninguém quer orar errado na frente de quem convive com a gente todos os dias. Jesus desarma isso logo no início: não é a eloquência que é ouvida. Comecem pequeno — uma frase por pessoa é suficiente para o primeiro dia.',
  'O que te deixa constrangido na hora de orar em voz alta?',
  'Cada integrante completa a frase: "Senhor, hoje eu preciso de...". Uma frase, sem explicar.',
  'Senhor, tira de nós o medo de orar errado. Amém.'),
 (2, 'Agradecer antes de pedir', 'Filipenses 4:6',
  'Não estejais inquietos por coisa alguma; antes as vossas petições sejam em tudo conhecidas diante de Deus, pela oração e súplica, com ação de graças.',
  'A ordem do versículo é intencional: ação de graças acompanha a petição. Quando a família começa agradecendo, o pedido deixa de soar como cobrança e passa a soar como conversa.',
  'O que aconteceu hoje que merece um obrigado?',
  'Antes de qualquer pedido, cada um agradece por algo específico do dia de hoje.',
  'Pai, obrigado pelo que recebemos hoje, mesmo pelo que não percebemos. Amém.'),
 (3, 'Orar pelos nomes', 'Tiago 5:16',
  'Confessai as vossas culpas uns aos outros, e orai uns pelos outros, para que sareis.',
  'Orar genericamente é confortável. Orar por nomes expõe. Hoje a família ora por pessoas específicas — de preferência alguém que não está na sala.',
  'Quem precisa de oração e provavelmente não sabe disso?',
  'Cada integrante escolhe uma pessoa e ora por ela em voz alta, dizendo o nome.',
  'Senhor, cuida das pessoas que colocamos diante de ti hoje. Amém.'),
 (4, 'O silêncio também é oração', 'Salmos 46:10',
  'Aquietai-vos, e sabei que eu sou Deus.',
  'Famílias barulhentas podem aprender a ficar em silêncio juntas. Dois minutos sem palavra alguma parecem longos no começo — e é exatamente esse o exercício.',
  'Como a sua família lida com o silêncio?',
  'Dois minutos de silêncio em conjunto. Ao final, cada um diz uma palavra apenas.',
  'Deus, ensina-nos a ouvir. Amém.'),
 (5, 'Pedir perdão em voz alta', 'Efésios 4:26',
  'Irai-vos, e não pequeis; não se ponha o sol sobre a vossa ira.',
  'O quinto dia é o mais difícil. Pedir perdão dentro de casa custa mais do que fora dela, porque não há plateia para impressionar.',
  'Existe algo que precisa ser dito hoje antes do sol se pôr?',
  'Quem quiser, pede perdão por algo pequeno desta semana. Ninguém é obrigado.',
  'Pai, que o perdão circule nesta casa com naturalidade. Amém.'),
 (6, 'Orar pelo que ainda não aconteceu', 'Provérbios 16:9',
  'O coração do homem considera o seu caminho, mas o SENHOR lhe dirige os passos.',
  'A oração também é um jeito de entregar o futuro. Hoje a família ora por decisões que ainda estão em aberto.',
  'Que decisão a nossa família precisa entregar?',
  'Escrevam juntos, em um papel, uma decisão em aberto. Guardem o papel.',
  'Senhor, dirige os nossos passos nas escolhas que ainda não fizemos. Amém.'),
 (7, 'Fechar e recomeçar', 'Salmos 103:17',
  'Mas a misericórdia do SENHOR é desde a eternidade e até a eternidade sobre aqueles que o temem.',
  'A última etapa não é um encerramento, é um combinado. Escolham juntos o horário fixo da oração familiar daqui para frente.',
  'Qual horário cabe de verdade na rotina da nossa casa?',
  'Definam dia, hora e duração. Anotem no calendário familiar do SELAH.',
  'Senhor, obrigado por esta semana. Sustenta o que começamos. Amém.')
) as s(day_number, title, ref, verse, content, question, activity, prayer)
where j.slug = '7-dias-de-oracao-em-familia'
on conflict (journey_id, day_number) do nothing;

-- ---------------------------------------------------------------------------
-- Planos de leitura
-- ---------------------------------------------------------------------------
insert into public.reading_plans (slug, title, description, duration_days, audience, readings, is_premium)
values
('evangelho-de-joao-21-dias', 'Evangelho de João em 21 dias',
 'Um capítulo por dia, com uma nota curta de contexto.', 21, 'individual',
 '[{"day":1,"reference":"João 1","note":"O Verbo que se fez carne."},
   {"day":2,"reference":"João 2","note":"O primeiro sinal, em uma festa de casamento."},
   {"day":3,"reference":"João 3","note":"A conversa noturna com Nicodemos."},
   {"day":4,"reference":"João 4","note":"A mulher samaritana e a água viva."},
   {"day":5,"reference":"João 5","note":"A cura em Betesda."}]'::jsonb,
 false),
('salmos-para-a-noite', 'Salmos para a noite',
 'Catorze salmos curtos para encerrar o dia.', 14, 'individual',
 '[{"day":1,"reference":"Salmos 4","note":"Em paz me deitarei."},
   {"day":2,"reference":"Salmos 23","note":"O pastor conduz."},
   {"day":3,"reference":"Salmos 91","note":"Abrigo e refúgio."}]'::jsonb,
 false),
('proverbios-em-familia', 'Provérbios em família',
 'Trinta leituras curtas com perguntas para conversar à mesa.', 30, 'family',
 '[{"day":1,"reference":"Provérbios 1","note":"O começo do conhecimento."},
   {"day":2,"reference":"Provérbios 3","note":"Confiar de todo o coração."}]'::jsonb,
 true)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- Atividades familiares
-- ---------------------------------------------------------------------------
insert into public.family_activities
 (slug, title, theme, description, scripture_reference, guardian_reflection, conversation_question,
  activity_instructions, suggested_prayer, age_ranges, duration_minutes, kind, is_premium)
values
('caixa-do-perdao', 'A caixa do perdão', 'Perdão',
 'Uma atividade curta para ensinar que mágoas guardadas pesam.',
 'Efésios 4:32',
 'Crianças aprendem perdão observando adultos pedirem perdão. Antes de conduzir a atividade, pense em algo pequeno pelo qual você pode se desculpar hoje.',
 'O que é mais difícil: pedir perdão ou perdoar?',
 'Cada pessoa escreve em um papel uma mágoa pequena, sem assinar. Todos colocam na mesma caixa. Juntos, fechem a caixa e orem. Ao final, descartem os papéis sem ler.',
 'Pai, ensina a nossa casa a não guardar o que machuca. Amém.',
 array['6-9','10-12','13-17','18+'], 20, 'atividade', false),

('jantar-das-perguntas', 'O jantar das perguntas', 'Convivência',
 'Transforme um jantar comum em uma conversa de verdade.',
 'Deuteronômio 6:7',
 'Conversas profundas raramente acontecem quando são anunciadas. Deixe as perguntas sobre a mesa e permita que o jantar siga normalmente.',
 'Qual foi o melhor e o pior momento da sua semana?',
 'Escreva cinco perguntas em papéis e coloque em um pote no centro da mesa. Cada pessoa sorteia uma durante o jantar.',
 'Senhor, obrigado por esta mesa e por quem está ao redor dela. Amém.',
 array['6-9','10-12','13-17','18+'], 30, 'conversa', false),

('desafio-dos-sete-obrigados', 'Desafio dos sete obrigados', 'Gratidão',
 'Um desafio semanal de gratidão para toda a casa.',
 '1 Tessalonicenses 5:18',
 'Gratidão em família funciona melhor quando é específica. Evite agradecimentos genéricos.',
 'Por quem na nossa família você é grato esta semana?',
 'Durante sete dias, cada integrante agradece a outro integrante por algo específico. Registre no mural da família.',
 'Pai, obrigado por cada pessoa desta casa. Amém.',
 array['6-9','10-12','13-17','18+'], 10, 'desafio', true)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- SELAH Kids
-- ---------------------------------------------------------------------------
insert into public.kids_contents (slug, title, kind, value_theme, age_range, summary, body, questions, scripture_reference, is_premium)
values
('davi-e-golias', 'Davi e o gigante', 'historia', 'coragem', '6-9',
 'Um menino pequeno, um gigante enorme e uma coragem que não vinha do tamanho.',
 'Davi era o menor da família. Cuidava das ovelhas enquanto seus irmãos mais velhos iam para a guerra. Quando chegou ao acampamento, todos estavam com medo de um guerreiro gigante chamado Golias. Davi olhou para o gigante e não pensou "ele é grande demais para mim". Pensou "ele é grande demais para escapar". Davi pegou cinco pedras, uma funda, e foi. Não porque fosse forte — porque confiava em Deus. O gigante caiu.',
 '[{"prompt":"O que Davi cuidava antes da batalha?","options":["Ovelhas","Cavalos","Navios"],"answerIndex":0,"explanation":"Davi era pastor de ovelhas."},
   {"prompt":"De onde vinha a coragem de Davi?","options":["Do tamanho dele","Da confiança em Deus","Da armadura"],"answerIndex":1,"explanation":"Davi confiava em Deus, não na própria força."}]'::jsonb,
 '1 Samuel 17', false),

('quiz-da-gratidao', 'Quiz: o que é gratidão?', 'quiz', 'gratidao', '6-9',
 'Um quiz rápido para entender o que significa agradecer.',
 null,
 '[{"prompt":"Gratidão é...","options":["Agradecer só quando ganhamos presentes","Perceber e agradecer o que já temos","Pedir mais coisas"],"answerIndex":1,"explanation":"Gratidão é enxergar o que já está ali."},
   {"prompt":"Podemos agradecer por coisas pequenas?","options":["Sim","Não, só por coisas grandes"],"answerIndex":0,"explanation":"As coisas pequenas também são presentes."}]'::jsonb,
 '1 Tessalonicenses 5:18', false),

('a-ovelha-perdida', 'A ovelha que se perdeu', 'historia', 'amor', '6-9',
 'Um pastor deixa noventa e nove para procurar uma.',
 'Um pastor tinha cem ovelhas. Uma se perdeu. Ele poderia ter pensado: "tenho noventa e nove, está bom". Mas não achou bom. Deixou as outras em segurança e foi procurar aquela. Procurou até encontrar. Quando achou, não ficou bravo — colocou a ovelha nos ombros e voltou feliz. Jesus contou essa história para explicar como Deus procura cada pessoa.',
 '[{"prompt":"Quantas ovelhas o pastor foi procurar?","options":["Uma","Dez","Nenhuma"],"answerIndex":0,"explanation":"Ele foi atrás da única que se perdeu."}]'::jsonb,
 'Lucas 15:4-6', true)
on conflict (slug) do nothing;
