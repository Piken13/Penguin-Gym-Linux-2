/* =====================================================================
   AVALIAÇÃO SEMANA 01 (04/01) — DADOS, GERADOR DETERMINÍSTICO (A/B/C),
   14 MISSÕES JOGÁVEIS (S1-01..S1-14), 12 BUGS, 40 DRILLS & SIMULADO
   Baseado integralmente no roteiro:
   "Preparação para a avaliação da Semana 01 (Linux) no Penguin Gym"
   ===================================================================== */
window.PG2 = window.PG2 || {};

(function () {
  /* -------------------------------------------------------------------
     GERADOR DETERMINÍSTICO DO AMBIENTE /home/aluno/lab/ (VARIANTES A/B/C)
     ------------------------------------------------------------------- */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const VARIANT_CONFIG = {
    A: {
      seed: 20270104,
      label: 'Variante A (Base)',
      dates: ['2026-12-26', '2026-12-27', '2026-12-28'],
      labDay: '2026-12-28',
      labModule: 'payment',
      simSizeSpec: '+1M',
      simSizeHuman: 'mais de 1 MB',
      simMtimeSpec: '-7',
      simMtimeHuman: 'nos últimos 7 dias',
      simNameSpec: '"*.log"',
      simCountLevel: 'WARN',
      simCountModule: 'auth',
      simTopLevel: 'ERROR',
      simTopN: 3,
      moduleWeights: [0.26, 0.34, 0.22, 0.18], // auth, payment, orders, search
    },
    B: {
      seed: 20270111,
      label: 'Variante B (+500k / +30d)',
      dates: ['2026-12-27', '2026-12-28', '2026-12-29'],
      labDay: '2026-12-29',
      labModule: 'orders',
      simSizeSpec: '+500k',
      simSizeHuman: 'mais de 500 KB',
      simMtimeSpec: '+30',
      simMtimeHuman: 'há mais de 30 dias',
      simNameSpec: '"*.log"',
      simCountLevel: 'ERROR',
      simCountModule: 'search',
      simTopLevel: 'WARN',
      simTopN: 3,
      moduleWeights: [0.18, 0.22, 0.36, 0.24],
    },
    C: {
      seed: 20270118,
      label: 'Variante C (-user / -iname)',
      dates: ['2026-12-28', '2026-12-29', '2026-12-30'],
      labDay: '2026-12-30',
      labModule: 'auth',
      simR1Mode: 'user',
      simR1User: 'devops',
      simSizeSpec: '-user devops',
      simSizeHuman: 'pertencentes ao dono devops',
      simR2Mode: 'iname',
      simR2Iname: '"*rel*"',
      simMtimeSpec: '-iname "*rel*"',
      simMtimeHuman: 'com "rel" no nome (ignorando maiúsculas/minúsculas)',
      simNameSpec: '"*rel*"',
      simCountLevel: 'ERROR',
      simCountModule: 'orders',
      simTopLevel: 'ERROR',
      simTopN: 3,
      moduleWeights: [0.35, 0.20, 0.27, 0.18],
    },
  };

  const MODULES = ['auth', 'payment', 'orders', 'search'];
  const MSG_POOL = {
    INFO: {
      auth: ['Sessao iniciada para usuario=ana', 'Token renovado com sucesso', 'Logout concluido usuario=carlos'],
      payment: ['Transacao aprovada id=9421', 'Webhook confirmado gateway=pix', 'Conciliacao concluida'],
      orders: ['Pedido 1827 criado', 'Estoque reservado sku=LNX-01', 'Pedido despachado'],
      search: ['Indice consultado em 14ms', 'Cache hit consulta=linux', 'Sugestoes carregadas'],
    },
    WARN: {
      auth: ['Tentativa de login falhou para usuario=joao', 'Senha expirando em 3 dias usuario=maria', 'Rate limit acionado ip=10.0.0.42'],
      payment: ['Latencia alta no gateway (1840ms)', 'Retry 1/3 cobranca id=8812', 'Fila de estorno acima do limiar'],
      orders: ['Estoque baixo sku=RHEL-10', 'Pedido aguardando confirmacao fiscal', 'Reenvio de notificacao'],
      search: ['Consulta lenta 2100ms termo=logs', 'Replica secundaria com atraso', 'Fallback para busca linear'],
    },
    ERROR: {
      auth: ['Falha ao validar certificado LDAP', 'Sessao rejeitada assinatura invalida', 'Timeout no servico de identidade'],
      payment: ['Timeout ao conectar no db01 (code=504)', 'Falha ao autorizar cartao code=502', 'Erro de conexao pool esgotado'],
      orders: ['Erro ao gravar pedido lock timeout', 'Falha integracao transportadora 503', 'Payload invalido no checkout'],
      search: ['Excecao ao abrir segmento de indice', 'Timeout cluster busca node2', 'Memoria insuficiente na agregacao'],
    },
    DEBUG: {
      auth: ['Verificando claims JWT exp=3600', 'Carregando ACL do grupo ops'],
      payment: ['Serializando payload JSON 412B', 'Conexao reutilizada do pool'],
      orders: ['Calculando frete cep=01310-100', 'Validando cupom promocional'],
      search: ['Tokenizando query 3 termos', 'Score BM25 calculado'],
    },
  };

  function pickWeighted(rng, items, weights) {
    const r = rng();
    let acc = 0;
    for (let i = 0; i < items.length; i++) {
      acc += weights[i];
      if (r <= acc) return items[i];
    }
    return items[items.length - 1];
  }

  function generateExam04Env(variantKey = 'A') {
    const key = VARIANT_CONFIG[variantKey] ? variantKey : 'A';
    const cfg = VARIANT_CONFIG[key];
    const rng = mulberry32(cfg.seed);

    const lines = [];
    for (let i = 0; i < 300; i++) {
      const date = cfg.dates[Math.floor(i / 100)];
      const totalSec = 8 * 3600 + Math.floor((i % 100) * 410 + rng() * 180);
      const hh = String(Math.floor(totalSec / 3600) % 24).padStart(2, '0');
      const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, '0');
      const ss = String(totalSec % 60).padStart(2, '0');
      const level = pickWeighted(rng, ['INFO', 'WARN', 'ERROR', 'DEBUG'], [0.60, 0.20, 0.15, 0.05]);
      const mod = pickWeighted(rng, MODULES, cfg.moduleWeights);
      const msgs = MSG_POOL[level][mod];
      const msg = msgs[Math.floor(rng() * msgs.length)];
      lines.push(`${date} ${hh}:${mm}:${ss} ${level} ${mod} ${msg}`);
    }
    const appLog = lines.join('\n') + '\n';

    const accessLines = [];
    for (let i = 1; i <= 40; i++) {
      accessLines.push(`10.129.203.${10 + (i % 40)} - - [28/Dec/2026:14:${String(i).padStart(2, '0')}:01 -0300] "GET /api/v1/items/${i} HTTP/1.1" ${i % 9 === 0 ? 500 : 200} ${1200 + i * 37}`);
    }
    const accessLog = accessLines.join('\n') + '\n';

    const files = {
      '/home/aluno/lab/entrada/app.log': appLog,
      '/home/aluno/lab/entrada/access.log': accessLog,
      '/home/aluno/lab/entrada/antigos/app-2026-11.log': '2026-11-10 09:00:00 INFO auth Rotacao mensal concluida\n',
      '/home/aluno/lab/entrada/antigos/app-2026-12-01.log': '2026-12-01 11:20:00 WARN payment Pico de latencia\n',
      '/home/aluno/lab/entrada/antigos/audit-old.log': '2026-10-15 04:00:00 ERROR orders Falha antiga arquivada\n',
      '/home/aluno/lab/dados/dump_prod.bin': 'BINARY_DUMP_DATA_SIMULATED_LARGE_FILE\n',
      '/home/aluno/lab/dados/backup_db.tar': 'TAR_ARCHIVE_SIMULATED_LARGE_FILE\n',
      '/home/aluno/lab/dados/relatorio_medio.dat': 'MEDIUM_REPORT_720KB_SIMULATED\n',
      '/home/aluno/lab/dados/erros_recentes.log': '2026-12-27 10:12:00 ERROR auth Falha recente\n',
      '/home/aluno/lab/dados/deploy_hoje.log': '2026-12-28 08:40:00 INFO orders Deploy v2.4 ok\n',
      '/home/aluno/lab/dados/antigo_novembro.log': '2026-11-05 18:00:00 WARN search Log antigo >30 dias\n',
      '/home/aluno/lab/dados/arquivo_antigo.log': '2026-10-20 12:00:00 INFO auth Log arquivado >60 dias\n',
      '/home/aluno/lab/dados/notas.txt': 'Checklist interno do servidor\nVerificar discos e logs\n',
      '/home/aluno/lab/dados/Relatorio_Final.txt': 'Relatorio consolidado da semana\n',
      '/home/aluno/lab/dados/script_ops.sh': '#!/bin/bash\necho "ops ok"\n',
      '/home/aluno/lab/dados/config_devops.conf': 'env=production\nowner=devops\n',
    };

    const vfsMeta = {
      '/home/aluno/lab/entrada/access.log': { size: 1850000, mtimeDaysAgo: 1, owner: 'aluno' },
      '/home/aluno/lab/entrada/app.log': { size: appLog.length, mtimeDaysAgo: 0, owner: 'aluno' },
      '/home/aluno/lab/entrada/antigos/app-2026-11.log': { size: 64000, mtimeDaysAgo: 42, owner: 'aluno' },
      '/home/aluno/lab/entrada/antigos/app-2026-12-01.log': { size: 32000, mtimeDaysAgo: 21, owner: 'aluno' },
      '/home/aluno/lab/entrada/antigos/audit-old.log': { size: 120000, mtimeDaysAgo: 68, owner: 'root' },
      '/home/aluno/lab/dados/dump_prod.bin': { size: 2621440, mtimeDaysAgo: 2, owner: 'devops' },     // 2.5 MB
      '/home/aluno/lab/dados/backup_db.tar': { size: 1572864, mtimeDaysAgo: 14, owner: 'root' },      // 1.5 MB
      '/home/aluno/lab/dados/relatorio_medio.dat': { size: 737280, mtimeDaysAgo: 5, owner: 'devops' }, // 720 KB
      '/home/aluno/lab/dados/erros_recentes.log': { size: 18432, mtimeDaysAgo: 2, owner: 'aluno' },
      '/home/aluno/lab/dados/deploy_hoje.log': { size: 8192, mtimeDaysAgo: 1, owner: 'devops' },
      '/home/aluno/lab/dados/antigo_novembro.log': { size: 49152, mtimeDaysAgo: 45, owner: 'aluno' },
      '/home/aluno/lab/dados/arquivo_antigo.log': { size: 24576, mtimeDaysAgo: 62, owner: 'root' },
      '/home/aluno/lab/dados/notas.txt': { size: 2048, mtimeDaysAgo: 3, owner: 'aluno' },
      '/home/aluno/lab/dados/Relatorio_Final.txt': { size: 4096, mtimeDaysAgo: 4, owner: 'aluno' },
      '/home/aluno/lab/dados/script_ops.sh': { size: 1024, mtimeDaysAgo: 10, owner: 'devops', permissions: 'rwxr-xr-x' },
      '/home/aluno/lab/dados/config_devops.conf': { size: 512, mtimeDaysAgo: 6, owner: 'devops' },
    };

    // Expected reports calculated dynamically from the generated log & files
    const errorLines = lines.filter((l) => l.includes(' ERROR '));
    const modErrorCounts = {};
    const levelCounts = {};
    const topLevelCounts = {};
    let simCountMatches = 0;

    lines.forEach((l) => {
      const parts = l.split(/\s+/);
      const lvl = parts[2];
      const mod = parts[3];
      levelCounts[lvl] = (levelCounts[lvl] || 0) + 1;
      if (lvl === 'ERROR') modErrorCounts[mod] = (modErrorCounts[mod] || 0) + 1;
      if (lvl === cfg.simTopLevel) topLevelCounts[mod] = (topLevelCounts[mod] || 0) + 1;
      if (lvl === cfg.simCountLevel && mod === cfg.simCountModule) simCountMatches += 1;
    });

    const labDayModLines = lines.filter((l) => {
      const p = l.split(/\s+/);
      return p[0] === cfg.labDay && p[2] === 'ERROR' && p[3] === cfg.labModule;
    });

    // Expected find files for Simulado B
    const dadosEntries = Object.keys(vfsMeta).filter((p) => p.startsWith('/home/aluno/lab/dados/'));
    const sizeThreshold = cfg.simSizeSpec === '+500k' ? 500 * 1024 : 1024 * 1024;
    const expectedR1 = cfg.simR1Mode === 'user'
      ? dadosEntries.filter((p) => vfsMeta[p].owner === cfg.simR1User).sort()
      : dadosEntries.filter((p) => vfsMeta[p].size > sizeThreshold).sort();
    const expectedR2 = cfg.simR2Mode === 'iname'
      ? dadosEntries.filter((p) => p.split('/').pop().toLowerCase().includes('rel')).sort()
      : dadosEntries.filter((p) => {
          if (!p.endsWith('.log')) return false;
          const age = vfsMeta[p].mtimeDaysAgo;
          return cfg.simMtimeSpec === '+30' ? age > 30 : age < 7;
        }).sort();

    return {
      variant: key,
      cfg,
      files,
      vfsMeta,
      extraDirs: ['/home/aluno', '/home/aluno/lab', '/home/aluno/lab/entrada', '/home/aluno/lab/entrada/antigos', '/home/aluno/lab/dados'],
      expected: {
        totalLines: lines.length,
        line15: lines[14],
        last3: lines.slice(-3),
        errorLines,
        modErrorCounts,
        levelCounts,
        labDayModLines,
        expectedR1,
        expectedR2,
        simCountMatches,
        topLevelCounts,
      },
    };
  }

  /* ---- Helpers de validação por conteúdo (sem depender da ordem entre empates!) ---- */
  function parseCountPairs(text) {
    const out = {};
    String(text || '').trim().split('\n').filter(Boolean).forEach((line) => {
      const m = line.trim().match(/^(\d+)\s+(\S+)$/);
      if (m) out[m[2]] = parseInt(m[1], 10);
    });
    return out;
  }

  function countsMatch(text, expectedMap) {
    const actual = parseCountPairs(text);
    const expKeys = Object.keys(expectedMap);
    const actKeys = Object.keys(actual);
    if (actKeys.length !== expKeys.length) return false;
    return expKeys.every((k) => actual[k] === expectedMap[k]);
  }

  function isSortedDescByCount(text) {
    const nums = String(text || '').trim().split('\n').filter(Boolean).map((l) => {
      const m = l.trim().match(/^(\d+)\s+/);
      return m ? parseInt(m[1], 10) : -1;
    });
    if (nums.length === 0 || nums.some((n) => n < 0)) return false;
    for (let i = 1; i < nums.length; i++) {
      if (nums[i] > nums[i - 1]) return false;
    }
    return true;
  }

  function fileListMatches(text, expectedAbsPaths) {
    const actual = String(text || '').trim().split('\n').map((l) => l.trim()).filter(Boolean)
      .map((p) => p.split('/').pop()).sort();
    const exp = expectedAbsPaths.map((p) => p.split('/').pop()).sort();
    if (actual.length !== exp.length) return false;
    return actual.every((v, i) => v === exp[i]);
  }

  function getFileContent(sim, path) {
    if (sim.vfs) {
      const n = sim.vfs.getNode(path);
      if (n && n.type === 'file') return n.content || '';
    }
    return sim.files[path];
  }

  /* -------------------------------------------------------------------
     DADOS DO ROTEIRO (MAPA · CRONOGRAMA · 12 BUGS · 40 DRILLS · SIMULADO)
     ------------------------------------------------------------------- */
  const BLOCKS = [
    { id: 'b1', num: 1, title: '1. FHS', scope: 'Dizer o que mora em cada pasta raiz e onde procurar algo (configuração, log, processo, temporário)', cmds: ['/etc', '/var', '/opt', '/usr', '/proc', '/tmp', '/home', '/bin', '/boot', '/dev'], where: 'S1-01 e drills de FHS', missionId: 'S1-01' },
    { id: 'b2', num: 2, title: '2. Navegação', scope: 'Chegar a qualquer pasta, caminho absoluto e relativo, listar com detalhes', cmds: ['pwd', 'cd', 'ls -lahR', 'tree'], where: 'M01 (base) e S1-02', missionId: 'S1-02' },
    { id: 'b3', num: 3, title: '3. Gestão de arquivos', scope: 'Criar uma árvore, copiar, mover, renomear, apagar com segurança', cmds: ['mkdir -p', 'touch', 'cp -r', 'mv', 'rm -r'], where: 'S1-03 e S1-04', missionId: 'S1-03' },
    { id: 'b4', num: 4, title: '4. Busca', scope: 'Achar arquivos por nome, tamanho, data, dono ou tipo', cmds: ['find', 'locate', 'updatedb'], where: 'M10 (base), S1-05 e S1-06', missionId: 'S1-05' },
    { id: 'b5', num: 5, title: '5. Leitura de texto', scope: 'Ver o início, o fim, a contagem e navegar em arquivos grandes', cmds: ['cat', 'less', 'head', 'tail', 'tail -f', 'wc'], where: 'M03 (base) e S1-07', missionId: 'S1-07' },
    { id: 'b6', num: 6, title: '6. Filtros', scope: 'Extrair linhas e colunas, trocar texto, contar e ordenar', cmds: ['grep', 'awk', 'sed', 'sort', 'uniq', 'cut'], where: 'M07/M08 e S1-08 a S1-11', missionId: 'S1-08' },
    { id: 'b7', num: 7, title: '7. Redirecionamento e pipes', scope: 'Salvar saídas em arquivo sem editar à mão, encadear comandos', cmds: ['>', '>>', '2>', '2>&1', '|', 'tee'], where: 'S1-12', missionId: 'S1-12' },
    { id: 'b8', num: 8, title: '8. Integração', scope: 'Cumprir as tarefas do laboratório e do simulado de ponta a ponta', cmds: ['Todos (sem editor!)'], where: 'S1-13 (laboratório) e S1-14 (simulado)', missionId: 'S1-13' },
  ];

  const SCHEDULE = [
    { id: '2026-12-22', label: 'ter 22/12', focus: 'FHS e navegação', tasks: 'S1-01, S1-02 e os drills de FHS', minutes: '50 min', actionType: 'mission', actionTarget: 'S1-01' },
    { id: '2026-12-23', label: 'qua 23/12', focus: 'Criar, copiar, mover, apagar', tasks: 'S1-03, S1-04 e a Caça ao Bug de rm', minutes: '50 min', actionType: 'mission', actionTarget: 'S1-03' },
    { id: '2026-12-24', label: 'qui 24/12', focus: 'find e locate', tasks: 'S1-05 e S1-06', minutes: '60 min', actionType: 'mission', actionTarget: 'S1-05' },
    { id: '2026-12-25', label: 'sex 25/12', focus: 'Natal: só revisão leve', tasks: '10 drills de FHS e find', minutes: '15 min', actionType: 'drills', actionTarget: 'pasta' },
    { id: '2026-12-26', label: 'sáb 26/12', focus: 'Leitura de arquivos', tasks: 'S1-07 e drills de head, tail, wc', minutes: '45 min', actionType: 'mission', actionTarget: 'S1-07' },
    { id: '2026-12-27', label: 'dom 27/12', focus: 'grep', tasks: 'S1-08 e Caça ao Bug de grep', minutes: '45 min', actionType: 'mission', actionTarget: 'S1-08' },
    { id: '2026-12-28', label: 'seg 28/12', focus: 'awk e sed', tasks: 'S1-09 e S1-10', minutes: '60 min', actionType: 'mission', actionTarget: 'S1-09' },
    { id: '2026-12-29', label: 'ter 29/12', focus: 'sort, uniq, cut', tasks: 'S1-11 e drills de contagem', minutes: '45 min', actionType: 'mission', actionTarget: 'S1-11' },
    { id: '2026-12-30', label: 'qua 30/12', focus: 'Redirecionamento e pipes', tasks: 'S1-12 e Caça ao Bug de redirecionamento', minutes: '45 min', actionType: 'mission', actionTarget: 'S1-12' },
    { id: '2026-12-31', label: 'qui 31/12', focus: 'Laboratório completo', tasks: 'S1-13, sem dicas', minutes: '60 min', actionType: 'mission', actionTarget: 'S1-13' },
    { id: '2027-01-01', label: 'sex 01/01', focus: 'Folga: só revisão leve', tasks: '10 drills sorteados', minutes: '15 min', actionType: 'drills', actionTarget: 'all' },
    { id: '2027-01-02', label: 'sáb 02/01', focus: 'Simulado 1, cronometrado', tasks: 'S1-14 variante A, mais 30 min de correção', minutes: '90 min', actionType: 'simulado', actionTarget: 'A' },
    { id: '2027-01-03', label: 'dom 03/01', focus: 'Corrigir erros e Simulado 2', tasks: 'S1-14 variante B, só modo man/--help', minutes: '60 min', actionType: 'simulado', actionTarget: 'B' },
    { id: '2027-01-04', label: 'seg 04/01', focus: 'Dia da prova', tasks: 'Releitura da cola de uma página, 20 minutos de manhã', minutes: '20 min', actionType: 'checklist', actionTarget: 'notes' },
  ];

  const CRITERIA = [
    { id: '1', label: 'Passou no simulado das variantes A e B com 70 pontos ou mais nas duas partes.' },
    { id: '2', label: 'Concluiu S1-13 sem Dica, Solução ou Auto-Executar.' },
    { id: '3', label: 'Respondeu os 12 casos de Caça ao Bug sem erro em uma segunda tentativa.' },
    { id: '4', label: 'Escreve de memória, sem consultar nada, os comandos dos cinco entregáveis do laboratório.' },
    { id: '5', label: 'Sabe achar a opção certa de find, grep e awk lendo só man ou --help.' },
  ];

  const RULES = [
    'Se um dia falhar, não acumule: pule para o próximo tema e recupere nos dois dias de folga leve (25/12 e 01/01).',
    'Todo dia começa com 5 minutos de revisão do dia anterior (3 drills ou refazer um comando de cabeça).',
    'Nos dias 31/12, 02/01 e 03/01, nada de Solução nem Auto-Executar. A prova não tem essas ajudas.',
    'Anote no fim de cada dia, em uma linha, o comando que você mais esqueceu. A lista vira a cola da véspera.',
  ];

  const PREMISES = [
    'Data da prova: segunda-feira, 04/01/2027 (13 dias de preparo a partir de 22/12/2026; vale confirmar a data com o chefe).',
    'Ritmo: 45 a 60 minutos por dia, com folga leve em 25/12 e 01/01.',
    'Formato: parte conceitual curta (40 pts) + parte prática no terminal sem interface gráfica (60 pts), com busca por tamanho/nome/data e extração de dados de logs.',
    'Método em 3 passadas: ver funcionando → fazer digitando → refazer sem olhar nada (a prova cobra a 3ª passada!).',
  ];

  /* -------------------------------------------------------------------
     12 CASOS DE CAÇA AO BUG — SEMANA 01 (EXATOS DO ROTEIRO)
     ------------------------------------------------------------------- */
  const BUGS = [
    {
      id: 's1-bug-01', num: 1, cmd: 'rm -rf /tmp/app/ *',
      question: 'O que acontece ao executar esse comando com um espaço antes do asterisco?',
      options: [
        'Apaga apenas os arquivos ocultos dentro de /tmp/app/',
        'O espaço faz o rm apagar /tmp/app/ E TAMBÉM tudo o que está na pasta atual!',
        'O rm retorna erro de sintaxe e não apaga nada',
        'Move o conteúdo de /tmp/app/ para a lixeira',
      ],
      ans: 1,
      happens: 'O espaço separa dois argumentos: /tmp/app/ e * — o shell expande * e apaga tudo na pasta atual!',
      fix: 'rm -rf /tmp/app/*',
    },
    {
      id: 's1-bug-02', num: 2, cmd: 'grep ERROR app.log > app.log',
      question: 'Por que redirecionar a saída do grep para o mesmo arquivo de entrada falha?',
      options: [
        'O grep duplica as linhas no final do arquivo',
        'O shell abre e zera app.log ANTES de o grep começar a lê-lo (arquivo fica vazio!)',
        'O grep trava esperando entrada padrão',
        'Apenas root pode sobrescrever arquivos .log',
      ],
      ans: 1,
      happens: 'O shell prepara o redirecionamento > antes de rodar o comando, zerando app.log antes do grep lê-lo.',
      fix: 'grep ERROR app.log > erros.txt',
    },
    {
      id: 's1-bug-03', num: 3, cmd: 'find / -name *.log',
      question: 'Qual o problema de deixar *.log sem aspas no find?',
      options: [
        'O find ignora extensões com ponto',
        'O shell expande *.log na pasta atual ANTES de passar o argumento para o find',
        'O find busca apenas no diretório pessoal',
        'O comando exige -type d junto com -name',
      ],
      ans: 1,
      happens: 'Se houver arquivos .log na pasta atual, o shell expande *.log antes do find, gerando erro ou busca errada.',
      fix: 'find / -name "*.log"',
    },
    {
      id: 's1-bug-04', num: 4, cmd: 'find . -size +10',
      question: 'O analista queria achar arquivos maiores que 10 MB. O que -size +10 realmente busca?',
      options: [
        'Arquivos maiores que 10 MB',
        'Arquivos maiores que 10 KB',
        'A unidade padrão são blocos de 512 bytes — ou seja, maiores que 5 KB!',
        'Arquivos com mais de 10 linhas',
      ],
      ans: 2,
      happens: 'Sem sufixo (c, k, M, G), -size conta blocos de 512 bytes (+10 = 5120 bytes = 5 KB).',
      fix: 'find . -size +10M',
    },
    {
      id: 's1-bug-05', num: 5, cmd: 'find . -mtime 1',
      question: 'O objetivo era encontrar arquivos alterados nas últimas 24 horas. O que -mtime 1 faz?',
      options: [
        'Acha tudo alterado nos últimos 7 dias',
        'Acha só o que foi modificado exatamente há 1 dia (entre 24h e 48h atrás), não nas últimas 24h',
        'Acha apenas arquivos criados hoje',
        'Falha porque -mtime exige sinal obrigatório',
      ],
      ans: 1,
      happens: 'Sem o sinal -, -mtime 1 procura idade exata de 1 dia; menos de 1 dia exige -mtime -1.',
      fix: 'find . -mtime -1',
    },
    {
      id: 's1-bug-06', num: 6, cmd: "awk '{print $2}' app.log",
      question: 'No formato "2026-12-28 14:03:21 ERROR payment ...", o que $2 realmente imprime?',
      options: [
        'A data (2026-12-28)',
        'A hora (14:03:21) — o nível (ERROR) está em $3!',
        'O nível (ERROR)',
        'O módulo (payment)',
      ],
      ans: 1,
      happens: 'Data ($1) e hora ($2) são separadas por espaço; por isso o nível está na coluna $3 e o módulo em $4.',
      fix: "awk '{print $3}' app.log",
    },
    {
      id: 's1-bug-07', num: 7, cmd: "awk '{print $3}' app.log | uniq -c",
      question: 'Por que a contagem de níveis (INFO/WARN/ERROR) sai errada e fragmentada?',
      options: [
        'uniq não aceita entrada vinda de pipe',
        'uniq só agrupa linhas iguais VIZINHAS — faltou sort antes do uniq -c!',
        'Faltou usar -n no uniq',
        'awk precisa de -F":" antes do pipe',
      ],
      ans: 1,
      happens: 'uniq só junta linhas repetidas consecutivas; sem sort antes, os mesmos níveis aparecem repetidos na contagem.',
      fix: "awk '{print $3}' app.log | sort | uniq -c",
    },
    {
      id: 's1-bug-08', num: 8, cmd: 'grep error app.log',
      question: 'O arquivo tem dezenas de linhas com ERROR, mas o comando não retornou nada. Por quê?',
      options: [
        'grep não lê arquivos .log',
        'grep é sensível a maiúsculas/minúsculas (case-sensitive) por padrão e não casa ERROR com error',
        'Faltou colocar o nome do arquivo antes do padrão',
        'error é palavra reservada do Bash',
      ],
      ans: 1,
      happens: 'Por padrão o grep diferencia maiúsculas e minúsculas; "error" não casa com "ERROR".',
      fix: 'grep -i error app.log  (ou grep ERROR app.log)',
    },
    {
      id: 's1-bug-09', num: 9, cmd: 'cmd 2>&1 > saida.txt',
      question: 'O analista quis gravar stdout e stderr juntos em saida.txt. O que realmente aconteceu?',
      options: [
        'Nada foi gravado em saida.txt',
        'Os erros (stderr) vazaram para a tela e só a saída normal (stdout) foi para saida.txt',
        'Apenas os erros foram gravados em saida.txt',
        'Os dois foram gravados normalmente',
      ],
      ans: 1,
      happens: 'Redirecionamentos são avaliados da esquerda para a direita: 2>&1 aponta stderr para o stdout atual (tela) antes de > mudar stdout para o arquivo.',
      fix: 'cmd > saida.txt 2>&1  (ou cmd &> saida.txt)',
    },
    {
      id: 's1-bug-10', num: 10, cmd: 'for x in a b c; do echo $x > rel.txt; done',
      question: 'Qual o conteúdo final de rel.txt depois que esse laço termina?',
      options: [
        'As três linhas: a, b e c',
        'Apenas "c", porque > sobrescreve rel.txt em cada volta do laço!',
        'Arquivo vazio',
        'Erro de permissão na segunda iteração',
      ],
      ans: 1,
      happens: 'O operador > trunca e sobrescreve o arquivo a cada iteração, perdendo os valores anteriores.',
      fix: 'for x in a b c; do echo $x >> rel.txt; done',
    },
    {
      id: 's1-bug-11', num: 11, cmd: "sed -i 's/ERROR/OK/' app.log",
      question: 'Qual o risco de usar -i em um exercício/auditoria de análise de log?',
      options: [
        '-i apenas imprime o resultado na tela',
        '-i edita e altera o arquivo app.log original in-place, destruindo a evidência original!',
        '-i ignora maiúsculas e minúsculas',
        '-i cria uma cópia sem tocar no original',
      ],
      ans: 1,
      happens: 'A flag -i grava as alterações direto no arquivo original (e na prova o app.log precisa continuar intacto!).',
      fix: "sed 's/ERROR/OK/' app.log > novo.log",
    },
    {
      id: 's1-bug-12', num: 12, cmd: 'cp -r app app_bkp  (executado 2 vezes)',
      question: 'Na primeira vez criou app_bkp/. O que acontece ao rodar exatamente o mesmo comando uma segunda vez?',
      options: [
        'O cp falha dizendo que app_bkp já existe',
        'Substitui app_bkp inteiramente sem criar subpastas',
        'Como app_bkp já existe, a segunda execução copia app DENTRO dele criando app_bkp/app!',
        'Apaga a pasta app original',
      ],
      ans: 2,
      happens: 'Quando o destino já existe como diretório, cp -r coloca o diretório origem dentro do destino (app_bkp/app).',
      fix: 'Apagar app_bkp antes ou usar cp -r app/. app_bkp/',
    },
  ];

  /* -------------------------------------------------------------------
     40 FLASH DRILLS — 4 FORMATOS × 10 CARTAS (EXATOS DO ROTEIRO)
     ------------------------------------------------------------------- */
  const DRILLS = [
    // Formato 1: Qual pasta? (10)
    { id: 's1-d01', fmt: 'pasta', fmtLabel: 'Qual pasta?', q: 'Onde ficam os arquivos de configuração do sistema?', options: ['/etc', '/var', '/opt', '/usr'], ans: 0, tip: '/etc concentra arquivos de configuração do sistema e serviços.' },
    { id: 's1-d02', fmt: 'pasta', fmtLabel: 'Qual pasta?', q: 'Qual pasta mostra dados vivos do kernel e de processos e NÃO ocupa disco?', options: ['/tmp', '/proc', '/var', '/dev'], ans: 1, tip: '/proc é um sistema de arquivos virtual em memória.' },
    { id: 's1-d03', fmt: 'pasta', fmtLabel: 'Qual pasta?', q: 'Onde ficam os logs do sistema e dados que mudam constantemente?', options: ['/usr/log', '/etc/log', '/var/log', '/opt/log'], ans: 2, tip: '/var guarda dados variáveis, especialmente logs em /var/log.' },
    { id: 's1-d04', fmt: 'pasta', fmtLabel: 'Qual pasta?', q: 'Onde ficam arquivos temporários que podem ser apagados no reboot?', options: ['/tmp', '/opt', '/boot', '/home'], ans: 0, tip: 'Nunca guarde nada definitivo em /tmp — é limpo no reboot ou periodicamente.' },
    { id: 's1-d05', fmt: 'pasta', fmtLabel: 'Qual pasta?', q: 'Onde costuma ser instalado software de terceiros/opcional à parte da distro?', options: ['/etc', '/opt', '/dev', '/proc'], ans: 1, tip: '/opt (optional) abriga pacotes/apps de terceiros instalados à parte.' },
    { id: 's1-d06', fmt: 'pasta', fmtLabel: 'Qual pasta?', q: 'Onde ficam programas, utilitários e bibliotecas padrão do sistema?', options: ['/usr', '/tmp', '/proc', '/boot'], ans: 0, tip: '/usr contém /usr/bin, /usr/sbin, /usr/lib e /usr/share.' },
    { id: 's1-d07', fmt: 'pasta', fmtLabel: 'Qual pasta?', q: 'Onde ficam o kernel (vmlinuz), initramfs e arquivos do bootloader GRUB?', options: ['/bin', '/boot', '/dev', '/etc'], ans: 1, tip: '/boot guarda tudo o que o sistema precisa para inicializar.' },
    { id: 's1-d08', fmt: 'pasta', fmtLabel: 'Qual pasta?', q: 'Onde ficam os arquivos especiais de dispositivos (discos, terminais, /dev/null)?', options: ['/proc', '/sys', '/dev', '/opt'], ans: 2, tip: '/dev representa dispositivos físicos e virtuais como arquivos.' },
    { id: 's1-d09', fmt: 'pasta', fmtLabel: 'Qual pasta?', q: 'Onde ficam os diretórios pessoais dos usuários comuns (ex: /home/aluno)?', options: ['/root', '/home', '/usr', '/var'], ans: 1, tip: 'Usuários comuns ficam em /home/<usuario>; só o root fica em /root.' },
    { id: 's1-d10', fmt: 'pasta', fmtLabel: 'Qual pasta?', q: 'Onde moram binários essenciais de comandos básicos (como ls, cp, bash)?', options: ['/bin (link p/ /usr/bin)', '/var/bin', '/etc/bin', '/tmp/bin'], ans: 0, tip: '/bin (e /usr/bin no RHEL) guarda os executáveis essenciais do sistema.' },

    // Formato 2: Qual comando? (10)
    { id: 's1-d11', fmt: 'cmd', fmtLabel: 'Qual comando?', q: 'Achar arquivos comuns com mais de 50 MB em /var', options: ['find /var -type f -size +50M', 'find /var -size +50', 'locate -size +50M /var', 'ls -S /var/50M'], ans: 0, tip: 'Use -type f para arquivos comuns e -size +50M com a unidade M explícita.' },
    { id: 's1-d12', fmt: 'cmd', fmtLabel: 'Qual comando?', q: 'Achar arquivos alterados nos últimos 7 dias a partir da pasta atual', options: ['find . -mtime +7', 'find . -mtime -7', 'find . -mtime 7', 'locate -mtime -7 .'], ans: 1, tip: '-mtime -7 = menos de 7 dias atrás; +7 = mais de 7 dias; 7 = exatamente 7 dias.' },
    { id: 's1-d13', fmt: 'cmd', fmtLabel: 'Qual comando?', q: 'Contar quantas linhas contêm ERROR em app.log', options: ['grep -n ERROR app.log', 'grep -c ERROR app.log', 'grep -v ERROR app.log', 'wc -w ERROR app.log'], ans: 1, tip: 'grep -c conta linhas que casam com o padrão.' },
    { id: 's1-d14', fmt: 'cmd', fmtLabel: 'Qual comando?', q: 'Criar toda a árvore app/{bin,conf,logs,data/{in,out}} de uma só vez', options: ['mkdir app/{bin,conf,logs,data/{in,out}}', 'mkdir -p app/{bin,conf,logs,data/{in,out}}', 'touch -p app/{bin,conf,logs,data/{in,out}}', 'mkdir -p app/{bin, conf, logs}'], ans: 1, tip: 'mkdir -p cria pais automaticamente; sem espaço dentro das chaves!' },
    { id: 's1-d15', fmt: 'cmd', fmtLabel: 'Qual comando?', q: 'Atualizar o banco de busca para que um arquivo novo apareça no locate', options: ['locate --refresh', 'updatedb', 'find --index', 'ls -R > /var/db'], ans: 1, tip: 'locate consulta um índice estático atualizado por updatedb.' },
    { id: 's1-d16', fmt: 'cmd', fmtLabel: 'Qual comando?', q: 'Acompanhar novas linhas de app.log em tempo real sem travar o terminal', options: ['cat -f app.log', 'head -f app.log', 'tail -f app.log', 'wc -f app.log'], ans: 2, tip: 'tail -f (follow) exibe o final e segue imprimindo novas linhas ao vivo.' },
    { id: 's1-d17', fmt: 'cmd', fmtLabel: 'Qual comando?', q: 'Listar todos os arquivos (incluindo ocultos), em formato longo, tamanhos legíveis e recursivo', options: ['ls -lahR', 'ls -lSr', 'ls -d', 'tree -l'], ans: 0, tip: '-l (longo) -a (ocultos) -h (human-readable) -R (recursivo).' },
    { id: 's1-d18', fmt: 'cmd', fmtLabel: 'Qual comando?', q: 'Alternar instantaneamente para o diretório anterior onde você estava', options: ['cd ..', 'cd ~', 'cd -', 'pwd -'], ans: 2, tip: 'cd - volta para $OLDPWD; cd ~ ou cd volta para $HOME.' },
    { id: 's1-d19', fmt: 'cmd', fmtLabel: 'Qual comando?', q: 'Mostrar a saída na tela E gravar no arquivo rel.txt ao mesmo tempo', options: ['cmd > rel.txt', 'cmd | tee rel.txt', 'cmd 2> rel.txt', 'cmd < rel.txt'], ans: 1, tip: 'tee bifurca stdout: exibe no terminal e grava no arquivo.' },
    { id: 's1-d20', fmt: 'cmd', fmtLabel: 'Qual comando?', q: 'Excluir linhas em branco ao exibir app.log com sed sem alterar o original', options: ["sed -i '/^$/d' app.log", "sed '/^$/d' app.log", "sed -n '/^$/p' app.log", "sed 's/^$//' app.log"], ans: 1, tip: "Sem -i, sed '/^$/d' filtra apenas na saída padrão preservando o original." },

    // Formato 3: Qual a saída? (10)
    { id: 's1-d21', fmt: 'output', fmtLabel: 'Qual a saída?', q: 'echo a > f; echo b >> f; cat f', options: ['Apenas "b"', '"a" e depois "b", em duas linhas', '"ab" na mesma linha', 'Erro porque f não existia'], ans: 1, tip: '> cria/sobrescreve com "a"; >> acrescenta "b" na linha seguinte.' },
    { id: 's1-d22', fmt: 'output', fmtLabel: 'Qual a saída?', q: 'echo a > f; echo b > f; cat f', options: ['"a" e "b" em duas linhas', 'Apenas "b"', 'Apenas "a"', 'Arquivo vazio'], ans: 1, tip: 'O segundo > sobrescreveu o arquivo inteiro, apagando "a".' },
    { id: 's1-d23', fmt: 'output', fmtLabel: 'Qual a saída?', q: 'head -n 15 app.log | tail -n 1', options: ['As 15 primeiras linhas', 'Apenas a 15ª linha do arquivo', 'A última linha do arquivo', 'As 14 últimas linhas'], ans: 1, tip: 'head -n 15 pega linhas 1..15 e tail -n 1 pega a última delas (linha 15!).' },
    { id: 's1-d24', fmt: 'output', fmtLabel: 'Qual a saída?', q: 'grep -v ERROR app.log', options: ['Apenas linhas com ERROR', 'Todas as linhas que NÃO contêm ERROR', 'Número de ocorrências de ERROR', 'Versão do comando grep'], ans: 1, tip: '-v inverte o filtro (invert-match).' },
    { id: 's1-d25', fmt: 'output', fmtLabel: 'Qual a saída?', q: 'ls /nao_existe 2> /dev/null', options: ['Imprime erro na tela', 'Saída silenciosa: a mensagem de erro (stderr) foi descartada', 'Cria o diretório /nao_existe', 'Apaga /dev/null'], ans: 1, tip: '2> redireciona stderr; /dev/null descarta tudo o que recebe.' },
    { id: 's1-d26', fmt: 'output', fmtLabel: 'Qual a saída?', q: 'echo "2026-12-28 14:03:21 ERROR payment ok" | awk \'{print $1, $4}\'', options: ['2026-12-28 ERROR', '2026-12-28 payment', '14:03:21 payment', 'ERROR ok'], ans: 1, tip: '$1=data, $2=hora, $3=ERROR, $4=payment.' },
    { id: 's1-d27', fmt: 'output', fmtLabel: 'Qual a saída?', q: 'printf "10\\n2\\n1\\n" | sort -n', options: ['1, 10, 2', '1, 2, 10', '10, 2, 1', '2, 1, 10'], ans: 1, tip: 'Sem -n, sort ordena alfabeticamente ("1", "10", "2"); com -n ordena numericamente.' },
    { id: 's1-d28', fmt: 'output', fmtLabel: 'Qual a saída?', q: 'printf "a\\nb\\na\\n" | uniq -c', options: ['2 a / 1 b', '1 a / 1 b / 1 a (não agrupou os "a" separados!)', '3', 'Erro de sintaxe'], ans: 1, tip: 'uniq só agrupa linhas adjacentes; precisa de sort antes.' },
    { id: 's1-d29', fmt: 'output', fmtLabel: 'Qual a saída?', q: 'echo "root:x:0:0:root:/root:/bin/bash" | cut -d\':\' -f1,7', options: ['root:/bin/bash', 'root:x', '0:/root', '/root:/bin/bash'], ans: 0, tip: '-d":" define separador ":" e -f1,7 extrai 1º e 7º campos.' },
    { id: 's1-d30', fmt: 'output', fmtLabel: 'Qual a saída?', q: "sed -n '5,10p' app.log", options: ['Apaga as linhas 5 a 10', 'Exibe apenas as linhas de 5 até 10', 'Exibe tudo exceto linhas 5 a 10', 'Substitui 5 por 10'], ans: 1, tip: '-n suprime impressão automática; 5,10p imprime somente esse intervalo.' },

    // Formato 4: Complete a lacuna / Ordene os passos (10)
    { id: 's1-d31', fmt: 'blank', fmtLabel: 'Complete a lacuna', q: "awk '{print ___}' app.log  → mostrar só o nível (data e hora separadas)", options: ['$2', '$3', '$4', '$NF'], ans: 1, tip: '$1 é data, $2 é hora e $3 é o nível (INFO/WARN/ERROR/DEBUG).' },
    { id: 's1-d32', fmt: 'blank', fmtLabel: 'Ordene os passos', q: 'Ordem correta do pipeline para ranking decrescente de módulos com ERROR:', options: ['grep ERROR | sort | awk | uniq -c', "grep ERROR | awk '{print $4}' | sort | uniq -c | sort -rn", "awk '{print $4}' | uniq -c | grep ERROR | sort", "grep ERROR | awk '{print $4}' | uniq -c | sort -rn"], ans: 1, tip: 'Filtrar ERROR → extrair módulo ($4) → sort → uniq -c → sort -rn.' },
    { id: 's1-d33', fmt: 'blank', fmtLabel: 'Complete a lacuna', q: 'find ~/lab/dados -type f ___ +1M > ~/r1.txt  → arquivos maiores que 1 MB', options: ['-length', '-size', '-bytes', '-max'], ans: 1, tip: 'O filtro de tamanho no find é -size (ex: +1M, +500k).' },
    { id: 's1-d34', fmt: 'blank', fmtLabel: 'Complete a lacuna', q: "awk '$3==\"WARN\" ___ $4==\"auth\"' app.log | wc -l  → exigir as duas condições", options: ['AND', '&&', '||', ';'], ans: 1, tip: 'No awk, o operador lógico E (AND) é &&.' },
    { id: 's1-d35', fmt: 'blank', fmtLabel: 'Complete a lacuna', q: 'find /var/log -type f -name "*.log" ___ ls -lh {} \\;  → executar comando em cada achado', options: ['-run', '-exec', '-cmd', '-do'], ans: 1, tip: '-exec comando {} \\; roda o comando substituindo {} por cada arquivo.' },
    { id: 's1-d36', fmt: 'blank', fmtLabel: 'Complete a lacuna', q: 'cmd ___ saida.txt ___  → salvar stdout e stderr no mesmo arquivo (ordem certa!)', options: ['2>&1 e >', '> e 2>&1', '>> e <', '| e 2>'], ans: 1, tip: 'Primeiro aponte stdout para o arquivo (> saida.txt), depois redirecione 2>&1.' },
    { id: 's1-d37', fmt: 'blank', fmtLabel: 'Complete a lacuna', q: 'grep ___ "timeout" app.log  → ignorar maiúsculas/minúsculas E mostrar número da linha', options: ['-in', '-vc', '-rE', '-AB'], ans: 0, tip: '-i ignora caixa e -n mostra o número da linha.' },
    { id: 's1-d38', fmt: 'blank', fmtLabel: 'Complete a lacuna', q: 'cp ___ app app_copia  → copiar diretório recursivamente preservando permissões e datas', options: ['-rp', '-f', '-v', '-n'], ans: 0, tip: '-r copia recursivamente e -p preserva atributos/timestamps.' },
    { id: 's1-d39', fmt: 'blank', fmtLabel: 'Ordene os passos', q: 'Qual sequência mostra a contagem de linhas por nível em app.log sem editar nada?', options: ["awk '{print $3}' app.log | sort | uniq -c", "uniq -c app.log | awk '{print $3}'", "sort app.log | cut -f1 | wc -l", "grep -c app.log | sort"], ans: 0, tip: 'Extrair coluna do nível ($3) → sort → uniq -c.' },
    { id: 's1-d40', fmt: 'blank', fmtLabel: 'Complete a lacuna', q: 'Para sair do paginador less (ou de uma página man), pressione a tecla ___', options: ['Esc', 'Ctrl+S', 'q', 'x'], ans: 2, tip: 'q encerra less e man imediatamente; / busca texto dentro deles.' },
  ];

  /* -------------------------------------------------------------------
     SIMULADO S1-14 — PARTE A: CONCEITUAL (10 × 4 PTS = 40 PTS · A/B/C)
     Variante A usa EXATAMENTE as 10 perguntas do roteiro!
     ------------------------------------------------------------------- */
  const THEORY_QUIZ = {
    A: [
      { q: 'Onde ficam os arquivos de configuração do sistema?', options: ['/etc', '/var', '/opt', '/usr'], ans: 0, expected: '/etc' },
      { q: 'Onde ficam os logs e os dados que mudam o tempo todo?', options: ['/etc/log', '/var (logs em /var/log)', '/tmp/logs', '/proc/log'], ans: 1, expected: '/var, com os logs em /var/log' },
      { q: 'Para que serve /tmp e o que acontece com o conteúdo?', options: ['Programas do sistema; nunca é apagado', 'Arquivos temporários; pode ser apagado no reboot ou periodicamente', 'Bibliotecas compartilhadas de terceiros', 'Kernel e arquivos de boot'], ans: 1, expected: 'Arquivos temporários; pode ser apagado no reboot ou periodicamente' },
      { q: 'O que é /proc?', options: ['Diretório de backups do administrador', 'Pasta de logs antigos compactados', 'Sistema de arquivos virtual com dados do kernel e dos processos; não ocupa disco', 'Onde ficam os binários de rede'], ans: 2, expected: 'Sistema de arquivos virtual com dados do kernel e dos processos; não ocupa disco' },
      { q: 'O que costuma ficar em /opt e em /usr?', options: ['/opt: software de terceiros instalado à parte; /usr: programas e bibliotecas do sistema', '/opt: logs temporários; /usr: arquivos pessoais dos usuários', '/opt: dispositivos de disco; /usr: kernel', '/opt: arquivos de boot; /usr: configurações do sistema'], ans: 0, expected: '/opt: software de terceiros instalado à parte. /usr: programas e bibliotecas do sistema' },
      { q: 'Qual a diferença entre caminho absoluto e caminho relativo?', options: ['Absoluto só funciona como root; relativo só como usuário comum', 'Absoluto começa em / e vale de qualquer lugar; relativo parte do diretório atual', 'Absoluto usa .. e ~; relativo sempre começa com /', 'Não existe diferença prática no Linux'], ans: 1, expected: 'Absoluto começa em / e vale de qualquer lugar; relativo parte do diretório atual' },
      { q: 'Qual a diferença entre > e >>?', options: ['> acrescenta ao fim; >> sobrescreve', '> cria ou sobrescreve; >> acrescenta ao fim', '> redireciona erros; >> redireciona entrada', 'Ambos fazem a mesma coisa'], ans: 1, expected: '> cria ou sobrescreve; >> acrescenta ao fim' },
      { q: 'O que faz o pipe |?', options: ['Salva a saída em um arquivo chamado pipe', 'Executa dois comandos independentes em paralelo sem ligação', 'Entrega a saída padrão de um comando como entrada padrão do próximo', 'Descarta mensagens de erro'], ans: 2, expected: 'Entrega a saída de um comando como entrada do próximo' },
      { q: 'Qual a diferença entre find e locate?', options: ['find lê banco desatualizado; locate varre o disco na hora', 'find percorre o disco na hora e filtra por atributos; locate consulta banco atualizado por updatedb (mais rápido, pode estar desatualizado)', 'locate só busca em /etc; find só busca em /home', 'Ambos usam o banco do updatedb'], ans: 1, expected: 'find percorre o disco na hora e filtra por atributos; locate consulta um banco atualizado por updatedb, mais rápido e possivelmente desatualizado' },
      { q: 'Por que usar sort antes de uniq -c?', options: ['Porque uniq exige ordem alfabética para abrir o arquivo', 'Porque uniq só agrupa linhas iguais vizinhas (adjacentes)', 'Porque sort remove linhas vazias', 'Porque uniq -c não aceita stdin sem sort'], ans: 1, expected: 'uniq só agrupa linhas iguais vizinhas' },
    ],
    B: [
      { q: 'Por que find . -size +10 NÃO encontra arquivos maiores que 10 MB?', options: ['Porque falta -type f', 'Porque sem unidade (k/M/G), -size conta blocos de 512 bytes (+10 = 5 KB)', 'Porque o sinal + significa menor que', 'Porque -size só aceita bytes'], ans: 1, expected: 'A unidade padrão do -size são blocos de 512 bytes; para MB use -size +10M' },
      { q: 'Qual o efeito de rodar grep ERROR app.log > app.log?', options: ['Atualiza app.log mantendo apenas linhas ERROR', 'Zera o arquivo app.log antes do grep lê-lo', 'Acrescenta os erros no final', 'Exibe aviso e aborta'], ans: 1, expected: 'O shell trunca app.log antes do grep ler, esvaziando o arquivo' },
      { q: 'Qual a ordem correta para salvar stdout e stderr juntos em saida.txt?', options: ['cmd 2>&1 > saida.txt', 'cmd > saida.txt 2>&1', 'cmd 2> saida.txt > 1', 'cmd | > saida.txt'], ans: 1, expected: 'cmd > saida.txt 2>&1 (ou &> saida.txt)' },
      { q: 'O que significa find . -mtime +30 vs -mtime -7?', options: ['+30: mais de 30 dias atrás; -7: menos de 7 dias atrás', '+30: últimos 30 dias; -7: mais de 7 dias', 'Ambos buscam a data exata', '+30 busca tamanho em KB'], ans: 0, expected: '+30 = modificado há mais de 30 dias; -7 = modificado nos últimos 7 dias' },
      { q: 'Em "2026-12-29 10:11:12 WARN search msg", qual campo é o módulo no awk?', options: ['$2', '$3', '$4', '$5'], ans: 2, expected: '$4 ($1=data, $2=hora, $3=nível, $4=módulo)' },
      { q: 'Por que evitar cat em um arquivo de log de 5 GB e preferir less ou tail?', options: ['cat apaga o arquivo após ler', 'cat despeja todo o conteúdo no terminal podendo travar a sessão; less pagina sob demanda', 'less altera o arquivo para menor tamanho', 'tail lê apenas arquivos menores que 1 MB'], ans: 1, expected: 'cat despeja o arquivo inteiro no stdout; less pagina e head/tail leem apenas trechos' },
      { q: 'O que acontece ao criar um arquivo novo e rodar locate imediatamente sem updatedb?', options: ['Aparece instantaneamente', 'Não aparece até o banco ser atualizado com updatedb', 'Aparece apenas com locate -i', 'Retorna erro de permissão'], ans: 1, expected: 'locate lê banco indexado; precisa de updatedb para refletir novos arquivos' },
      { q: 'O que faz sed -i em relação a sed sem -i?', options: ['-i apenas ignora maiúsculas', '-i edita o arquivo original no disco (in-place); sem -i só escreve na saída padrão', '-i faz backup automático sem alterar nada', 'Não há diferença'], ans: 1, expected: 'sed -i modifica o arquivo original; sem -i preserva o original intacto' },
      { q: 'Para que serve /dev/null em um redirecionamento como 2> /dev/null?', options: ['Armazena logs de erro para auditoria', 'Descarta silenciosamente os dados enviados a ele', 'Envia saída para a tela', 'Compacta o arquivo de erro'], ans: 1, expected: '/dev/null é o "buraco negro" que descarta qualquer saída redirecionada' },
      { q: 'O que faz grep -c ERROR app.log?', options: ['Conta todas as ocorrências da palavra mesmo várias na mesma linha', 'Conta quantas LINHAS contêm ERROR', 'Mostra contexto de 3 linhas', 'Apaga as linhas com ERROR'], ans: 1, expected: 'grep -c conta o número de linhas que casam com o padrão' },
    ],
    C: [
      { q: 'Onde ficam arquivos de dispositivos de hardware e arquivos virtuais como /dev/null?', options: ['/proc', '/dev', '/boot', '/opt'], ans: 1, expected: '/dev' },
      { q: 'O que faz a opção -p em mkdir -p a/b/c?', options: ['Define permissão 777', 'Cria diretórios pais ausentes sem erro se já existirem', 'Pede confirmação antes de criar', 'Imprime o caminho relativo'], ans: 1, expected: 'Cria toda a hierarquia pai necessária sem erro se o caminho já existir' },
      { q: 'Qual o perigo de rodar rm -rf /tmp/app/ * com espaço antes do *?', options: ['Nenhum, o espaço é ignorado', 'Apaga /tmp/app/ e também tudo que estiver na pasta atual!', 'Apenas lista os arquivos', 'Remove somente diretórios vazios'], ans: 1, expected: 'O espaço separa argumentos e o * expande toda a pasta atual para exclusão' },
      { q: 'Qual a diferença entre find -name "*.log" e find -iname "*.log"?', options: ['-iname ignora maiúsculas/minúsculas (case-insensitive)', '-iname só busca diretórios', '-name aceita apenas regex', 'São idênticos'], ans: 0, expected: '-iname faz busca case-insensitive (casa .log e .LOG)' },
      { q: 'Qual comando exibe somente a 15ª linha de um arquivo?', options: ['tail -n 15 arq', 'head -n 15 arq | tail -n 1', 'cat -15 arq', 'wc -l 15 arq'], ans: 1, expected: 'head -n 15 arq | tail -n 1' },
      { q: 'Qual a diferença entre sort e sort -rn?', options: ['sort ordena alfabeticamente crescente; sort -rn ordena numericamente decrescente', 'sort -rn remove duplicatas', 'sort -rn ordena por data', 'Não há diferença para números'], ans: 0, expected: '-n ordena por valor numérico e -r inverte (do maior para o menor)' },
      { q: 'Para que serve o comando tee no meio de um pipeline?', options: ['Filtra linhas duplicadas', 'Grava a saída em arquivo E repassa ao mesmo tempo para a tela/próximo comando', 'Substitui o pipe |', 'Encerra processos travados'], ans: 1, expected: 'Grava no arquivo e mantém o fluxo na saída padrão simultaneamente' },
      { q: 'O que acontece ao rodar cp -r app app_bkp quando app_bkp já existe?', options: ['Falha sem copiar', 'Copia a pasta app para dentro de app_bkp, criando app_bkp/app', 'Mescla na raiz /', 'Renomeia app para app_bkp'], ans: 1, expected: 'Cria app_bkp/app dentro do diretório de destino existente' },
      { q: 'Onde ficam as pastas pessoais dos usuários comuns e onde fica a do root?', options: ['Ambos em /home', 'Usuários comuns em /home/<usuario> e root em /root', 'Usuários em /usr e root em /etc', 'Usuários em /var e root em /opt'], ans: 1, expected: '/home/<usuario> para usuários comuns e /root para o superusuário' },
      { q: 'Qual a melhor forma de consultar rapidamente opções de um comando na prova sem internet?', options: ['Adivinhar flags até funcionar', 'man <comando> (com /termo para buscar) e <comando> --help', 'Editar /etc/man.conf', 'Usar cat /bin/<comando>'], ans: 1, expected: 'man <comando> e <comando> --help' },
    ],
  };

  /* -------------------------------------------------------------------
     14 MISSÕES PLAYABLE (S1-01..S1-14) — EXATAS DO ROTEIRO
     ------------------------------------------------------------------- */
  function buildLabDeliverables(env) {
    const { labDay, labModule } = env.cfg;
    return [
      { num: 1, task: 'Montar a árvore e copiar o log para dentro dela', file: '~/lab/app/{bin,conf,logs,data/{in,out},reports,tmp}', ref: 'mkdir -p ~/lab/app/{bin,conf,logs,data/{in,out},reports,tmp} && cp ~/lab/entrada/app.log ~/lab/app/logs/' },
      { num: 2, task: 'Extrair todas as linhas ERROR', file: 'reports/erros.txt', ref: 'grep ERROR app.log > ../reports/erros.txt' },
      { num: 3, task: 'Ranking de módulos por número de erros', file: 'reports/erros_por_modulo.txt', ref: "grep ERROR app.log | awk '{print $4}' | sort | uniq -c | sort -rn > ../reports/erros_por_modulo.txt" },
      { num: 4, task: 'Contagem de linhas por nível', file: 'reports/resumo_niveis.txt', ref: "awk '{print $3}' app.log | sort | uniq -c > ../reports/resumo_niveis.txt" },
      { num: 5, task: `Erros do módulo ${labModule} no dia ${labDay.slice(-2)} (${labDay})`, file: `reports/${labModule}_${labDay.slice(-2)}.txt`, ref: `awk '$1=="${labDay}" && $3=="ERROR" && $4=="${labModule}"' app.log > ../reports/${labModule}_${labDay.slice(-2)}.txt` },
    ];
  }

  function buildSimuladoTasks(env) {
    const c = env.cfg;
    const r1Cmd = c.simR1Mode === 'user'
      ? `find ~/lab/dados -type f -user ${c.simR1User} > ~/r1.txt`
      : `find ~/lab/dados -type f -size ${c.simSizeSpec} > ~/r1.txt`;
    const r2Cmd = c.simR2Mode === 'iname'
      ? `find ~/lab/dados -iname ${c.simR2Iname} > ~/r2.txt`
      : `find ~/lab/dados -name ${c.simNameSpec} -mtime ${c.simMtimeSpec} > ~/r2.txt`;
    const r2Desc = c.simR2Mode === 'iname'
      ? `Salvar em ~/r2.txt os arquivos de ~/lab/dados ${c.simMtimeHuman}`
      : `Salvar em ~/r2.txt os arquivos .log de ~/lab/dados modificados ${c.simMtimeHuman}`;
    return [
      { num: 1, pts: 12, task: 'Ir para /home/aluno/lab/dados por caminho absoluto e voltar ao diretório pessoal com um comando', ref: 'cd /home/aluno/lab/dados && cd' },
      { num: 2, pts: 12, task: `Salvar em ~/r1.txt os arquivos comuns ${c.simR1Mode === 'user' ? c.simSizeHuman : 'com ' + c.simSizeHuman} em ~/lab/dados`, ref: r1Cmd },
      { num: 3, pts: 12, task: r2Desc, ref: r2Cmd },
      { num: 4, pts: 12, task: `Gravar em ~/r3.txt quantas linhas ${c.simCountLevel} do módulo ${c.simCountModule} existem em app.log`, ref: `awk '$3=="${c.simCountLevel}" && $4=="${c.simCountModule}"' ~/lab/entrada/app.log | wc -l > ~/r3.txt` },
      { num: 5, pts: 12, task: `Gravar em ~/r4.txt os três módulos com mais ${c.simTopLevel}, com a contagem`, ref: `grep ${c.simTopLevel} ~/lab/entrada/app.log | awk '{print $4}' | sort | uniq -c | sort -rn | head -n 3 > ~/r4.txt` },
    ];
  }

  function buildExam04Lessons(variantKey = 'A') {
    const env = generateExam04Env(variantKey);
    const baseScenario = {
      host: 'node1',
      user: 'aluno',
      cwd: '/home/aluno',
      files: env.files,
      vfsMeta: env.vfsMeta,
      extraDirs: env.extraDirs,
    };
    const { labDay, labModule } = env.cfg;
    const modReportFile = `/home/aluno/lab/app/reports/${labModule}_${labDay.slice(-2)}.txt`;
    const c = env.cfg;

    const rawMissions = [
      {
        id: 'S1-01', category: 'exam04', stage: 11, track: 'exam04', estMin: 15, diffLevel: 1, xp: 90,
        newCmds: ['ls /etc', 'ls /var/log', 'head /proc/cpuinfo', 'ls /opt', 'ls /usr/bin', 'touch /tmp/...'],
        manCmds: ['ls', 'head', 'touch'],
        title: 'S1-01 · Mapa do Linux (FHS)',
        desc: 'Ligue cada pasta raiz ao seu papel inspecionando arquivos reais em <code>/etc</code>, <code>/var/log</code>, <code>/proc/cpuinfo</code>, <code>/opt</code>, <code>/usr/bin</code> e crie um arquivo temporário em <code>/tmp</code>.',
        mentalModel: 'No FHS (Filesystem Hierarchy Standard), cada diretório na raiz tem um propósito fixo: <code>/etc</code> (configurações), <code>/var/log</code> (logs vivos), <code>/proc</code> (kernel/processos em RAM), <code>/opt</code> (apps de terceiros), <code>/usr/bin</code> (programas do sistema) e <code>/tmp</code> (temporários voláteis).',
        diagram: '/etc (configs) · /var/log (logs) · /proc (RAM/processos)\n/opt (terceiros) · /usr/bin (binários) · /tmp (temporário — some no reboot!)',
        objective: 'Ligar cada pasta raiz ao seu papel com um arquivo real de cada uma e criar um arquivo de teste em /tmp.',
        hintConcept: 'Explore cada diretório raiz do FHS com ls/head e crie um arquivo descartável em /tmp.',
        hintCmds: 'ls /etc · ls /var/log · head /proc/cpuinfo · ls /opt · ls /usr/bin · touch /tmp/teste_fhs.txt',
        trap: 'Guardar algo importante em /tmp, que não sobrevive ao reboot.',
        goldenRule: 'Config em /etc, log em /var/log, processo vivo em /proc, descartável em /tmp.',
        scenario: baseScenario,
        solution: ['ls /etc', 'ls /var/log', 'head /proc/cpuinfo', 'ls /opt', 'ls /usr/bin', 'touch /tmp/teste_fhs.txt'],
        steps: [
          { id: 'etc', phase: 'observe', label: 'Inspecionar configurações em /etc e logs em /var/log', failHint: 'Execute ls /etc e ls /var/log.', check: (s) => s.cmdMatched(/ls\s+.*\/etc/) && s.cmdMatched(/ls\s+.*\/var\/log/) },
          { id: 'proc', phase: 'observe', label: 'Ler dados virtuais de CPU em /proc/cpuinfo', failHint: 'Execute head /proc/cpuinfo (ou cat /proc/cpuinfo).', check: (s) => s.cmdMatched(/(head|cat|less)\s+.*\/proc\/cpuinfo/) },
          { id: 'optusr', phase: 'act', label: 'Listar programas em /opt e /usr/bin', failHint: 'Execute ls /opt e ls /usr/bin.', check: (s) => s.cmdMatched(/ls\s+.*\/opt/) && s.cmdMatched(/ls\s+.*\/usr\/bin/) },
          { id: 'tmp', phase: 'verify', label: 'Criar um arquivo temporário em /tmp', failHint: 'Crie um arquivo em /tmp, ex: touch /tmp/teste_fhs.txt.', check: (s) => s.cmdMatched(/(touch|echo|cp|mv|>).*\/tmp\/\S+/) && Object.keys(s.files).some((k) => k.startsWith('/tmp/')) },
        ],
      },
      {
        id: 'S1-02', category: 'exam04', stage: 11, track: 'exam04', estMin: 15, diffLevel: 1, xp: 90,
        newCmds: ['pwd', 'cd', 'cd -', 'cd ~', 'cd ..', 'ls -lahR', 'tree'],
        manCmds: ['pwd', 'cd', 'ls', 'tree'],
        title: 'S1-02 · Navegação absoluta e relativa',
        desc: 'Chegue aos destinos do laboratório usando caminho <strong>absoluto</strong> (começa com <code>/</code>) e depois <strong>relativo</strong> (<code>cd ..</code>, <code>cd -</code>, <code>cd ~</code>), confirmando com <code>pwd</code>, <code>ls -lahR</code> e <code>tree</code>.',
        mentalModel: 'Caminho absoluto começa em <code>/</code> e funciona de qualquer diretório. Caminho relativo depende de onde você está (<code>pwd</code>).',
        diagram: 'Absoluto: cd /home/aluno/lab/entrada\nRelativo: cd ../dados  →  cd - (volta!)  →  cd ~ (home)',
        objective: 'Chegar a destinos usando caminho absoluto e relativo, alternar com cd - / cd ~ e listar com ls -lahR e tree.',
        hintConcept: 'Use pwd para se situar, navegue por caminho absoluto (/home/aluno/lab/entrada), depois relativo (../dados), volte com cd - e vá para home com cd ~.',
        hintCmds: 'pwd · cd /home/aluno/lab/entrada · cd ../dados · cd - · cd ~ · ls -lahR ~/lab · tree ~/lab',
        trap: 'Caminho relativo depende de onde você está — sempre confira pwd antes.',
        goldenRule: 'Na dúvida em scripts ou na prova, prefira caminho absoluto ou confirme pwd.',
        scenario: baseScenario,
        solution: ['pwd', 'cd /home/aluno/lab/entrada', 'cd ../dados', 'cd -', 'cd ~', 'ls -lahR ~/lab', 'tree ~/lab'],
        steps: [
          { id: 'abs', phase: 'observe', label: 'Confirmar posição (pwd) e ir por caminho absoluto (/home/aluno/lab/entrada)', failHint: 'Execute pwd e cd /home/aluno/lab/entrada.', check: (s) => s.cmdMatched(/^pwd\b/) && s.cmdMatched(/^cd\s+\/home\/aluno\/lab(\/\S*)?/) },
          { id: 'rel', phase: 'act', label: 'Navegar por caminho relativo (cd .. ou ../dados) e alternar com cd -', failHint: 'Use cd ../dados (ou cd ..) e depois cd -.', check: (s) => s.cmdMatched(/^cd\s+\.\./) && s.cmdMatched(/^cd\s+-/) },
          { id: 'home', phase: 'act', label: 'Voltar para a home com cd ~ ou cd', failHint: 'Execute cd ~ ou apenas cd.', check: (s) => s.cmdMatched(/^cd(\s+~)?$/) && s.cwd === '/home/aluno' },
          { id: 'list', phase: 'verify', label: 'Listar detalhes recursivos (ls -lahR) e visualizar árvore (tree)', failHint: 'Execute ls -lahR ~/lab e tree ~/lab.', check: (s) => s.cmdMatched(/^ls\s+(?=.*-[a-zA-Z]*l)(?=.*-[a-zA-Z]*R)/) && s.cmdMatched(/^tree\b/) },
        ],
      },
      {
        id: 'S1-03', category: 'exam04', stage: 11, track: 'exam04', estMin: 15, diffLevel: 1, xp: 100,
        newCmds: ['mkdir -p', 'app/{bin,conf,logs,data/{in,out}}', 'touch', 'tree'],
        manCmds: ['mkdir', 'touch', 'tree'],
        title: 'S1-03 · Criar a árvore da aplicação',
        desc: 'Crie a estrutura completa <code>~/lab/app/{bin,conf,logs,data/{in,out}}</code> com <code>mkdir -p</code>, crie um arquivo inicial com <code>touch</code> e prove a estrutura final com <code>tree</code>.',
        mentalModel: 'A expansão de chaves do Bash <code>{a,b,c}</code> gera múltiplos caminhos em um único comando — mas <strong>nunca</strong> coloque espaços após as vírgulas!',
        diagram: '~/lab/app/\n├── bin/\n├── conf/\n├── logs/\n└── data/\n    ├── in/\n    └── out/',
        objective: 'Montar a árvore ~/lab/app/{bin,conf,logs,data/{in,out}}, criar ~/lab/app/conf/app.conf e validar com tree.',
        hintConcept: 'Use mkdir -p com expansão de chaves sem espaços internos, crie o arquivo com touch e confira com tree.',
        hintCmds: 'mkdir -p ~/lab/app/{bin,conf,logs,data/{in,out}} · touch ~/lab/app/conf/app.conf · tree ~/lab/app',
        trap: 'mkdir sem -p falha quando o pai não existe; espaço dentro das chaves quebra a expansão.',
        goldenRule: 'mkdir -p + chaves sem espaço cria árvores inteiras em 1 comando limpo.',
        scenario: baseScenario,
        solution: ['mkdir -p ~/lab/app/{bin,conf,logs,data/{in,out}}', 'touch ~/lab/app/conf/app.conf', 'tree ~/lab/app'],
        steps: [
          { id: 'dirs', phase: 'act', label: 'Criar árvore ~/lab/app/{bin,conf,logs,data/{in,out}} com mkdir -p', failHint: 'Execute mkdir -p ~/lab/app/{bin,conf,logs,data/{in,out}}.', check: (s) => ['/home/aluno/lab/app/bin', '/home/aluno/lab/app/conf', '/home/aluno/lab/app/logs', '/home/aluno/lab/app/data/in', '/home/aluno/lab/app/data/out'].every((d) => s.hasVfsDir(d)) },
          { id: 'touch', phase: 'act', label: 'Criar arquivo de configuração dentro de ~/lab/app/conf/ com touch', failHint: 'Execute touch ~/lab/app/conf/app.conf.', check: (s) => Object.keys(s.files).some((k) => k.startsWith('/home/aluno/lab/app/conf/')) },
          { id: 'tree', phase: 'verify', label: 'Provar a estrutura final usando tree', failHint: 'Rode tree ~/lab/app para confirmar a árvore criada.', check: (s) => s.cmdMatched(/^tree\b/) },
        ],
      },
      {
        id: 'S1-04', category: 'exam04', stage: 11, track: 'exam04', estMin: 15, diffLevel: 1, xp: 100,
        newCmds: ['cp -r', 'cp -p', 'mv', 'rm -ri', 'rmdir'],
        manCmds: ['cp', 'mv', 'rm', 'rmdir'],
        title: 'S1-04 · Copiar, mover e apagar com segurança',
        desc: 'Pratique gestão segura de diretórios: faça uma cópia recursiva preservando atributos (<code>cp -rp</code>), renomeie um arquivo com <code>mv</code>, apague um diretório vazio com <code>rmdir</code> e remova uma cópia com <code>rm -r</code>.',
        mentalModel: '<code>cp -r</code> copia diretórios (<code>-p</code> preserva permissões e datas), <code>mv</code> move ou renomeia sem copiar bytes, <code>rmdir</code> só apaga pastas vazias (seguro!) e <code>rm -ri</code> remove recursivamente.',
        diagram: 'cp -rp origem destino  ·  mv antigo novo  ·  rmdir vazio  ·  rm -r pasta',
        objective: 'Criar cópia da árvore, renomear um arquivo, apagar pasta vazia com rmdir e remover pasta de backup com rm -r.',
        hintConcept: 'Crie ~/lab/teste e ~/lab/vazio, copie com cp -rp, renomeie com mv e limpe com rmdir e rm -r.',
        hintCmds: 'mkdir -p ~/lab/orig ~/lab/vazio && touch ~/lab/orig/a.txt · cp -rp ~/lab/orig ~/lab/bkp · mv ~/lab/bkp/a.txt ~/lab/bkp/b.txt · rmdir ~/lab/vazio · rm -r ~/lab/bkp',
        trap: 'rm -rf com espaço antes do * apaga a pasta atual; mv sobrescreve sem avisar se não usar -i.',
        goldenRule: 'Confira pwd antes de qualquer rm -r e jamais deixe espaço antes de *.',
        scenario: Object.assign({}, baseScenario, {
          files: Object.assign({}, env.files, { '/home/aluno/lab/orig/a.txt': 'conteudo original\n' }),
          extraDirs: [...env.extraDirs, '/home/aluno/lab/orig', '/home/aluno/lab/vazio'],
        }),
        solution: ['cp -rp ~/lab/orig ~/lab/bkp', 'mv ~/lab/bkp/a.txt ~/lab/bkp/b.txt', 'rmdir ~/lab/vazio', 'rm -r ~/lab/bkp'],
        steps: [
          { id: 'cp', phase: 'act', label: 'Copiar ~/lab/orig para ~/lab/bkp usando cp -r / cp -rp', failHint: 'Execute cp -rp ~/lab/orig ~/lab/bkp.', check: (s) => s.cmdMatched(/^cp\s+.*-[a-zA-Z]*r/) },
          { id: 'mv', phase: 'act', label: 'Renomear um arquivo dentro da cópia com mv', failHint: 'Execute mv ~/lab/bkp/a.txt ~/lab/bkp/b.txt.', check: (s) => s.cmdMatched(/^mv\s+/) },
          { id: 'rmdir', phase: 'act', label: 'Remover diretório vazio ~/lab/vazio com rmdir', failHint: 'Execute rmdir ~/lab/vazio.', check: (s) => s.cmdMatched(/^rmdir\s+/) && !s.hasVfsDir('/home/aluno/lab/vazio') },
          { id: 'rm', phase: 'verify', label: 'Remover o diretório ~/lab/bkp com rm -r (ou rm -ri)', failHint: 'Execute rm -r ~/lab/bkp.', check: (s) => s.cmdMatched(/^rm\s+.*-[a-zA-Z]*r/) && !s.hasVfsDir('/home/aluno/lab/bkp') },
        ],
      },
      {
        id: 'S1-05', category: 'exam04', stage: 11, track: 'exam04', estMin: 20, diffLevel: 2, xp: 120, supportsManOnly: true,
        newCmds: ['find -name', '-iname', '-type f', '-size +1M', '-mtime -7', '-user', '-exec'],
        manCmds: ['find'],
        title: 'S1-05 · Busca precisa com find',
        desc: 'Domine as seis consultas que mais caem na prova sobre <code>~/lab/dados</code>: por nome (<code>-name</code>), ignorando caixa (<code>-iname</code>), por tipo e tamanho (<code>-type f -size +1M</code>), por data (<code>-mtime -7</code>), por dono (<code>-user devops</code>) e executando ação (<code>-exec ... {} \\;</code>).',
        mentalModel: '<code>find</code> percorre o disco em tempo real testando predicados em cadeia (E lógico implícito). Sem unidade, <code>-size +10</code> mede blocos de 512 bytes (5 KB!), e <code>-mtime -7</code> (últimos 7 dias) é o oposto de <code>-mtime +7</code>.',
        diagram: 'find <caminho> -type f -name "*.log" -size +1M -mtime -7 -user devops -exec ls -lh {} \\;',
        objective: 'Executar 6 consultas find em ~/lab/dados (-name, -iname, -size +1M, -mtime -7, -user devops, -exec).',
        hintConcept: 'Sempre coloque padrões com curinga entre aspas ("*.log") e especifique unidade no -size (+1M).',
        hintCmds: 'find ~/lab/dados -name "*.log" · find ~/lab/dados -iname "*rel*" · find ~/lab/dados -type f -size +1M · find ~/lab/dados -mtime -7 · find ~/lab/dados -user devops · find ~/lab/dados -name "*.log" -exec wc -l {} \\;',
        trap: '-size +10 mede blocos de 512 bytes; -mtime -1 e +1 são opostos; *.log sem aspas expande no shell.',
        goldenRule: 'No find: aspas no glob ("*.log"), unidade explícita no -size (+1M) e sinal certo no -mtime (-7).',
        scenario: baseScenario,
        solution: [
          'find ~/lab/dados -name "*.log"',
          'find ~/lab/dados -iname "*rel*"',
          'find ~/lab/dados -type f -size +1M',
          'find ~/lab/dados -name "*.log" -mtime -7',
          'find ~/lab/dados -user devops',
          'find ~/lab/dados -name "*.log" -exec wc -l {} \\;',
        ],
        steps: [
          { id: 'name', phase: 'observe', label: 'Buscar por nome exato (-name "*.log") e sem diferenciar caixa (-iname)', failHint: 'Execute find com -name "*.log" e outro com -iname "*rel*".', check: (s) => s.cmdMatched(/^find\s+.*-name\s+/) && s.cmdMatched(/^find\s+.*-iname\s+/) },
          { id: 'size', phase: 'act', label: 'Buscar arquivos comuns maiores que 1 MB (-type f -size +1M)', failHint: 'Execute find ~/lab/dados -type f -size +1M.', check: (s) => s.cmdMatched(/^find\s+.*-type\s+f.*-size\s+\+1M|^find\s+.*-size\s+\+1M.*-type\s+f/) },
          { id: 'mtime', phase: 'act', label: 'Filtrar modificados nos últimos 7 dias (-mtime -7) e por dono (-user devops)', failHint: 'Execute find com -mtime -7 e outro com -user devops.', check: (s) => s.cmdMatched(/^find\s+.*-mtime\s+-7/) && s.cmdMatched(/^find\s+.*-user\s+devops/) },
          { id: 'exec', phase: 'verify', label: 'Aplicar ação em cada arquivo encontrado com -exec ... {} \\;', failHint: 'Execute find ~/lab/dados -name "*.log" -exec wc -l {} \\;.', check: (s) => s.cmdMatched(/^find\s+.*-exec\s+.*\{\}/) },
        ],
      },
      {
        id: 'S1-06', category: 'exam04', stage: 11, track: 'exam04', estMin: 12, diffLevel: 1, xp: 100, supportsManOnly: true,
        newCmds: ['locate', 'locate -i', 'updatedb'],
        manCmds: ['locate', 'updatedb'],
        title: 'S1-06 · Busca indexada com locate e updatedb',
        desc: 'Crie um arquivo novo (<code>touch ~/lab/prova_nova.txt</code>), tente achá-lo com <code>locate</code> (veja por que ele NÃO aparece!), atualize o banco com <code>updatedb</code> e prove com <code>locate -i</code>.',
        mentalModel: 'Ao contrário do <code>find</code>, o <code>locate</code> não varre o disco — ele consulta um índice pré-gerado. Qualquer arquivo criado depois da última indexação é invisível até rodar <code>updatedb</code>.',
        diagram: 'touch novo.txt ─▶ locate novo.txt (vazio!) ─▶ updatedb ─▶ locate -i NOVO (achou!)',
        objective: 'Criar arquivo novo, comprovar ausência no locate, rodar updatedb e encontrá-lo com locate -i.',
        hintConcept: 'Primeiro crie o arquivo e teste locate antes de rodar updatedb para ver o banco desatualizado em ação.',
        hintCmds: 'touch ~/lab/prova_nova.txt · locate prova_nova · updatedb · locate -i PROVA_NOVA',
        trap: 'Achar que o arquivo não existe porque locate não retornou — banco desatualizado dá resultado velho.',
        goldenRule: 'locate é instantâneo mas depende de updatedb; quer dado 100% ao vivo? Use find.',
        scenario: baseScenario,
        solution: ['touch ~/lab/prova_nova.txt', 'locate prova_nova', 'updatedb', 'locate -i PROVA_NOVA'],
        steps: [
          { id: 'newf', phase: 'observe', label: 'Criar um arquivo novo em ~/lab/ (ex: touch ~/lab/prova_nova.txt)', failHint: 'Crie ~/lab/prova_nova.txt com touch.', check: (s) => s.cmdMatched(/^touch\s+/) },
          { id: 'miss', phase: 'observe', label: 'Rodar locate antes de atualizar o banco para ver o índice velho', failHint: 'Execute locate prova_nova antes de rodar updatedb.', check: (s) => s.cmdMatched(/^locate\s+/) },
          { id: 'upd', phase: 'act', label: 'Atualizar o banco de busca com updatedb', failHint: 'Execute updatedb.', check: (s) => s.cmdMatched(/^updatedb\b/) },
          { id: 'hit', phase: 'verify', label: 'Encontrar o arquivo ignorando maiúsculas com locate -i', failHint: 'Execute locate -i prova_nova (ou PROVA_NOVA) após updatedb.', check: (s) => { const ui = s.cmdHistory.findIndex((x) => /^updatedb\b/.test(x)); return ui >= 0 && s.cmdHistory.slice(ui + 1).some((x) => /^locate\s+.*-i/.test(x)); } },
        ],
      },
      {
        id: 'S1-07', category: 'exam04', stage: 11, track: 'exam04', estMin: 15, diffLevel: 1, xp: 100, supportsManOnly: true,
        newCmds: ['cat', 'less', 'head -n', 'tail -n', 'tail -f', 'wc -l'],
        manCmds: ['cat', 'less', 'head', 'tail', 'wc'],
        title: 'S1-07 · Ler arquivos grandes sem travar',
        desc: 'Use <code>~/lab/entrada/app.log</code> (300 linhas) para extrair exatamente a <strong>15ª linha</strong> (<code>head -n 15 ... | tail -n 1</code>), ver as <strong>3 últimas linhas</strong>, contar o <strong>total de linhas</strong> com <code>wc -l</code>, paginar com <code>less</code> (saia com <code>q</code>) e acompanhar com <code>tail -f</code>.',
        mentalModel: 'Para logs grandes, nunca dê <code>cat</code> cego: use <code>less</code> para navegar e buscar (<code>/</code>, <code>q</code>), <code>head</code>/<code>tail</code> para recortes exatos e <code>wc -l</code> para contar linhas.',
        diagram: '15ª linha exata: head -n 15 app.log | tail -n 1\n3 últimas: tail -n 3 app.log · Total: wc -l app.log',
        objective: 'Responder a 15ª linha, as 3 últimas, o total de linhas com wc -l, paginar com less e testar tail -f.',
        hintConcept: 'Combine head -n 15 com tail -n 1 para isolar a 15ª linha, conte linhas com wc -l e pagine com less.',
        hintCmds: 'wc -l ~/lab/entrada/app.log · head -n 15 ~/lab/entrada/app.log | tail -n 1 · tail -n 3 ~/lab/entrada/app.log · less ~/lab/entrada/app.log · tail -f ~/lab/entrada/app.log',
        trap: 'cat em arquivo gigante congela o terminal; lembrar de sair do less com q.',
        goldenRule: 'Linha N exata = head -n N arquivo | tail -n 1.',
        scenario: baseScenario,
        solution: [
          'wc -l ~/lab/entrada/app.log',
          'head -n 15 ~/lab/entrada/app.log | tail -n 1',
          'tail -n 3 ~/lab/entrada/app.log',
          'less ~/lab/entrada/app.log',
          'tail -f ~/lab/entrada/app.log',
        ],
        steps: [
          { id: 'wc', phase: 'observe', label: 'Contar total de linhas de app.log com wc -l', failHint: 'Execute wc -l ~/lab/entrada/app.log.', check: (s) => s.cmdMatched(/^wc\s+.*-l/) },
          { id: 'l15', phase: 'act', label: 'Extrair exatamente a 15ª linha (head -n 15 ... | tail -n 1)', failHint: 'Execute head -n 15 ~/lab/entrada/app.log | tail -n 1.', check: (s) => s.cmdMatched(/head\s+-n?\s*15.*\|\s*tail\s+-n?\s*1/) },
          { id: 'last3', phase: 'act', label: 'Ver as 3 últimas linhas (tail -n 3) e acompanhar ao vivo (tail -f)', failHint: 'Execute tail -n 3 ~/lab/entrada/app.log e tail -f ~/lab/entrada/app.log.', check: (s) => s.cmdMatched(/^tail\s+-n?\s*3\b/) && s.cmdMatched(/^tail\s+.*-f/) },
          { id: 'less', phase: 'verify', label: 'Paginar o log com less e sair com q', failHint: 'Execute less ~/lab/entrada/app.log e pressione q para sair.', check: (s) => s.cmdMatched(/^less\s+/) },
        ],
      },
      {
        id: 'S1-08', category: 'exam04', stage: 11, track: 'exam04', estMin: 20, diffLevel: 2, xp: 120, supportsManOnly: true,
        newCmds: ['grep -i', 'grep -v', 'grep -n', 'grep -c', 'grep -r', 'grep -E', 'grep -A/-B'],
        manCmds: ['grep'],
        title: 'S1-08 · Buscas cirúrgicas com grep',
        desc: 'Realize buscas completas em <code>~/lab/entrada/app.log</code> usando todas as flags cobradas na prova: ignorar caixa (<code>-i</code>), inverter (<code>-v</code>), numerar linhas (<code>-n</code>), contar linhas (<code>-c</code>), busca recursiva (<code>-r</code>), regex estendida (<code>-E</code>) e contexto (<code>-A</code> / <code>-B</code>).',
        mentalModel: '<code>grep</code> filtra linhas inteiras. Lembre que <code>-c</code> conta <strong>linhas</strong> (não palavras repetidas na mesma linha) e por padrão diferencia maiúsculas de minúsculas.',
        diagram: '-i caixa · -v inverte · -n nº linha · -c conta linhas\n-r recursivo · -E regex ("ERROR|WARN") · -A/-B contexto',
        objective: 'Executar buscas em app.log usando -i, -v, -n, -c, -r, -E e contexto (-A ou -B).',
        hintConcept: 'Pratique cada flag do grep sobre ~/lab/entrada/app.log (e -r sobre ~/lab/entrada/).',
        hintCmds: 'grep -c ERROR ~/lab/entrada/app.log · grep -in "timeout" ~/lab/entrada/app.log · grep -v INFO ~/lab/entrada/app.log · grep -E "ERROR|WARN" ~/lab/entrada/app.log · grep -r "ERROR" ~/lab/entrada/ · grep -A 1 "ERROR" ~/lab/entrada/app.log',
        trap: 'grep -c conta linhas, não ocorrências; esquecer -i faz perder maiúsculas/minúsculas.',
        goldenRule: 'Na dúvida sobre caixa no log, use grep -i; para múltiplos padrões, grep -E "A|B".',
        scenario: baseScenario,
        solution: [
          'grep -c ERROR ~/lab/entrada/app.log',
          'grep -in "timeout" ~/lab/entrada/app.log',
          'grep -v INFO ~/lab/entrada/app.log',
          'grep -E "ERROR|WARN" ~/lab/entrada/app.log',
          'grep -r "ERROR" ~/lab/entrada/',
          'grep -A 1 "ERROR" ~/lab/entrada/app.log',
        ],
        steps: [
          { id: 'cnt', phase: 'observe', label: 'Contar linhas com ERROR (-c) e buscar ignorando caixa + nº da linha (-i e -n)', failHint: 'Use grep -c ERROR ... e grep -in "timeout" ....', check: (s) => s.cmdMatched(/^grep\s+.*-[a-zA-Z]*c/) && s.cmdMatched(/^grep\s+.*-[a-zA-Z]*i/) && s.cmdMatched(/^grep\s+.*-[a-zA-Z]*n/) },
          { id: 'inv', phase: 'act', label: 'Inverter correspondência (-v) e combinar padrões com regex estendida (-E)', failHint: 'Use grep -v INFO ... e grep -E "ERROR|WARN" ....', check: (s) => s.cmdMatched(/^grep\s+.*-[a-zA-Z]*v/) && s.cmdMatched(/^grep\s+.*-[a-zA-Z]*E/) },
          { id: 'rec', phase: 'act', label: 'Fazer busca recursiva em diretório com grep -r', failHint: 'Execute grep -r "ERROR" ~/lab/entrada/.', check: (s) => s.cmdMatched(/^grep\s+.*-[a-zA-Z]*r/) },
          { id: 'ctx', phase: 'verify', label: 'Exibir linhas de contexto com -A ou -B', failHint: 'Execute grep -A 1 "ERROR" ~/lab/entrada/app.log (ou -B 1).', check: (s) => s.cmdMatched(/^grep\s+.*-(A|B)\s*\d/) },
        ],
      },
      {
        id: 'S1-09', category: 'exam04', stage: 11, track: 'exam04', estMin: 20, diffLevel: 2, xp: 120, supportsManOnly: true,
        newCmds: ["awk '{print $1,$4}'", 'awk -F', '$3=="ERROR"', 'NR', 'NF'],
        manCmds: ['awk'],
        title: 'S1-09 · Extrair colunas e condições com awk',
        desc: 'No log <code>2026-12-28 14:03:21 ERROR payment ...</code>, data é <code>$1</code>, hora é <code>$2</code>, nível é <code>$3</code> e módulo é <code>$4</code>. Extraia colunas, filtre por condição (<code>$3=="ERROR"</code>), use <code>NR</code>/<code>NF</code> e separador personalizado (<code>-F":"</code> em <code>/etc/passwd</code>).',
        mentalModel: 'O <code>awk</code> quebra cada linha em campos numerados (<code>$1, $2, ...</code>). Padrão fora das chaves filtra linhas; bloco <code>{...}</code> formata a saída.',
        diagram: '$1=2026-12-28  $2=14:03:21  $3=ERROR  $4=payment  $5...=msg\nawk \'$3=="ERROR" {print $1, $4}\' app.log',
        objective: 'Extrair colunas ($1,$4), filtrar por $3=="ERROR", usar -F":" em /etc/passwd e imprimir NR/NF.',
        hintConcept: 'Lembre que data e hora ocupam $1 e $2, então nível é $3 e módulo é $4.',
        hintCmds: "awk '{print $1, $4}' ~/lab/entrada/app.log | head · awk '$3==\"ERROR\" {print $1, $4}' ~/lab/entrada/app.log · awk -F':' '{print $1, $7}' /etc/passwd · awk 'NR<=5 {print NR, NF, $3}' ~/lab/entrada/app.log",
        trap: 'Confundir $2 (hora) com o nível do log — data e hora são dois campos separados, então o nível é $3!',
        goldenRule: 'Sempre imprima 1 linha do log e conte $1, $2, $3, $4 nos dedos antes de filtrar.',
        scenario: baseScenario,
        solution: [
          "awk '{print $1, $4}' ~/lab/entrada/app.log | head -n 5",
          "awk '$3==\"ERROR\" {print $1, $4}' ~/lab/entrada/app.log | head -n 5",
          "awk -F':' '{print $1, $7}' /etc/passwd",
          "awk 'NR<=5 {print NR, NF, $3}' ~/lab/entrada/app.log",
        ],
        steps: [
          { id: 'cols', phase: 'observe', label: 'Extrair data ($1) e módulo ($4) de app.log com awk', failHint: "Execute awk '{print $1, $4}' ~/lab/entrada/app.log.", check: (s) => s.cmdMatched(/awk\s+.*\$1.*\$4/) },
          { id: 'cond', phase: 'act', label: 'Filtrar apenas linhas onde $3=="ERROR"', failHint: "Execute awk '$3==\"ERROR\" {print $1, $4}' ~/lab/entrada/app.log.", check: (s) => s.cmdMatched(/awk\s+.*\$3\s*==\s*["']ERROR["']/) },
          { id: 'sep', phase: 'act', label: 'Usar separador customizado -F":" em /etc/passwd', failHint: "Execute awk -F':' '{print $1, $7}' /etc/passwd.", check: (s) => s.cmdMatched(/awk\s+.*-F/) },
          { id: 'nrnf', phase: 'verify', label: 'Usar variáveis especiais NR e NF no awk', failHint: "Execute awk 'NR<=5 {print NR, NF, $3}' ~/lab/entrada/app.log.", check: (s) => s.cmdMatched(/awk\s+.*NR/) && s.cmdMatched(/awk\s+.*NF/) },
        ],
      },
      {
        id: 'S1-10', category: 'exam04', stage: 11, track: 'exam04', estMin: 18, diffLevel: 2, xp: 110, supportsManOnly: true,
        newCmds: ["sed 's/a/b/'", "sed -n '/ERROR/p'", "sed -n '5,10p'", "sed '/^$/d'"],
        manCmds: ['sed'],
        title: 'S1-10 · Filtrar e transformar com sed (sem tocar no original)',
        desc: 'Use <code>sed</code> em modo fluxo (<strong>sem <code>-i</code>!</strong>) para substituir texto (<code>s/ERROR/CRITICO/</code>), imprimir apenas linhas com padrão (<code>-n \'/ERROR/p\'</code>), recortar um intervalo de linhas (<code>-n \'5,10p\'</code>) e remover linhas em branco (<code>\'/^$/d\'</code>).',
        mentalModel: 'Sem a flag <code>-i</code>, o <code>sed</code> apenas transforma o texto no stdout e mantém o arquivo original 100% intacto.',
        diagram: "sed 's/old/new/' arq  ·  sed -n '/ERROR/p' arq  ·  sed -n '5,10p' arq  ·  sed '/^$/d' arq",
        objective: 'Executar substituição, filtro -n /p, intervalo 5,10p e remoção de linhas vazias sem alterar app.log.',
        hintConcept: 'Nunca use -i em análise de logs: jogue o resultado na tela ou redirecione com > para um novo arquivo.',
        hintCmds: "sed 's/ERROR/CRITICO/' ~/lab/entrada/app.log | head -n 5 · sed -n '/ERROR/p' ~/lab/entrada/app.log | head -n 5 · sed -n '5,10p' ~/lab/entrada/app.log · sed '/^$/d' ~/lab/entrada/app.log | wc -l",
        trap: 'Usar sed -i altera o arquivo original e invalida a integridade do log na prova!',
        goldenRule: 'Quer gerar saída limpa sem alterar o original? sed sem -i + redirecionamento > novo.txt.',
        scenario: baseScenario,
        solution: [
          "sed 's/ERROR/CRITICO/' ~/lab/entrada/app.log | head -n 5",
          "sed -n '/ERROR/p' ~/lab/entrada/app.log | head -n 5",
          "sed -n '5,10p' ~/lab/entrada/app.log",
          "sed '/^$/d' ~/lab/entrada/app.log | wc -l",
        ],
        steps: [
          { id: 'sub', phase: 'act', label: 'Substituir texto em fluxo com sed s/.../.../ (sem -i)', failHint: "Execute sed 's/ERROR/CRITICO/' ~/lab/entrada/app.log (sem -i!).", check: (s) => s.cmdMatched(/^sed\s+(?!.*-i).*s\//) },
          { id: 'pat', phase: 'act', label: "Filtrar linhas com padrão usando sed -n '/ERROR/p'", failHint: "Execute sed -n '/ERROR/p' ~/lab/entrada/app.log.", check: (s) => s.cmdMatched(/^sed\s+.*-n.*\/ERROR\/p/) },
          { id: 'rng', phase: 'act', label: "Exibir somente o intervalo das linhas 5 a 10 (sed -n '5,10p')", failHint: "Execute sed -n '5,10p' ~/lab/entrada/app.log.", check: (s) => s.cmdMatched(/^sed\s+.*-n.*5,10p/) },
          { id: 'blank', phase: 'verify', label: "Remover linhas em branco com '/^$/d' preservando app.log intacto", failHint: "Execute sed '/^$/d' ~/lab/entrada/app.log.", check: (s) => s.cmdMatched(/^sed\s+.*\/\^\$\/d/) && getFileContent(s, '/home/aluno/lab/entrada/app.log') === s.originalAppLog },
        ],
      },
      {
        id: 'S1-11', category: 'exam04', stage: 11, track: 'exam04', estMin: 20, diffLevel: 2, xp: 120, supportsManOnly: true,
        newCmds: ['sort -rn', 'uniq -c', "cut -d' ' -f", 'wc -l'],
        manCmds: ['sort', 'uniq', 'cut', 'wc'],
        title: 'S1-11 · Contar e ordenar (ranking de erros)',
        desc: 'Construa o pipeline clássico de análise de logs: extraia o campo do módulo com <code>cut -d\' \' -f4</code> (ou <code>awk</code>), agrupe com <code>sort | uniq -c</code> e gere o ranking do maior para o menor com <code>sort -rn</code>!',
        mentalModel: '<code>uniq -c</code> só junta linhas iguais consecutivas — por isso <code>sort</code> vem <strong>antes</strong> para agrupar e <code>sort -rn</code> vem <strong>depois</strong> para rankear numericamente do maior para o menor.',
        diagram: 'grep ERROR app.log | cut -d\' \' -f4 | sort | uniq -c | sort -rn',
        objective: 'Extrair colunas com cut, agrupar com sort | uniq -c e gerar ranking decrescente de módulos com ERROR.',
        hintConcept: 'Nunca rode uniq -c sem sort antes! Depois use sort -rn para ordenar pela contagem numérica.',
        hintCmds: "cut -d' ' -f3 ~/lab/entrada/app.log | sort | uniq -c · grep ERROR ~/lab/entrada/app.log | cut -d' ' -f4 | sort | uniq -c | sort -rn · grep ERROR ~/lab/entrada/app.log | wc -l",
        trap: 'uniq só junta linhas vizinhas, então sort precisa vir antes; sem -n, 10 aparece antes de 2.',
        goldenRule: 'Ranking no Linux = extrair coluna → sort → uniq -c → sort -rn.',
        scenario: baseScenario,
        solution: [
          "cut -d' ' -f3 ~/lab/entrada/app.log | sort | uniq -c",
          "grep ERROR ~/lab/entrada/app.log | cut -d' ' -f4 | sort | uniq -c | sort -rn",
          'grep ERROR ~/lab/entrada/app.log | wc -l',
        ],
        steps: [
          { id: 'cut', phase: 'observe', label: "Extrair campo com cut -d' ' -f (nível ou módulo)", failHint: "Use cut -d' ' -f3 ~/lab/entrada/app.log | sort | uniq -c.", check: (s) => s.cmdMatched(/cut\s+.*-d.*-f/) },
          { id: 'su', phase: 'act', label: 'Agrupar e contar corretamente com sort | uniq -c', failHint: 'Encadeie ... | sort | uniq -c.', check: (s) => s.cmdMatched(/sort\s*\|\s*uniq\s+-c/) },
          { id: 'rank', phase: 'act', label: 'Ordenar o ranking de módulos com ERROR em ordem numérica decrescente (sort -rn)', failHint: "Execute grep ERROR ~/lab/entrada/app.log | cut -d' ' -f4 | sort | uniq -c | sort -rn.", check: (s) => s.cmdMatched(/grep\s+.*ERROR.*sort.*uniq\s+-c.*sort\s+-(rn|nr|r\s+-n|n\s+-r)/) },
          { id: 'wc', phase: 'verify', label: 'Confirmar contagem total de linhas com wc -l', failHint: 'Execute grep ERROR ~/lab/entrada/app.log | wc -l.', check: (s) => s.cmdMatched(/wc\s+-l/) },
        ],
      },
      {
        id: 'S1-12', category: 'exam04', stage: 11, track: 'exam04', estMin: 20, diffLevel: 2, xp: 120, supportsManOnly: true,
        newCmds: ['>', '>>', '2>', '2>&1', '/dev/null', 'tee', '|'],
        manCmds: ['tee'],
        title: 'S1-12 · Redirecionar e encadear sem editor',
        desc: 'Gere três arquivos de relatório diretamente pela linha de comando (sem abrir editor): sobrescrevendo com <code>></code>, acrescentando com <code>>></code>, separando/unindo stderr (<code>2> /dev/null</code> e <code>> arquivo 2>&1</code>) e gravando com exibição simultânea via <code>tee</code>.',
        mentalModel: 'Fluxos padrão: <code>0=stdin</code>, <code>1=stdout</code>, <code>2=stderr</code>. Redirecionamentos são avaliados da esquerda para a direita — por isso <code>> arq 2>&1</code> captura tudo, enquanto <code>2>&1 > arq</code> vaza erro na tela.',
        diagram: '> cria/sobrescreve · >> anexa · 2> /dev/null silencia erro\n> tudo.txt 2>&1 junta stdout+stderr · | tee grava e exibe',
        objective: 'Gerar ~/rel1.txt (> e >>), testar 2> /dev/null + > ~/rel2.txt 2>&1 e gravar ~/rel3.txt via tee.',
        hintConcept: 'Nunca redirecione > de volta para o mesmo arquivo que está lendo (zera o arquivo!).',
        hintCmds: 'echo "Cabecalho" > ~/rel1.txt && grep -c ERROR ~/lab/entrada/app.log >> ~/rel1.txt · ls /naoexiste 2> /dev/null · ls /etc/hosts /naoexiste > ~/rel2.txt 2>&1 · head -n 5 ~/lab/entrada/app.log | tee ~/rel3.txt',
        trap: 'grep x f > f zera f; inverter a ordem de 2>&1 > arq faz stderr vazar na tela.',
        goldenRule: 'Ordem sagrada: comando > arquivo 2>&1 (arquivo primeiro, 2>&1 depois!).',
        scenario: baseScenario,
        solution: [
          'echo "Relatorio Erros" > ~/rel1.txt',
          'grep -c ERROR ~/lab/entrada/app.log >> ~/rel1.txt',
          'ls /naoexiste 2> /dev/null',
          'ls /etc/hosts /naoexiste > ~/rel2.txt 2>&1',
          'head -n 5 ~/lab/entrada/app.log | tee ~/rel3.txt',
        ],
        steps: [
          { id: 'r1', phase: 'act', label: 'Criar ~/rel1.txt com > e anexar nova linha com >>', failHint: 'Use > ~/rel1.txt e depois >> ~/rel1.txt.', check: (s) => s.hasVfsFile('/home/aluno/rel1.txt') && s.cmdMatched(/>\s*.*rel1\.txt/) && s.cmdMatched(/>>\s*.*rel1\.txt/) },
          { id: 'null', phase: 'act', label: 'Descartar stderr em /dev/null (2> /dev/null)', failHint: 'Execute ls /naoexiste 2> /dev/null.', check: (s) => s.cmdMatched(/2>\s*\/dev\/null/) },
          { id: 'r2', phase: 'act', label: 'Unir stdout e stderr na ordem correta em ~/rel2.txt (> ~/rel2.txt 2>&1)', failHint: 'Execute ls /etc/hosts /naoexiste > ~/rel2.txt 2>&1.', check: (s) => s.hasVfsFile('/home/aluno/rel2.txt') && s.cmdMatched(/>\s*.*rel2\.txt\s+2>&1/) },
          { id: 'r3', phase: 'verify', label: 'Exibir e gravar simultaneamente em ~/rel3.txt com | tee', failHint: 'Execute head -n 5 ~/lab/entrada/app.log | tee ~/rel3.txt.', check: (s) => s.hasVfsFile('/home/aluno/rel3.txt') && s.cmdMatched(/\|\s*tee\s+.*rel3\.txt/) },
        ],
      },
      {
        id: 'S1-13', category: 'exam04', stage: 11, track: 'exam04', estMin: 45, diffLevel: 3, xp: 220, supportsManOnly: true, hasVariants: true,
        newCmds: ['mkdir -p', 'cp', 'grep', 'awk', 'sort', 'uniq -c', '>'],
        manCmds: ['mkdir', 'cp', 'grep', 'awk', 'sort', 'uniq'],
        title: `S1-13 · Laboratório Base (${env.cfg.label})`,
        desc: `Recriação fiel do laboratório do chefe! Monte a árvore em <code>~/lab/app/</code>, copie <code>app.log</code> para <code>~/lab/app/logs/</code> e gere os <strong>4 relatórios</strong> em <code>~/lab/app/reports/</code> sem abrir editor e sem alterar o <code>app.log</code> original (foco desta variante: dia <code>${labDay}</code>, módulo <code>${labModule}</code>).`,
        mentalModel: 'A validação confere o <strong>conteúdo real dos arquivos gerados</strong> (qualquer pipeline válido é aceito!), verifica que <code>app.log</code> original não foi tocado e que nenhum editor (<code>vi</code>/<code>nano</code>) foi aberto.',
        diagram: '~/lab/app/{bin,conf,logs,data/{in,out},reports,tmp}\n├── logs/app.log (cópia de ~/lab/entrada/app.log)\n└── reports/\n    ├── erros.txt\n    ├── erros_por_modulo.txt\n    ├── resumo_niveis.txt\n    └── ' + `${labModule}_${labDay.slice(-2)}.txt`,
        objective: `Entregar a árvore + cópia do log + 4 relatórios em ~/lab/app/reports/ (erros.txt, erros_por_modulo.txt, resumo_niveis.txt e ${labModule}_${labDay.slice(-2)}.txt) sem usar editor.`,
        hintConcept: 'Entre em ~/lab/app/logs depois de criar a árvore e gerar os relatórios redirecionando para ../reports/.',
        hintCmds: `mkdir -p ~/lab/app/{bin,conf,logs,data/{in,out},reports,tmp} && cp ~/lab/entrada/app.log ~/lab/app/logs/ && cd ~/lab/app/logs · grep ERROR app.log > ../reports/erros.txt · grep ERROR app.log | awk '{print $4}' | sort | uniq -c | sort -rn > ../reports/erros_por_modulo.txt · awk '{print $3}' app.log | sort | uniq -c > ../reports/resumo_niveis.txt · awk '$1=="${labDay}" && $3=="ERROR" && $4=="${labModule}"' app.log > ../reports/${labModule}_${labDay.slice(-2)}.txt`,
        trap: 'Abrir vim/nano (proibido), usar sed -i no app.log original, esquecer sort antes de uniq -c ou usar $2 em vez de $3/$4.',
        goldenRule: 'No laboratório e na prova: o método não importa, só o arquivo certo e o log original intacto.',
        scenario: baseScenario,
        solution: [
          'mkdir -p ~/lab/app/{bin,conf,logs,data/{in,out},reports,tmp}',
          'cp ~/lab/entrada/app.log ~/lab/app/logs/',
          'cd ~/lab/app/logs',
          'grep ERROR app.log > ../reports/erros.txt',
          "grep ERROR app.log | awk '{print $4}' | sort | uniq -c | sort -rn > ../reports/erros_por_modulo.txt",
          "awk '{print $3}' app.log | sort | uniq -c > ../reports/resumo_niveis.txt",
          `awk '$1=="${labDay}" && $3=="ERROR" && $4=="${labModule}"' app.log > ../reports/${labModule}_${labDay.slice(-2)}.txt`,
        ],
        steps: [
          {
            id: 'tree', phase: 'act',
            label: '1) Montar árvore ~/lab/app/{bin,conf,logs,data/{in,out},reports,tmp} e copiar app.log para logs/',
            failHint: 'Crie todos os subdiretórios em ~/lab/app/ e copie ~/lab/entrada/app.log para ~/lab/app/logs/app.log.',
            check: (s) => ['/home/aluno/lab/app/bin', '/home/aluno/lab/app/conf', '/home/aluno/lab/app/logs', '/home/aluno/lab/app/data/in', '/home/aluno/lab/app/data/out', '/home/aluno/lab/app/reports', '/home/aluno/lab/app/tmp'].every((d) => s.hasVfsDir(d)) && getFileContent(s, '/home/aluno/lab/app/logs/app.log') === s.originalAppLog,
          },
          {
            id: 'erros', phase: 'act',
            label: `2) Extrair todas as ${env.expected.errorLines.length} linhas ERROR em ~/lab/app/reports/erros.txt`,
            failHint: `Verifique ~/lab/app/reports/erros.txt (esperadas ${env.expected.errorLines.length} linhas com ERROR). Você usou grep error sem -i em vez de grep ERROR?`,
            check: (s) => {
              const txt = getFileContent(s, '/home/aluno/lab/app/reports/erros.txt');
              if (!txt) return false;
              const got = txt.trim().split('\n').filter(Boolean);
              return got.length === env.expected.errorLines.length && got.every((l, i) => l === env.expected.errorLines[i]);
            },
          },
          {
            id: 'rank', phase: 'act',
            label: '3) Gerar ranking decrescente de módulos com erro em ~/lab/app/reports/erros_por_modulo.txt',
            failHint: "Gere ~/lab/app/reports/erros_por_modulo.txt com: grep ERROR app.log | awk '{print $4}' | sort | uniq -c | sort -rn > ../reports/erros_por_modulo.txt.",
            check: (s) => {
              const txt = getFileContent(s, '/home/aluno/lab/app/reports/erros_por_modulo.txt');
              return Boolean(txt) && countsMatch(txt, env.expected.modErrorCounts) && isSortedDescByCount(txt);
            },
          },
          {
            id: 'levels', phase: 'act',
            label: '4) Contar linhas por nível (INFO/WARN/ERROR/DEBUG) em ~/lab/app/reports/resumo_niveis.txt',
            failHint: "Gere ~/lab/app/reports/resumo_niveis.txt com: awk '{print $3}' app.log | sort | uniq -c > ../reports/resumo_niveis.txt.",
            check: (s) => {
              const txt = getFileContent(s, '/home/aluno/lab/app/reports/resumo_niveis.txt');
              return Boolean(txt) && countsMatch(txt, env.expected.levelCounts);
            },
          },
          {
            id: 'daymod', phase: 'verify',
            label: `5) Filtrar erros de ${labModule} no dia ${labDay} em ~/lab/app/reports/${labModule}_${labDay.slice(-2)}.txt (log original intacto, sem editor!)`,
            failHint: `Verifique ${modReportFile} (esperadas ${env.expected.labDayModLines.length} linhas), mantenha ~/lab/entrada/app.log intacto e não abra vim/nano.`,
            check: (s) => {
              const txt = getFileContent(s, modReportFile);
              if (txt === undefined) return false;
              const got = txt.trim() ? txt.trim().split('\n').filter(Boolean) : [];
              const exp = env.expected.labDayModLines;
              const okContent = got.length === exp.length && got.every((l, i) => l === exp[i]);
              const intact = getFileContent(s, '/home/aluno/lab/entrada/app.log') === s.originalAppLog;
              return okContent && intact && !s.flags.usedAnyEditor;
            },
          },
        ],
      },
      {
        id: 'S1-14', category: 'exam04', stage: 11, track: 'exam04', estMin: 40, diffLevel: 3, xp: 250, supportsManOnly: true, hasVariants: true,
        newCmds: ['cd /...', 'find -size', 'find -mtime', 'awk &&', 'wc -l', 'sort -rn | head -n 3'],
        manCmds: ['cd', 'find', 'awk', 'wc', 'grep', 'sort', 'uniq', 'head'],
        title: `S1-14 · Simulado Prático Parte B (${env.cfg.label} · 60 pts)`,
        desc: `Simulação fiel da <strong>Parte B da prova (5 tarefas × 12 pts = 60 pts)</strong>. Tudo no terminal, <strong>sem editor</strong>! A validação confere o resultado real gravado em <code>~/r1.txt</code>, <code>~/r2.txt</code>, <code>~/r3.txt</code> e <code>~/r4.txt</code> — qualquer comando válido que gere o conteúdo certo ganha nota inteira.`,
        mentalModel: 'Leia cada critério com atenção (tamanho <code>' + c.simSizeSpec + '</code>, data <code>-mtime ' + c.simMtimeSpec + '</code>, nível <code>' + c.simCountLevel + '</code>, módulo <code>' + c.simCountModule + '</code>) — variantes A/B/C mudam números e critérios para evitar decoreba.',
        diagram: 'Tarefa 1: cd /home/aluno/lab/dados && cd\nTarefa 2: ~/r1.txt (' + c.simSizeSpec + ') · Tarefa 3: ~/r2.txt (*.log, -mtime ' + c.simMtimeSpec + ')\nTarefa 4: ~/r3.txt (qtd ' + c.simCountLevel + ' ' + c.simCountModule + ') · Tarefa 5: ~/r4.txt (top 3 ' + c.simTopLevel + ')',
        objective: `Cumprir as 5 tarefas práticas da ${c.label} sem abrir editor e gerar ~/r1.txt a ~/r4.txt corretamente.`,
        hintConcept: 'Use find para r1.txt e r2.txt, awk/grep + wc -l para r3.txt, e grep + awk + sort + uniq -c + sort -rn + head -n 3 para r4.txt.',
        hintCmds: `cd /home/aluno/lab/dados && cd · ${c.simR1Mode === 'user' ? `find ~/lab/dados -type f -user ${c.simR1User} > ~/r1.txt` : `find ~/lab/dados -type f -size ${c.simSizeSpec} > ~/r1.txt`} · ${c.simR2Mode === 'iname' ? `find ~/lab/dados -iname ${c.simR2Iname} > ~/r2.txt` : `find ~/lab/dados -name ${c.simNameSpec} -mtime ${c.simMtimeSpec} > ~/r2.txt`} · awk '$3=="${c.simCountLevel}" && $4=="${c.simCountModule}"' ~/lab/entrada/app.log | wc -l > ~/r3.txt · grep ${c.simTopLevel} ~/lab/entrada/app.log | awk '{print $4}' | sort | uniq -c | sort -rn | head -n 3 > ~/r4.txt`,
        trap: 'Esquecer aspas em "*.log", esquecer unidade no -size, errar sinal do -mtime ou esquecer sort antes de uniq -c.',
        goldenRule: 'Na prova, revise cada arquivo gerado com cat ~/r1.txt ~/r2.txt ~/r3.txt ~/r4.txt antes de entregar!',
        scenario: baseScenario,
        solution: [
          'cd /home/aluno/lab/dados',
          'cd',
          c.simR1Mode === 'user' ? `find ~/lab/dados -type f -user ${c.simR1User} > ~/r1.txt` : `find ~/lab/dados -type f -size ${c.simSizeSpec} > ~/r1.txt`,
          c.simR2Mode === 'iname' ? `find ~/lab/dados -iname ${c.simR2Iname} > ~/r2.txt` : `find ~/lab/dados -name ${c.simNameSpec} -mtime ${c.simMtimeSpec} > ~/r2.txt`,
          `awk '$3=="${c.simCountLevel}" && $4=="${c.simCountModule}"' ~/lab/entrada/app.log | wc -l > ~/r3.txt`,
          `grep ${c.simTopLevel} ~/lab/entrada/app.log | awk '{print $4}' | sort | uniq -c | sort -rn | head -n 3 > ~/r4.txt`,
        ],
        steps: [
          {
            id: 't1', phase: 'act',
            label: 'Tarefa 1 (12 pts): Ir para /home/aluno/lab/dados por caminho absoluto e voltar ao diretório pessoal com um comando',
            failHint: 'Execute cd /home/aluno/lab/dados e depois cd (ou cd /home/aluno/lab/dados && cd).',
            check: (s) => {
              const chained = s.cmdHistory.some((x) => /cd\s+\/home\/aluno\/lab\/dados\/?\s*(?:&&|;)\s*cd(?:\s+~)?\s*$/.test(x.trim()));
              if (chained && s.cwd === '/home/aluno') return true;
              const i1 = s.cmdHistory.findIndex((x) => /^cd\s+\/home\/aluno\/lab\/dados\/?$/.test(x.trim()));
              return i1 >= 0 && s.cmdHistory.slice(i1 + 1).some((x) => /^cd(\s+~)?$/.test(x.trim())) && s.cwd === '/home/aluno';
            },
          },
          {
            id: 't2', phase: 'act',
            label: `Tarefa 2 (12 pts): Salvar em ~/r1.txt os arquivos comuns ${c.simR1Mode === 'user' ? c.simSizeHuman : 'com ' + c.simSizeHuman} em ~/lab/dados`,
            failHint: `Verifique ~/r1.txt (esperados ${env.expected.expectedR1.length} arquivos com ${c.simR1Mode === 'user' ? `-type f -user ${c.simR1User}` : `-type f -size ${c.simSizeSpec}`}).`,
            check: (s) => fileListMatches(getFileContent(s, '/home/aluno/r1.txt'), env.expected.expectedR1),
          },
          {
            id: 't3', phase: 'act',
            label: c.simR2Mode === 'iname'
              ? `Tarefa 3 (12 pts): Salvar em ~/r2.txt os arquivos de ~/lab/dados ${c.simMtimeHuman}`
              : `Tarefa 3 (12 pts): Salvar em ~/r2.txt os arquivos .log de ~/lab/dados modificados ${c.simMtimeHuman}`,
            failHint: `Verifique ~/r2.txt (esperados ${env.expected.expectedR2.length} arquivos).`,
            check: (s) => fileListMatches(getFileContent(s, '/home/aluno/r2.txt'), env.expected.expectedR2),
          },
          {
            id: 't4', phase: 'act',
            label: `Tarefa 4 (12 pts): Gravar em ~/r3.txt quantas linhas ${c.simCountLevel} do módulo ${c.simCountModule} existem em app.log`,
            failHint: `Verifique ~/r3.txt (a contagem exata esperada nesta variante é ${env.expected.simCountMatches}).`,
            check: (s) => {
              const txt = String(getFileContent(s, '/home/aluno/r3.txt') || '').trim();
              return parseInt(txt, 10) === env.expected.simCountMatches;
            },
          },
          {
            id: 't5', phase: 'verify',
            label: `Tarefa 5 (12 pts): Gravar em ~/r4.txt os 3 módulos com mais ${c.simTopLevel} e sua contagem (sem usar editor!)`,
            failHint: `Verifique ~/r4.txt (3 linhas ordenadas do maior para o menor com contagem e nome do módulo) e não use editor.`,
            check: (s) => {
              const txt = String(getFileContent(s, '/home/aluno/r4.txt') || '').trim();
              if (!txt || s.flags.usedAnyEditor) return false;
              const rows = txt.split('\n').filter(Boolean);
              if (rows.length !== 3 || !isSortedDescByCount(txt)) return false;
              const top3Counts = Object.values(env.expected.topLevelCounts).sort((a, b) => b - a).slice(0, 3);
              const parsed = rows.map((r) => {
                const m = r.trim().match(/^(\d+)\s+(\S+)$/);
                return m ? { n: parseInt(m[1], 10), mod: m[2] } : null;
              });
              if (parsed.some((p) => !p)) return false;
              return parsed.every((p, idx) => env.expected.topLevelCounts[p.mod] === p.n && p.n === top3Counts[idx]);
            },
          },
        ],
      },
    ];

    const normalize = window.PG2.normalizeMission || ((x) => x);
    return rawMissions.map(normalize);
  }

  /* -------------------------------------------------------------------
     EXPOSIÇÃO GLOBAL + REGISTRO NA LISTA DE MISSÕES (ISOLADA DO EX200)
     ------------------------------------------------------------------- */
  function registerExam04Lessons(variantKey = 'A') {
    const built = buildExam04Lessons(variantKey);
    window.PG2.EXAM04_LESSONS = built;
    if (Array.isArray(window.PG2.LESSONS)) {
      const others = window.PG2.LESSONS.filter((l) => l.track !== 'exam04');
      window.PG2.LESSONS = [...others, ...built];
      window.PG2.CORE_LESSONS = window.PG2.LESSONS.filter((m) => !m.optional);
      window.PG2.SRE_LESSONS = window.PG2.LESSONS.filter((m) => m.track === 'sre');
    }
    return built;
  }

  // Initial build (Variant A; re-synced when user switches Variant A/B/C)
  const initialMissions = registerExam04Lessons('A');

  // Hook into generateBossVariant so clicking "Nova Variante" inside S1-13 / S1-14 cycles A -> B -> C!
  const prevGenVariant = window.PG2.generateBossVariant;
  window.PG2.generateBossVariant = function (lessonId) {
    if (lessonId === 'S1-13' || lessonId === 'S1-14') {
      const order = ['A', 'B', 'C'];
      const st = window.PG2.State ? window.PG2.State.ensureExam04() : { variant: 'A' };
      const nextVar = order[(order.indexOf(st.variant || 'A') + 1) % order.length];
      st.variant = nextVar;
      if (window.PG2.State) window.PG2.State.save();
      registerExam04Lessons(nextVar);
      const cfg = VARIANT_CONFIG[nextVar];
      return `${cfg.label} · Dia ${cfg.labDay} · Módulo ${cfg.labModule} · Critério ${cfg.simSizeSpec} / -mtime ${cfg.simMtimeSpec}`;
    }
    return prevGenVariant ? prevGenVariant(lessonId) : null;
  };

  window.PG2.EXAM04_DATA = {
    examDateIso: '2027-01-04',
    examDateDisplay: 'segunda-feira, 04/01',
    premises: PREMISES,
    rules: RULES,
    blocks: BLOCKS,
    schedule: SCHEDULE,
    missions: initialMissions.map((m) => ({
      id: m.id,
      title: m.title,
      objective: m.objective,
      cmds: m.newCmds,
      trap: m.trap,
      supportsManOnly: !!m.supportsManOnly,
    })),
    bugs: BUGS,
    drills: DRILLS,
    theoryQuiz: THEORY_QUIZ,
    criteria: CRITERIA,
    variants: VARIANT_CONFIG,
    generateEnv: generateExam04Env,
    buildLabDeliverables,
    buildSimuladoTasks,
    rebuildForVariant: registerExam04Lessons,
  };
})();
