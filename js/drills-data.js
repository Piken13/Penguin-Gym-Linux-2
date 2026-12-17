/* =====================================================================
   FIXAÇÃO v2.0 — PARTE 1: ETAPA 0 (12 PERGUNTAS POR COMPETÊNCIA)
   + SPRINT REFLEXO (80 DRILLS PRINCIPAIS D01–D80 + 5 DRILLS SRE DS01–DS05)
   4 formatos: cmd · blank · output · order (sem viés de tamanho de opção!)
   ===================================================================== */
window.PG2 = window.PG2 || {};

/* ---------------------------------------------------------------------
   ETAPA 0 — DIAGNÓSTICO INICIAL (12 PERGUNTAS · MATRIZ SEÇÃO 4)
   --------------------------------------------------------------------- */
window.PG2.PLACEMENT_QUESTIONS = [
  {
    id: 'P01', stage: 1, competency: 'Navegação e caminhos', relatedMissionId: 'M01',
    q: 'Você está em /var/log/httpd e precisa voltar exatamente ao diretório anterior e confirmar o caminho absoluto atual. Qual par executa isso?',
    options: ['cd - && pwd', 'cd .. && ls', 'cd ~ && whoami', 'cd / && dirname'],
    ans: 0,
    correctReason: '"cd -" alterna para o diretório anterior ($OLDPWD) e "pwd" imprime o caminho absoluto atual.',
    distractorReasons: 'cd .. sobe apenas um nível pai; cd ~ vai para a home; cd / vai para a raiz.',
  },
  {
    id: 'P02', stage: 1, competency: 'Leitura de arquivos/logs', relatedMissionId: 'M03',
    q: 'Um log de aplicação tem 6 GB e cresce em tempo real. Qual abordagem permite inspecionar novas linhas sem travar a sessão SSH?',
    options: ['cat /var/log/app.log', 'tail -f /var/log/app.log', 'tac /var/log/app.log', 'cp /var/log/app.log /dev/tty'],
    ans: 1,
    correctReason: '"tail -f" lê apenas o final do arquivo e acompanha novas linhas conforme chegam, sem carregar os 6 GB.',
    distractorReasons: 'cat, tac e cp para o tty despejam gigabytes inteiros no terminal e travam a sessão.',
  },
  {
    id: 'P03', stage: 1, competency: 'Fluxo do shell', relatedMissionId: 'M06',
    q: 'Você quer salvar tanto stdout quanto stderr de um script no mesmo arquivo /tmp/out.log, sem perder erros. Qual sintaxe está correta?',
    options: ['./run.sh 2>&1 > /tmp/out.log', './run.sh > /tmp/out.log 2>&1', './run.sh >> 2>&1 /tmp/out.log', './run.sh 1>&2 < /tmp/out.log'],
    ans: 1,
    correctReason: 'Redirecionamentos são lidos da esquerda para a direita: primeiro > /tmp/out.log aponta FD 1 ao arquivo, depois 2>&1 junta FD 2 ao mesmo destino.',
    distractorReasons: 'Em "2>&1 > arquivo", stderr aponta para a tela antes de stdout ser redirecionado e vaza no terminal.',
  },
  {
    id: 'P04', stage: 1, competency: 'Busca e links', relatedMissionId: 'M11',
    q: 'Um arquivo /etc/app.cfg recebeu um hard link em /etc/app.hard e um symlink em /tmp/app.sym. Se /etc/app.cfg for apagado com rm, o que acontece?',
    options: ['Ambos quebram imediatamente', 'O hard link continua íntegro; o symlink quebra', 'O symlink continua íntegro; o hard link quebra', 'O rm falha enquanto existir qualquer link'],
    ans: 1,
    correctReason: 'Hard link aponta direto para o mesmo inode (o dado permanece enquanto link count > 0); symlink aponta para o nome e vira link quebrado.',
    distractorReasons: 'rm remove apenas a entrada de diretório; symlinks não mantêm o inode vivo.',
  },
  {
    id: 'P05', stage: 2, competency: 'Identidades', relatedMissionId: 'M15',
    q: 'O usuário "harry" já pertence ao grupo "devops". Você precisa incluí-lo também em "wheel" sem perder o grupo atual. Qual comando usar?',
    options: ['usermod -G wheel harry', 'usermod -aG wheel harry', 'usermod -g wheel harry', 'groupmod -A harry wheel'],
    ans: 1,
    correctReason: '"usermod -aG" (append + Groups) acrescenta wheel preservando todos os grupos suplementares anteriores.',
    distractorReasons: '-G sem -a substitui a lista inteira e remove devops; -g troca o grupo primário; groupmod não usa -A.',
  },
  {
    id: 'P06', stage: 2, competency: 'Conta e senha', relatedMissionId: 'M15',
    q: 'Após rodar "passwd -l operador" em um servidor com SSH habilitado, qual afirmação é tecnicamente verdadeira?',
    options: ['Bloqueia senha e também chaves SSH imediatamente', 'Bloqueia apenas autenticação por senha; chave SSH pode continuar entrando', 'Remove o diretório home e encerra processos ativos', 'Exclui a entrada do usuário de /etc/passwd'],
    ans: 1,
    correctReason: 'passwd -l trava apenas o hash da senha em /etc/shadow; para impedir também login por chave SSH, expire a conta (usermod -e 1) e ajuste o shell.',
    distractorReasons: 'passwd -l não revoga authorized_keys, não remove home e não apaga o registro do usuário.',
  },
  {
    id: 'P07', stage: 3, competency: 'Pacotes', relatedMissionId: 'M26',
    q: 'No RHEL 10, o comando "semanage" não está instalado e você não lembra o nome do pacote RPM. Qual comando descobre o pacote nos repositórios?',
    options: ['rpm -qf semanage', 'dnf provides */semanage', 'flatpak search semanage', 'dnf list --installed semanage'],
    ans: 1,
    correctReason: '"dnf provides */semanage" consulta os metadados dos repositórios configurados para achar qual pacote fornece aquele arquivo.',
    distractorReasons: 'rpm -qf e dnf list --installed só consultam o que já está instalado; Flatpak é para apps desktop/sandbox, não utilitários SELinux.',
  },
  {
    id: 'P08', stage: 4, competency: 'Serviços/processos', relatedMissionId: 'M30',
    q: 'O serviço "chronyd" já está ativo (running) e você acabou de editar /etc/chrony.conf. O que acontece se rodar apenas "systemctl enable --now chronyd"?',
    options: ['Reinicia o daemon e aplica a nova configuração', 'Apenas garante habilitação no boot; não reinicia serviço já ativo', 'Valida a sintaxe e recarrega sem reiniciar o PID', 'Desabilita o serviço antigo e cria uma nova unit'],
    ans: 1,
    correctReason: 'enable --now só inicia o serviço se ele estiver parado; para reler configuração alterada de daemon já ativo, rode systemctl restart (ou reload).',
    distractorReasons: 'enable --now não faz reload nem restart em unidades já em estado active (running).',
  },
  {
    id: 'P09', stage: 4, competency: 'Shell script', relatedMissionId: 'M39',
    q: 'Em um script Bash, qual construção verifica com segurança se o primeiro argumento ($1) é igual a "prod" mesmo quando $1 vier vazio?',
    options: ['if [ $1 = prod ]; then', 'if [ "${1:-}" = "prod" ]; then', 'if ($1 == "prod"); then', 'if test $1 == prod; fi'],
    ans: 1,
    correctReason: 'Colocar "${1:-}" entre aspas evita erro de sintaxe quando $1 está vazio ou com espaços, e funciona mesmo com set -u.',
    distractorReasons: 'Sem aspas, $1 vazio gera "[ = prod ]" (erro de sintaxe); parênteses não são sintaxe de test; "fi" fecha o if, não abre.',
  },
  {
    id: 'P10', stage: 5, competency: 'Storage', relatedMissionId: 'M42',
    q: 'Você adicionou uma nova partição XFS em /etc/fstab. Qual procedimento valida a entrada ANTES de reiniciar o servidor?',
    options: ['reboot -f e olhar o console', 'systemctl daemon-reload && mount -a', 'mkfs.xfs -n /etc/fstab', 'lsblk --write-fstab'],
    ans: 1,
    correctReason: '"systemctl daemon-reload" regenera as mount units e "mount -a" testa todas as entradas do fstab imediatamente antes do reboot.',
    distractorReasons: 'Reiniciar sem testar arrisca cair em Emergency Mode; mkfs.xfs não valida fstab; lsblk --write-fstab não existe.',
  },
  {
    id: 'P11', stage: 5, competency: 'Filesystems', relatedMissionId: 'M48',
    q: 'Qual diferença operacional entre XFS e ext4 é obrigatória conhecer antes de redimensionar Logical Volumes no RHEL 10?',
    options: ['XFS reduz online; ext4 só cresce offline', 'Ambos reduzem online com lvresize -r', 'XFS cresce online mas não encolhe; ext4 reduz apenas offline (filesystem antes do LV)', 'Nenhum dos dois suporta expansão online'],
    ans: 2,
    correctReason: 'XFS suporta expansão online mas NÃO suporta shrink; ext4 pode encolher apenas desmontado (offline), reduzindo o filesystem antes do LV.',
    distractorReasons: 'Tentar reduzir XFS falha; reduzir LV antes do filesystem ext4 corrompe os dados.',
  },
  {
    id: 'P12', stage: 7, competency: 'Rede/segurança', relatedMissionId: 'M61',
    q: 'O Apache foi alterado para Listen 82 no RHEL 10 com SELinux Enforcing e falha no bind. Qual é a correção adequada e persistente?',
    options: ['setenforce 0 permanentemente', 'semanage port -a -t http_port_t -p tcp 82', 'chmod 777 /etc/httpd/conf/httpd.conf', 'firewall-cmd --add-port=82/tcp apenas'],
    ans: 1,
    correctReason: 'semanage port -a -t http_port_t -p tcp 82 autoriza a porta na política SELinux mantendo Enforcing ativo e persistente.',
    distractorReasons: 'setenforce 0 é apenas diagnóstico temporário, não correção; chmod 777 é inseguro; firewalld não desbloqueia bind local do SELinux.',
  },
];

/* ---------------------------------------------------------------------
   SPRINT REFLEXO — 80 DRILLS PRINCIPAIS (D01–D79 → M01–M79 + D80 INTEGRATIVO)
   Formatos: 'cmd' (múltipla escolha), 'blank' (lacuna), 'output' (interpretar), 'order' (ordenar)
   --------------------------------------------------------------------- */
window.PG2.SPRINT_DRILLS = [
  // Etapa 1 (D01–D13)
  { id: 'D01', stage: 'stage1', lessonId: 'M01', format: 'cmd', q: 'Como descobrir o tipo real de um arquivo pelo conteúdo (magic bytes), ignorando a extensão?', options: ['file <arquivo>', 'type <arquivo>', 'which <arquivo>', 'ls -F <arquivo>'], ans: 0, explain: 'file lê o cabeçalho binário/texto real; type mostra comandos do shell e which busca no PATH.' },
  { id: 'D02', stage: 'stage1', lessonId: 'M02', format: 'blank', q: 'Complete o comando para buscar páginas man por palavra-chave "selinux":', prompt: '_______ selinux', accept: ['apropos', 'man -k'], explain: 'apropos (equivalente a man -k) pesquisa descrições de manuais offline.' },
  { id: 'D03', stage: 'stage1', lessonId: 'M03', format: 'cmd', q: 'Qual comando acompanha novas linhas de um log gigante em tempo real sem travar o terminal?', options: ['cat -n /var/log/messages', 'tail -f /var/log/messages', 'tac /var/log/messages', 'head -f /var/log/messages'], ans: 1, explain: 'tail -f lê apenas o final e faz follow contínuo das novas linhas.' },
  { id: 'D04', stage: 'stage1', lessonId: 'M04', format: 'cmd', q: 'Qual arquivo confirma imediatamente se o servidor é Red Hat Enterprise Linux 10?', options: ['/etc/redhat-release', '/etc/hostname', '/proc/modules', '/var/log/boot.log'], ans: 0, explain: '/etc/redhat-release (e /etc/os-release) identifica a distribuição e versão exata.' },
  { id: 'D05', stage: 'stage1', lessonId: 'M05', format: 'blank', q: 'No Vim (modo Normal), qual sequência sai SEM salvar alterações indesejadas?', prompt: '___', accept: [':q!'], explain: ':q! aborta todas as edições desde o último salvamento sem tocar no arquivo.' },
  { id: 'D06', stage: 'stage1', lessonId: 'M06', format: 'output', q: 'Você executou: ls /naoexiste 2>&1 > /tmp/log.txt — e o erro apareceu na tela em vez do arquivo. O que isso prova?', snippet: "ls: cannot access '/naoexiste': No such file or directory", options: ['2>&1 veio ANTES de > arquivo, então stderr copiou a tela', 'O comando ls não gera stderr', 'Faltou permissão de escrita em /tmp', 'O operador > só aceita pipes'], ans: 0, explain: 'O shell avalia da esquerda para a direita: a ordem correta é > /tmp/log.txt 2>&1.' },
  { id: 'D07', stage: 'stage1', lessonId: 'M07', format: 'blank', q: 'Complete o grep para EXCLUIR linhas que começam com # em /etc/chrony.conf:', prompt: 'grep ___ "^#" /etc/chrony.conf', accept: ['-v'], explain: '-v inverte a correspondência, mostrando apenas linhas que NÃO casam com o padrão.' },
  { id: 'D08', stage: 'stage1', lessonId: 'M08', format: 'cmd', q: 'Qual padrão sed remove linhas comentadas (inclusive com espaços antes do #) preservando comentários inline?', options: ['/# /d', '/^[[:space:]]*#/d', '/#/d', 's/#.*//'], ans: 1, explain: 'Ancorar com ^[[:space:]]*# garante que só linhas comentadas desde o início sejam removidas.' },
  { id: 'D09', stage: 'stage1', lessonId: 'M09', format: 'output', q: 'Um script falha ao rodar com a mensagem abaixo. Qual é a causa e correção?', snippet: '/bin/bash^M: bad interpreter: No such file or directory', options: ['Quebra de linha CRLF do Windows; corrigir com dos2unix', 'Faltou chmod +x no /bin/bash', 'Encoding UTF-16 no kernel', 'SELinux bloqueando /bin/bash'], ans: 0, explain: '^M indica retorno de carro Windows (CRLF); dos2unix converte para LF Linux.' },
  { id: 'D10', stage: 'stage1', lessonId: 'M10', format: 'blank', q: 'Qual opção do find impede que a busca atravesse montagens externas como NFS?', prompt: 'find / _____ -type f -name "*.rpm"', accept: ['-xdev', '-mount'], explain: '-xdev restringe o find ao mesmo filesystem, evitando varrer mounts NFS.' },
  { id: 'D11', stage: 'stage1', lessonId: 'M11', format: 'output', q: 'Ao rodar ls -li, os dois caminhos mostram o MESMO número de inode (524891) e link count 2. O que isso prova?', snippet: '524891 -rw-r--r--. 2 root root 64 /etc/hosts\n524891 -rw-r--r--. 2 root root 64 /tmp/hard_hosts', options: ['É um hard link no mesmo filesystem', 'É um symlink absoluto', 'É uma cópia independente via cp', 'É um arquivo deletado aberto'], ans: 0, explain: 'Hard links compartilham exatamente o mesmo inode; symlinks têm inode próprio e tipo l.' },
  { id: 'D12', stage: 'stage1', lessonId: 'M12', format: 'blank', q: 'Complete o comando tar para extrair /root/bkp.tar.bz2 DENTRO do diretório /tmp/out:', prompt: 'tar -xf /root/bkp.tar.bz2 ___ /tmp/out', accept: ['-C'], explain: '-C muda o diretório de destino antes de extrair, evitando sujar o diretório atual.' },
  { id: 'D13', stage: 'stage1', lessonId: 'M13', format: 'cmd', q: 'Após clonar uma imagem descartável /tmp/a.img para /tmp/b.img com dd, como provar integridade bit a bit?', options: ['sha256sum /tmp/a.img /tmp/b.img', 'ls -l /tmp/a.img /tmp/b.img', 'file /tmp/a.img /tmp/b.img', 'stat /tmp/a.img /tmp/b.img'], ans: 0, explain: 'sha256sum compara o hash criptográfico do conteúdo completo, não apenas tamanho.' },

  // Etapa 2 (D14–D23)
  { id: 'D14', stage: 'stage2', lessonId: 'M14', format: 'blank', q: 'Qual shell impede login interativo para uma conta de serviço no useradd -s?', prompt: 'useradd -s ____________ svc_app', accept: ['/sbin/nologin', '/usr/sbin/nologin'], explain: '/sbin/nologin recusa sessões interativas de forma limpa e auditável.' },
  { id: 'D15', stage: 'stage2', lessonId: 'M15', format: 'cmd', q: 'Qual é a diferença entre usermod -G e usermod -aG?', options: ['-aG acrescenta mantendo grupos atuais; -G substitui todos', '-G acrescenta; -aG altera o grupo primário', 'Ambos fazem exatamente a mesma coisa', '-aG cria o grupo automaticamente se não existir'], ans: 0, explain: 'Sem -a (append), -G remove o usuário de todos os grupos suplementares não listados.' },
  { id: 'D16', stage: 'stage2', lessonId: 'M16', format: 'cmd', q: 'Onde consultar todos os shells de login válidos no RHEL 10 sem depender de chsh -l estar instalado?', options: ['/etc/shells', '/etc/login.defs', '/etc/shadow', '/etc/profile.d'], ans: 0, explain: '/etc/shells lista oficialmente os shells de login disponíveis no sistema.' },
  { id: 'D17', stage: 'stage2', lessonId: 'M17', format: 'order', q: 'Ordene o fluxo seguro para delegar sudo em /etc/sudoers.d/ops:', steps: ['Editar/criar via visudo -f /etc/sudoers.d/ops', 'Garantir permissão 0440', 'Validar sintaxe com visudo -cf', 'Provar delegação com sudo -l -U usuario'], explain: 'Sempre use visudo/validação + modo 0440 + teste com sudo -l -U.' },
  { id: 'D18', stage: 'stage2', lessonId: 'M18', format: 'cmd', q: 'Qual é o valor octal correspondente à permissão rwxr-x---?', options: ['750', '640', '755', '740'], ans: 0, explain: 'rwx=4+2+1=7, r-x=4+1=5, ---=0 → 750.' },
  { id: 'D19', stage: 'stage2', lessonId: 'M19', format: 'cmd', q: 'Qual umask cria arquivos 600 e diretórios 700 (padrão comum de privacidade)?', options: ['022', '077', '277', '002'], ans: 1, explain: 'umask 077 remove tudo de grupo/outros (600/700). Já 277 remove até escrita do dono (400/500)!' },
  { id: 'D20', stage: 'stage2', lessonId: 'M20', format: 'blank', q: 'Complete o chmod para ativar SGID (herança de grupo) + rwx dono/grupo em /mnt/shares:', prompt: 'chmod ____ /mnt/shares', accept: ['2770', 'g+s'], explain: 'O dígito 2 ativa SGID no diretório, fazendo novos arquivos herdarem o grupo do diretório.' },
  { id: 'D21', stage: 'stage2', lessonId: 'M21', format: 'output', q: 'Você vê um sinal "+" no final das permissões do ls -l abaixo. O que ele indica?', snippet: '-rw-rw----+ 1 root root 512 /var/tmp/fstab', options: ['O arquivo possui ACLs estendidas (inspecione com getfacl)', 'O arquivo está com atributo imutável +i', 'O arquivo tem contexto SELinux inválido', 'O arquivo é um hard link'], ans: 0, explain: 'O "+" indica presença de ACLs; use getfacl para ver entradas e mask efetiva.' },
  { id: 'D22', stage: 'stage2', lessonId: 'M22', format: 'cmd', q: 'Qual permissão octal ativa o Sticky Bit (como em /tmp) para que cada usuário só apague seus próprios arquivos?', options: ['1777', '2777', '4777', '0777'], ans: 0, explain: '1 = Sticky Bit (t), 2 = SGID, 4 = SUID.' },
  { id: 'D23', stage: 'stage2', lessonId: 'M23', format: 'cmd', q: 'Mesmo como root, "rm /tmp/x" retorna "Operation not permitted". Qual par diagnostica e libera?', options: ['lsattr e chattr -i', 'getfacl e setfacl -b', 'ls -Z e restorecon', 'chmod 777 e rm -f'], ans: 0, explain: 'O atributo imutável (+i) bloqueia até o root; inspecione com lsattr e remova com chattr -i.' },

  // Etapa 3 (D24–D29)
  { id: 'D24', stage: 'stage3', lessonId: 'M24', format: 'cmd', q: 'Em qual diretório devem ficar os arquivos .repo do DNF no RHEL 10?', options: ['/etc/yum.repos.d/', '/etc/dnf/sources.list.d/', '/etc/apt/sources.list.d/', '/usr/share/repos/'], ans: 0, explain: 'O DNF lê arquivos terminados em .repo dentro de /etc/yum.repos.d/.' },
  { id: 'D25', stage: 'stage3', lessonId: 'M25', format: 'blank', q: 'Qual subcomando do dnf lista o histórico de transações para auditar ou desfazer instalações?', prompt: 'dnf _______', accept: ['history'], explain: 'dnf history exibe cada transação de instalação/remoção/atualização.' },
  { id: 'D26', stage: 'stage3', lessonId: 'M26', format: 'blank', q: 'Complete o comando rpm para descobrir a qual pacote instalado pertence /etc/chrony.conf:', prompt: 'rpm ___ /etc/chrony.conf', accept: ['-qf'], explain: 'rpm -qf (query file) retorna o pacote RPM dono de um arquivo já instalado.' },
  { id: 'D27', stage: 'stage3', lessonId: 'M27', format: 'output', q: 'Ao rodar "rpm -V httpd", o terminal retorna vazio (exit 0). O que isso prova?', snippet: '[root@node1 ~]# rpm -V httpd\n[root@node1 ~]# echo $?\n0', options: ['Todos os arquivos do pacote estão íntegros conforme o banco RPM', 'O pacote httpd não está instalado', 'O banco RPM está corrompido', 'O serviço httpd está parado'], ans: 0, explain: 'rpm -V só imprime linhas quando algum arquivo divergiu em tamanho, digest, permissões ou dono.' },
  { id: 'D28', stage: 'stage3', lessonId: 'M28', format: 'cmd', q: 'Como comprovar que uma CVE foi corrigida via backport em um pacote RHEL 10?', options: ['rpm -q --changelog <pacote> | grep -i CVE', 'rpm -qi <pacote> | grep Version', 'dnf repolist -v', 'cat /etc/redhat-release'], ans: 0, explain: 'A Red Hat faz backport mantendo a versão base; a evidência oficial fica no --changelog.' },
  { id: 'D29', stage: 'stage3', lessonId: 'M29', format: 'cmd', q: 'Antes de instalar um Flatpak com --user, o que deve ser verificado na sessão do usuário?', options: ['XDG_RUNTIME_DIR e sessão D-Bus do usuário', 'Se o firewalld está desligado', 'Se o SELinux está em Disabled', 'Se o usuário está no grupo root'], ans: 0, explain: 'Operações --user dependem de XDG_RUNTIME_DIR e D-Bus de usuário ativos.' },

  // Etapa 4 (D30–D40)
  { id: 'D30', stage: 'stage4', lessonId: 'M30', format: 'cmd', q: 'Qual comando habilita um serviço no boot E o inicia agora caso esteja parado?', options: ['systemctl enable --now <svc>', 'systemctl start --persist <svc>', 'systemctl reload --boot <svc>', 'systemctl mask --now <svc>'], ans: 0, explain: 'enable --now habilita e inicia se parado (lembrando que não reinicia serviço já ativo!).' },
  { id: 'D31', stage: 'stage4', lessonId: 'M31', format: 'order', q: 'Ordene os passos para tornar o journald persistente em disco no RHEL 10:', steps: ['mkdir -p /var/log/journal', 'systemd-tmpfiles --create --prefix /var/log/journal', 'systemctl restart systemd-journald', 'journalctl --disk-usage'], explain: 'Sem /var/log/journal + restart do journald, logs em /run/log/journal somem no reboot.' },
  { id: 'D32', stage: 'stage4', lessonId: 'M32', format: 'blank', q: 'Qual comando cancela um shutdown -r +10 agendado antes que ele ocorra?', prompt: 'shutdown ___', accept: ['-c'], explain: 'shutdown -c cancela desligamentos/reboots pendentes e notifica usuários.' },
  { id: 'D33', stage: 'stage4', lessonId: 'M33', format: 'cmd', q: 'De acordo com signal(7), qual é a ação padrão do sinal SIGHUP (1) quando o processo NÃO o intercepta?', options: ['Terminar o processo', 'Recarregar configuração automaticamente', 'Pausar o processo em RAM', 'Ignorar silenciosamente'], ans: 0, explain: 'A ação padrão do SIGHUP é Term (encerrar); só recarrega quando o daemon implementa handler próprio.' },
  { id: 'D34', stage: 'stage4', lessonId: 'M34', format: 'cmd', q: 'Na escala de prioridade nice (-20 a +19), qual valor dá MENOR prioridade de CPU a um batch?', options: ['+19', '-20', '0', '-10'], ans: 0, explain: 'Quanto maior o número nice (+19), mais o processo cede CPU; -20 é a prioridade máxima (só root).' },
  { id: 'D35', stage: 'stage4', lessonId: 'M35', format: 'blank', q: 'Complete o comando para criar uma sessão tmux desacoplada chamada "deploy":', prompt: 'tmux new ___ -s deploy', accept: ['-d'], explain: '-d cria a sessão em segundo plano (detached) mantendo-a viva mesmo se o SSH cair.' },
  { id: 'D36', stage: 'stage4', lessonId: 'M36', format: 'cmd', q: 'Qual par lista e remove um job agendado uma única vez pelo comando "at"?', options: ['atq e atrm', 'crontab -l e crontab -r', 'jobs e kill', 'systemctl list-timers e disable'], ans: 0, explain: 'atq consulta a fila do atd e atrm <id> cancela um job específico.' },
  { id: 'D37', stage: 'stage4', lessonId: 'M37', format: 'cmd', q: 'Por que "echo \'...\' | crontab -" é perigoso em um servidor que já tem jobs agendados?', options: ['Substitui a tabela inteira e apaga jobs anteriores', 'Falha se o serviço crond estiver ativo', 'Adiciona o job duas vezes no /etc/crontab', 'Altera a permissão de /var/spool/cron'], ans: 0, explain: 'crontab - lê stdin e substitui toda a tabela; use crontab -e ou (crontab -l; echo ...) | crontab -.' },
  { id: 'D38', stage: 'stage4', lessonId: 'M38', format: 'blank', q: 'Qual flag do flock garante saída imediata sem empilhar se o lock já estiver ocupado?', prompt: 'flock ___ /var/lock/etl.lock /opt/scripts/etl.sh', accept: ['-n', '--nonblock'], explain: '-n (nonblock) evita que novas execuções do cron fiquem empilhadas esperando o lock.' },
  { id: 'D39', stage: 'stage4', lessonId: 'M39', format: 'cmd', q: 'Em um script Bash com "set -euo pipefail", o que a opção "-u" faz?', options: ['Trata uso de variável não definida como erro', 'Imprime cada linha antes de executar', 'Ignora erros dentro de pipes', 'Executa o script como root'], ans: 0, explain: '-e sai em erro, -u falha em variável indefinida e -o pipefail propaga erro em pipelines.' },
  { id: 'D40', stage: 'stage4', lessonId: 'M40', format: 'cmd', q: 'Ao criar o par backup.service (Type=oneshot) + backup.timer, qual unidade você deve habilitar com enable --now?', options: ['backup.timer', 'backup.service', 'timers.target', 'crond.service'], ans: 0, explain: 'Você habilita e inicia o .timer; ele aciona o .service automaticamente no agendamento.' },

  // Etapa 5 (D41–D50)
  { id: 'D41', stage: 'stage5', lessonId: 'M41', format: 'cmd', q: 'Qual comando exibe árvore de discos, partições, tipo de filesystem, UUID e pontos de montagem de uma só vez?', options: ['lsblk -f', 'fdisk -s', 'du -sh /dev', 'cat /etc/mtab'], ans: 0, explain: 'lsblk -f dá a radiografia completa de dispositivos de bloco e filesystems.' },
  { id: 'D42', stage: 'stage5', lessonId: 'M42', format: 'order', q: 'Ordene o fluxo seguro para montar uma partição GPT XFS persistentemente:', steps: ['Criar tabela/partição GPT + udevadm settle', 'Formatar com mkfs.xfs e obter UUID via blkid', 'Registrar UUID em /etc/fstab + daemon-reload', 'Validar com mount -a ANTES do reboot'], explain: 'Sempre teste /etc/fstab com mount -a antes de reiniciar para evitar Emergency Mode.' },
  { id: 'D43', stage: 'stage5', lessonId: 'M43', format: 'blank', q: 'Qual comando ativa todas as áreas de swap configuradas em /etc/fstab?', prompt: 'swapon ___', accept: ['-a'], explain: 'swapon -a ativa todas as entradas swap do /etc/fstab; valide com swapon --show.' },
  { id: 'D44', stage: 'stage5', lessonId: 'M44', format: 'order', q: 'Ordene as camadas LVM da base física até o filesystem montável:', steps: ['pvcreate /dev/vdb (Physical Volume)', 'vgcreate vg_lab /dev/vdb (Volume Group)', 'lvcreate -L 500M -n lv_app vg_lab (Logical Volume)', 'mkfs.xfs /dev/vg_lab/lv_app'], explain: 'A pilha LVM segue sempre PV → VG → LV → Filesystem.' },
  { id: 'D45', stage: 'stage5', lessonId: 'M45', format: 'cmd', q: 'Em um VG com Physical Extent de 16M, qual tamanho terá um LV criado com "lvcreate -l 20"?', options: ['320M', '20M', '160M', '640M'], ans: 0, explain: '-l (minúsculo) especifica número de extents: 20 × 16M = 320M.' },
  { id: 'D46', stage: 'stage5', lessonId: 'M46', format: 'blank', q: 'Qual flag no lvextend/lvresize expande o LV e o filesystem (XFS/ext4) juntos online?', prompt: 'lvextend ___ -L +500M /dev/vg_dados/lv_app', accept: ['-r', '--resizefs'], explain: '-r (--resizefs) redimensiona automaticamente o filesystem junto com o LV.' },
  { id: 'D47', stage: 'stage5', lessonId: 'M47', format: 'order', q: 'O VG vg_dados está com 0M livres e você anexou /dev/vdc. Ordene a expansão:', steps: ['pvcreate /dev/vdc', 'vgextend vg_dados /dev/vdc', 'lvextend -r -L +500M /dev/vg_dados/lv_app', 'df -hT'], explain: 'Primeiro inicialize o novo disco como PV, anexe ao VG com vgextend e só então expanda o LV.' },
  { id: 'D48', stage: 'stage5', lessonId: 'M48', format: 'order', q: 'Ordene a redução OFFLINE segura de um LV ext4 (ordem incorreta corrompe dados!):', steps: ['umount /dados_ext4', 'e2fsck -f /dev/vg_dados/lv_ext4', 'resize2fs /dev/vg_dados/lv_ext4 300M', 'lvreduce -L 300M /dev/vg_dados/lv_ext4'], explain: 'Em shrink ext4, SEMPRE reduza o filesystem (resize2fs) ANTES de reduzir o LV (lvreduce)!' },
  { id: 'D49', stage: 'stage5', lessonId: 'M49', format: 'output', q: 'A saída do lvs mostra um snapshot clássico COW em 96% Data%. Qual é o risco imediato?', snippet: 'LV         VG       Attr       LSize   Origin  Data%\nsnap_pre   vg_dados swi-a-s--- 200.00m lv_app  96.40', options: ['Ao bater 100%, o snapshot invalida e perde-se o ponto de rollback', 'O snapshot expande infinito sem impacto', 'Apenas o /etc/fstab é apagado', 'O sistema converte XFS em ext4'], ans: 0, explain: 'Snapshots COW clássicos invalidam ao atingir 100% Data% e degradam I/O do volume de origem.' },
  { id: 'D50', stage: 'stage5', lessonId: 'M50', format: 'cmd', q: 'Ao tentar umount /mnt/iso você recebe "target is busy". Qual deve ser o PRIMEIRO passo seguro?', options: ['fuser -vm /mnt/iso (ou lsof) para identificar os PIDs', 'fuser -km /mnt/iso imediatamente sem olhar', 'reboot -f para destravar o disco', 'rm -rf /mnt/iso'], ans: 0, explain: 'Sempre inspecione quais processos seguram o mount com fuser -vm antes de decidir encerrar.' },

  // Etapa 6 (D51–D59)
  { id: 'D51', stage: 'stage6', lessonId: 'M51', format: 'cmd', q: 'Qual comando mostra rapidamente todas as portas TCP/UDP em escuta e seus PIDs no RHEL 10?', options: ['ss -tulnp', 'ip route show', 'dig -x localhost', 'ethtool -l'], ans: 0, explain: 'ss -tulnp substitui o antigo netstat e exibe sockets TCP/UDP em LISTEN com processo.' },
  { id: 'D52', stage: 'stage6', lessonId: 'M52', format: 'cmd', q: 'Onde o NetworkManager grava perfis de conexão persistentes no RHEL 10?', options: ['/etc/NetworkManager/system-connections/*.nmconnection', '/etc/sysconfig/network-scripts/ifcfg-*', '/etc/network/interfaces', '/etc/netplan/*.yaml'], ans: 0, explain: 'RHEL 10 usa exclusivamente keyfiles .nmconnection em /etc/NetworkManager/system-connections/.' },
  { id: 'D53', stage: 'stage6', lessonId: 'M53', format: 'cmd', q: 'Quais permissões o sshd exige para ~/.ssh e ~/.ssh/authorized_keys funcionarem com chave?', options: ['700 para ~/.ssh e 600 para authorized_keys', '755 para ~/.ssh e 644 para authorized_keys', '777 para ~/.ssh e 666 para authorized_keys', '500 para ~/.ssh e 444 para authorized_keys'], ans: 0, explain: 'Permissões abertas para grupo/outros fazem o sshd recusar a chave silenciosamente.' },
  { id: 'D54', stage: 'stage6', lessonId: 'M54', format: 'blank', q: 'Qual flag do rsync executa simulação (dry-run) antes de rodar --delete?', prompt: 'rsync -av___ --delete /opt/app/ node2:/backup/app/', accept: ['n', '-n', '--dry-run'], explain: '-n (--dry-run) lista exatamente o que seria transferido ou apagado sem modificar nada.' },
  { id: 'D55', stage: 'stage6', lessonId: 'M55', format: 'cmd', q: 'Por que evitar passar a senha com --passphrase na linha de comando do gpg?', options: ['Fica exposta em texto puro no histórico do shell e em ps aux', 'O gpg -c não aceita senhas alfanuméricas', 'Desativa a criptografia AES-256', 'Impede a descriptografia com gpg -d'], ans: 0, explain: 'Segredos passados como argumento vazam no ~/.bash_history e na lista de processos.' },
  { id: 'D56', stage: 'stage6', lessonId: 'M56', format: 'cmd', q: 'Onde devem ser colocados arquivos de mapa mestre do AutoFS no RHEL 10 sem editar /etc/auto.master?', options: ['/etc/auto.master.d/*.autofs', '/etc/fstab.d/*.nfs', '/etc/exports.d/*.map', '/var/lib/autofs/master.conf'], ans: 0, explain: 'O arquivo /etc/auto.master inclui +dir:/etc/auto.master.d para drop-ins *.autofs.' },
  { id: 'D57', stage: 'stage6', lessonId: 'M57', format: 'cmd', q: 'Qual par de flags torna uma captura tcpdump rápida e controlada sem travar DNS nem encher o disco?', options: ['-nn e -c <qtd>', '-v e -w /dev/sda', '-a e -A', '-f e -r'], ans: 0, explain: '-nn evita resolução DNS/porta e -c limita a quantidade exata de pacotes capturados.' },
  { id: 'D58', stage: 'stage6', lessonId: 'M58', format: 'blank', q: 'Qual comando aplica todos os parâmetros persistentes gravados em /etc/sysctl.d/*.conf?', prompt: 'sysctl ________', accept: ['--system'], explain: 'sysctl --system carrega em ordem todos os arquivos .conf de /etc/sysctl.d/.' },
  { id: 'D59', stage: 'stage6', lessonId: 'M59', format: 'blank', q: 'Qual flag do wget retoma um download grande interrompido a partir do ponto onde parou?', prompt: 'wget ___ https://repo.lab/iso.img', accept: ['-c', '--continue'], explain: 'wget -c (ou curl -C -) evita recomeçar downloads grandes do zero.' },

  // Etapa 7 (D60–D64)
  { id: 'D60', stage: 'stage7', lessonId: 'M60', format: 'output', q: 'O Apache falha ao iniciar com o erro abaixo na porta 82. Qual camada bloqueou?', snippet: '(13)Permission denied: AH00072: make_sock: could not bind to address [::]:82', options: ['SELinux (porta 82 não rotulada como http_port_t)', 'firewalld bloqueando entrada externa', 'DNS não resolvendo localhost', 'Falta de espaço em /var/log/httpd'], ans: 0, explain: 'Falha no bind local com Permission denied em porta não padrão no RHEL 10 é bloqueio SELinux.' },
  { id: 'D61', stage: 'stage7', lessonId: 'M61', format: 'blank', q: 'Complete o comando para autorizar 82/tcp no SELinux para o Apache:', prompt: 'semanage port -a -t ____________ -p tcp 82', accept: ['http_port_t'], explain: 'http_port_t é o tipo de porta SELinux que o domínio httpd_t tem permissão de escutar.' },
  { id: 'D62', stage: 'stage7', lessonId: 'M62', format: 'order', q: 'Ordene a abertura persistente e imediata da porta 82/tcp no firewalld:', steps: ['firewall-cmd --list-all', 'firewall-cmd --permanent --add-port=82/tcp', 'firewall-cmd --reload', 'firewall-cmd --list-ports'], explain: '--permanent grava para o boot; --reload ativa imediatamente em runtime.' },
  { id: 'D63', stage: 'stage7', lessonId: 'M63', format: 'cmd', q: 'Por que rodar apenas "restorecon -Rv /srv/web" NÃO resolve o contexto de um DocumentRoot customizado?', options: ['restorecon só aplica regras já cadastradas; precisa de semanage fcontext -a antes', 'restorecon só funciona em SELinux Permissive', 'restorecon altera apenas arquivos em /etc', 'Precisa reiniciar o servidor antes de rodar restorecon'], ans: 0, explain: 'Para caminhos customizados, primeiro cadastre a regra com semanage fcontext -a e depois aplique com restorecon -Rv.' },
  { id: 'D64', stage: 'stage7', lessonId: 'M64', format: 'blank', q: 'Qual flag do setsebool grava a alteração do boolean persistentemente para sobreviver ao reboot?', prompt: 'setsebool ___ httpd_can_network_connect on', accept: ['-P'], explain: 'Sem -P, o boolean SELinux volta ao valor anterior após reinicialização.' },

  // Etapa 8 (D65–D68)
  { id: 'D65', stage: 'stage8', lessonId: 'M65', format: 'blank', q: 'Qual subcomando do tuned-adm indica o perfil ideal para este hardware/VM?', prompt: 'tuned-adm _________', accept: ['recommend'], explain: 'tuned-adm recommend analisa o ambiente atual e retorna o perfil sugerido.' },
  { id: 'D66', stage: 'stage8', lessonId: 'M66', format: 'output', q: 'Na saída de "chronyc sources -v", o que o prefixo "^*" indica?', snippet: '^* ntp.lab.example.com   2   6   377   24   -112us[ -138us] +/-   14ms', options: ['Servidor NTP atualmente sincronizado e selecionado', 'Servidor inacessível por firewall', 'Fonte ignorada por drift alto', 'Sincronização desabilitada no timedatectl'], ans: 0, explain: '^* confirma que o cliente Chrony está sincronizado com aquela fonte.' },
  { id: 'D67', stage: 'stage8', lessonId: 'M67', format: 'order', q: 'O servidor caiu em Emergency Mode por erro no /etc/fstab. Ordene a recuperação segura:', steps: ['Diagnosticar a falha com journalctl -xb', 'Corrigir/comentar a entrada inválida em /etc/fstab', 'Rodar systemctl daemon-reload && mount -a', 'Reiniciar para confirmar boot normal'], explain: 'Nunca reinicie após editar fstab sem antes validar com daemon-reload e mount -a.' },
  { id: 'D68', stage: 'stage8', lessonId: 'M68', format: 'order', q: 'Ordene o procedimento oficial Red Hat de reset de root após dar Ctrl+X com rd.break:', steps: ['mount -o remount,rw /sysroot', 'chroot /sysroot', 'passwd root', 'touch /.autorelabel'], explain: 'Sem touch /.autorelabel, o SELinux bloqueia o login do root após reescrever /etc/shadow.' },

  // Etapa 9 (D69–D74)
  { id: 'D69', stage: 'stage9', lessonId: 'M69', format: 'blank', q: 'df -h mostra 100%, mas du soma 18 GB. Qual comando lista arquivos deletados ainda abertos?', prompt: 'lsof ____', accept: ['+L1'], explain: 'lsof +L1 mostra descritores abertos de arquivos cujo link count já é zero (deleted).' },
  { id: 'D70', stage: 'stage9', lessonId: 'M70', format: 'cmd', q: 'df -h mostra 40 GB livres, mas criar arquivo falha com "No space left on device". O que checar?', options: ['df -i (uso de inodes)', 'free -h (memória RAM)', 'swapon --show', 'lsmod'], ans: 0, explain: 'Exaustão de 100% dos inodes impede criar novos arquivos mesmo com gigabytes livres.' },
  { id: 'D71', stage: 'stage9', lessonId: 'M71', format: 'output', q: 'Em 4 vCPUs, uptime mostra load 18.4 e vmstat mostra us=9%, wa=78%, b=14. Qual é o gargalo?', snippet: 'procs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----\n r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st\n 1 14      0 410000  20000 900000    0    0  8420  9100 3200 5400  9  3 10 78  0', options: ['Gargalo de I/O de disco (processos em estado D / alto wa%)', 'Gargalo puro de CPU (precisa mais vCPUs)', 'Falta de inodes em /tmp', 'Erro de DNS em /etc/resolv.conf'], ans: 0, explain: 'No Linux, Load Average inclui processos em estado D (I/O wait): alto b + wa% = gargalo de disco.' },
  { id: 'D72', stage: 'stage9', lessonId: 'M72', format: 'cmd', q: 'Um processo sumiu sem gravar erro no próprio log. Onde encontrar a prova do OOM Killer?', options: ['dmesg -T e journalctl -k', 'crontab -l e atq', 'lsblk -f e blkid', 'ss -tulnp'], ans: 0, explain: 'O kernel registra o OOM Killer no ring buffer (dmesg -T) e no journal do kernel (journalctl -k).' },
  { id: 'D73', stage: 'stage9', lessonId: 'M73', format: 'cmd', q: 'Qual ferramenta inspeciona bibliotecas NEEDED de um binário NÃO confiável de forma estática (sem executá-lo)?', options: ['readelf -d <binario>', 'ldd <binario>', 'strace <binario>', 'chmod +x <binario>'], ans: 0, explain: 'readelf -d faz leitura estática do ELF; ldd só deve ser usado em binários confiáveis.' },
  { id: 'D74', stage: 'stage9', lessonId: 'M74', format: 'blank', q: 'Qual flag do logrotate simula a rotação em modo debug sem alterar arquivos reais?', prompt: 'logrotate ___ /etc/logrotate.d/app', accept: ['-d', '--debug'], explain: 'logrotate -d testa regras e scripts postrotate sem modificar os logs em produção.' },

  // Etapa 10 (D75–D79 + D80 Integrativo)
  { id: 'D75', stage: 'stage10', lessonId: 'M75', format: 'order', q: 'Incidente composto: disco 100% fantasma + inodes 100% + cron empilhado. Ordene a resposta:', steps: ['Diagnosticar com df -h, df -i e lsof +L1', 'Liberar descritor fantasma confirmado', 'Simular com find -print antes de limpar inodes', 'Proteger o cron com flock -n preservando jobs'], explain: 'Observe primeiro, estanque com segurança e só declare resolvido após blindar a causa raiz.' },
  { id: 'D76', stage: 'stage10', lessonId: 'M76', format: 'cmd', q: 'Load 24 com CPU 9% e um snapshot LVM COW em 94% Data%. Qual ação normaliza o I/O sem perder o volume?', options: ['lvremove do snapshot esquecido + validar uptime/iostat', 'Reiniciar o servidor mantendo o snapshot', 'Rodar mkfs.xfs no LV de origem', 'Trocar o perfil tuned para powersave'], ans: 0, explain: 'Remover o snapshot COW elimina a amplificação de escrita Copy-On-Write imediatamente.' },
  { id: 'D77', stage: 'stage10', lessonId: 'M77', format: 'cmd', q: 'Qual combinação impede que um job ETL lento volte a disparar OOM por empilhamento?', options: ['flock -n no crontab + monitoramento de memória/swap', 'Substituir crond por atd', 'Rodar o ETL com nice -20', 'Desligar a swap com swapoff -a'], ans: 0, explain: 'flock -n garante no máximo 1 instância ativa simultânea, eliminando empilhamento exponencial.' },
  { id: 'D78', stage: 'stage10', lessonId: 'M78', format: 'cmd', q: 'No Simulado EX200 Node 1, qual etapa final comprova que todas as configurações sobreviveram?', options: ['reboot e revalidação de rede, serviços, firewall, SELinux e timers', 'Apenas salvar os arquivos sem reiniciar', 'Rodar systemctl daemon-reload uma vez', 'Limpar /var/log/messages'], ans: 0, explain: 'A avaliação EX200 reinicia a VM; nada que não sobreviva ao reboot pontua.' },
  { id: 'D79', stage: 'stage10', lessonId: 'M79', format: 'cmd', q: 'No Simulado EX200 Node 2, você expandiu o LV e configurou AutoFS. O que checar após o reboot?', options: ['df -hT, tuned-adm active, systemctl is-active autofs e acesso sob demanda', 'Apenas pvs e vgs', 'Apenas cat /etc/auto.master', 'Apenas dnf repolist'], ans: 0, explain: 'Prove o tamanho real do filesystem (df -hT), perfil ativo e montagem real do AutoFS.' },
  { id: 'D80', stage: 'stage10', lessonId: 'M78', format: 'output', q: '[DRILL INTEGRATIVO] Um serviço web está active (running), mas clientes externos tomam "No route to host". Qual camada verificar?', snippet: 'systemctl is-active httpd -> active\ngetenforce -> Enforcing\nss -tulnp -> LISTEN 0.0.0.0:82\nfirewall-cmd --list-ports -> (vazio)', options: ['firewalld (--permanent --add-port=82/tcp + --reload)', 'SELinux port (o serviço já conseguiu dar bind na 82!)', 'fstab corrompido', 'Inodes esgotados em /var'], ans: 0, explain: 'Como ss -tulnp já mostra LISTEN na porta 82, o bind/SELinux passou — o bloqueio externo é no firewalld!' },
];

/* ---------------------------------------------------------------------
   DRILLS ISOLADOS DA ESPECIALIZAÇÃO SRE / MIDDLEWARE (DS01–DS05)
   --------------------------------------------------------------------- */
window.PG2.SRE_DRILLS = [
  { id: 'DS01', stage: 'sre', lessonId: 'E01', format: 'cmd', q: '[SRE] Qual afirmação sobre atributos S.M.A.R.T. (smartctl -A) é tecnicamente correta?', options: ['Devem ser interpretados como tendência e sinal preventivo, não previsão determinística isolada', 'Um único setor realocado garante falha total em 1 hora', 'smartctl só funciona em partições VFAT', 'smartctl repara bad blocks automaticamente'], ans: 0, explain: 'SMART orienta manutenção preventiva por tendência, sem dogma de um único contador isolado.' },
  { id: 'DS02', stage: 'sre', lessonId: 'E02', format: 'cmd', q: '[SRE] Um deploy JBoss gerou app-vendas.war.failed. Qual deve ser sua primeira ação?', options: ['Ler o conteúdo do .failed e o server.log antes de reiniciar', 'Rodar kill -9 no processo Java imediatamente', 'Apagar o arquivo .war do servidor', 'Desabilitar SELinux'], ans: 0, explain: 'O marcador .failed contém a exceção exata do subsistema que falhou (ex: datasource).' },
  { id: 'DS03', stage: 'sre', lessonId: 'E03', format: 'cmd', q: '[SRE] Por que coletar 3 thread dumps espaçados (jstack/jcmd) ANTES de reiniciar uma JVM congelada?', options: ['Para diferenciar thread travada/deadlock de execução normal antes de apagar a RAM', 'Porque o restart do JBoss não funciona sem 3 dumps', 'Para liberar espaço em disco imediatamente', 'Para aumentar o Heap automaticamente'], ans: 0, explain: '1 dump é foto; 3 dumps espaçados provam imobilidade/deadlock antes que o restart limpe a memória.' },
  { id: 'DS04', stage: 'sre', lessonId: 'E04', format: 'cmd', q: '[SRE] Como conferir qual certificado TLS o servidor está realmente entregando na porta 8443?', options: ['openssl s_client -connect host:8443 | openssl x509 -noout -dates', 'cat /etc/hosts', 'ss -tulnp | grep 8443', 'keytool -genkey'], ans: 0, explain: 'openssl s_client conecta no endpoint vivo e mostra o certificado servido de fato.' },
  { id: 'DS05', stage: 'sre', lessonId: 'E05', format: 'order', q: '[SRE] Plantão 03h: JBoss travado + disco 100% fantasma. Ordene o protocolo SRE:', steps: ['Coletar jstack + jstat + openssl s_client (evidências)', 'Identificar arquivo deletado aberto com lsof +L1', 'Liberar espaço em disco com segurança', 'Recarregar JBoss via jboss-cli.sh :reload e validar'], explain: 'Sempre colete evidências da RAM antes de recarregar ou reiniciar a JVM!' },
];
