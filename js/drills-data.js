/* =====================================================================
   TESTE DE NÍVEL (10) + SPRINT FLASH DRILLS (60 · 4 FORMATOS) +
   CAÇA AO BUG (24 · ETIQUETAS + IMPACTO) + COLA DE GUERRA + BIBLIOTECA
   ===================================================================== */
window.PG2 = window.PG2 || {};

/* =====================================================================
   ETAPA 0 OPCIONAL — TESTE DE NÍVEL (10 PERGUNTAS CURTAS)
   ===================================================================== */
window.PG2.PLACEMENT_QUESTIONS = [
  { stage: 1, q: 'Para salvar <strong>stdout E stderr juntos</strong> em <code>/tmp/job.log</code> no Bash, qual sintaxe é a correta?', opts: ['cmd 2>&1 > /tmp/job.log', 'cmd > /tmp/job.log 2>&1', 'cmd 1>2 /tmp/job.log'], ans: 1 },
  { stage: 2, q: 'Qual permissão transforma um diretório compartilhado para que novos arquivos <strong>herdem o grupo</strong> (SGID)?', opts: ['chmod 777 /pasta', 'chmod 2770 /pasta', 'chmod 1770 /pasta'], ans: 1 },
  { stage: 3, q: 'No Red Hat Enterprise Linux 10, qual comando descobre qual pacote fornece o binário <code>semanage</code>?', opts: ['apt-cache search semanage', 'dnf provides */semanage', 'rpm -ivh semanage'], ans: 1 },
  { stage: 4, q: 'Você instalou o pacote <code>cronie</code> no RHEL 10. Qual comando habilita o serviço de forma persistente?', opts: ['systemctl enable --now cronie', 'systemctl enable --now crond', 'systemctl start cron'], ans: 1 },
  { stage: 5, q: 'Qual comando expande um volume lógico XFS <code>/dev/vg0/vo</code> para 300M online ajustando o filesystem junto?', opts: ['lvresize -L 300M -r /dev/vg0/vo', 'lvreduce -L 300M /dev/vg0/vo', 'resize2fs /dev/vg0/vo 300M'], ans: 0 },
  { stage: 6, q: 'Após resetar a senha root via GRUB (<code>rd.break</code> + <code>chroot /sysroot</code> + <code>passwd</code>), o que impede o SELinux de travar o login?', opts: ['setenforce 0', 'touch /.autorelabel', 'systemctl daemon-reload'], ans: 1 },
  { stage: 7, q: 'Conectado via SSH, após <code>nmcli con mod "eth0" ...</code>, como aplicar sem derrubar sua sessão?', opts: ['nmcli con down "eth0"', 'nmcli con up "eth0"', 'ifconfig eth0 restart'], ans: 1 },
  { stage: 8, q: 'O Apache em <code>Listen 82</code> falhou com Permission denied no RHEL 10 (SELinux Enforcing). Qual a solução correta?', opts: ['setenforce 0', 'semanage port -a -t http_port_t -p tcp 82', 'chmod 777 /etc/httpd/conf/httpd.conf'], ans: 1 },
  { stage: 9, q: '<code>df -h</code> acusa 100%, mas <code>du -sh *</code> soma só 2 GB. Como flagrar o arquivo deletado ainda aberto?', opts: ['lsof +L1', 'df -i', 'lsblk -f'], ans: 0 },
  { stage: 9, q: 'Servidor com 4 vCPUs, CPU user em 10% e <strong>Load Average 20.0</strong>. O que explica esse Load no Linux?', opts: ['Falta de vCPU', 'Processos em estado D (I/O Wait) também entram no Load Average', 'Bug do uptime'], ans: 1 },
];

/* =====================================================================
   SPRINT FLASH DRILLS (60 CARTAS · 4 FORMATOS · 20s / 45s)
   fmt: 'cmd' (20s) | 'blank' (20s) | 'output' (45s) | 'order' (45s)
   ===================================================================== */
window.PG2.SPRINT_DRILLS = [
  // ---- ETAPA 1: SHELL, ARQUIVOS & TEXTO ----
  {
    cat: 'stage1', lessonId: 'e1-pipes-redir', fmt: 'cmd', timeSec: 20, tag: 'Etapa 1 · Redirecionamento',
    q: 'Para salvar <strong>stdout E stderr juntos</strong> no arquivo <code>/var/log/job.log</code> no Bash, qual sintaxe é a correta?',
    opts: ['script.sh 2>&1 > /var/log/job.log', 'script.sh > /var/log/job.log 2>&1', 'script.sh 1>2 /var/log/job.log', 'script.sh | > /var/log/job.log'],
    ans: 1,
    exp: 'O Bash avalia da esquerda para a direita: primeiro aponte stdout (>) para o arquivo e só depois copie stderr (2>&1) para o mesmo destino.',
  },
  {
    cat: 'stage1', lessonId: 'e1-identidade', fmt: 'cmd', timeSec: 20, tag: 'Etapa 1 · /proc',
    q: 'No Linux (FHS), o que realmente é o diretório <code>/proc</code> (como <code>/proc/cpuinfo</code> e <code>/proc/meminfo</code>)?',
    opts: ['Um backup estático salvo em disco no boot', 'Um pseudo-filesystem virtual em RAM exposto ao vivo pelo kernel', 'A pasta de RPMs baixados pelo DNF', 'Logs do systemd'],
    ans: 1,
    exp: '/proc não ocupa disco — o kernel gera esses arquivos dinamicamente em memória com telemetria viva.',
  },
  {
    cat: 'stage1', lessonId: 'e1-sed-encoding', fmt: 'cmd', timeSec: 20, tag: 'Etapa 1 · CRLF',
    q: 'Um script <code>deploy.sh</code> editado no Windows falha no Linux com <code>/bin/bash^M: bad interpreter</code>. Qual comando resolve na hora?',
    opts: ['chmod 777 deploy.sh', 'dos2unix deploy.sh', 'gzip deploy.sh', 'cat deploy.sh'],
    ans: 1,
    exp: 'Windows usa CRLF (\\r\\n) e o Linux espera LF (\\n). dos2unix remove os caracteres ^M instantaneamente.',
  },
  {
    cat: 'stage1', lessonId: 'e1-find', fmt: 'blank', timeSec: 20, tag: 'Etapa 1 · Complete a Lacuna',
    q: 'Complete o <code>find</code> para copiar arquivos entre 30k e 50k de <code>/usr/bin</code>:<br/><code>find /usr/bin -size +30k ______ -type f -exec cp -pf {} /root/findfiles/ \\;</code>',
    opts: ['-size -50k', '-size +50k', '-max 50k', '-less 50k'],
    ans: 0,
    exp: '+30k significa maior que 30 KB e -50k significa menor que 50 KB.',
  },
  {
    cat: 'stage1', lessonId: 'e1-find', fmt: 'cmd', timeSec: 20, tag: 'Etapa 1 · find -xdev',
    q: 'Qual opção do <code>find</code> impede que a busca em <code>/</code> entre em compartilhamentos NFS ou montagens externas lentas?',
    opts: ['-xdev', '-maxdepth 0', '-atime +100', '-exec'],
    ans: 0,
    exp: 'find / -xdev restringe a varredura ao mesmo dispositivo/filesystem, evitando travar em NFS.',
  },
  {
    cat: 'stage1', lessonId: 'e1-links', fmt: 'output', timeSec: 45, tag: 'Etapa 1 · Interpretar Saída',
    q: 'O que esta saída de <code>ls -li</code> prova?<pre>524891 -rw-r--r-- 2 root root 64 /etc/hosts\n524891 -rw-r--r-- 2 root root 64 /tmp/hard_hosts\n781204 lrwxrwxrwx 1 root root 10 /tmp/sym_hosts -> /etc/hosts</pre>',
    opts: [
      'hard_hosts compartilha o mesmo inode (524891) que /etc/hosts; sym_hosts tem inode próprio (781204)',
      'hard_hosts é uma cópia independente em disco ocupando espaço duplicado',
      'sym_hosts sobrevive mesmo se /etc/hosts for apagado',
      'Ambos têm o mesmo número de inode',
    ],
    ans: 0,
    exp: 'Hard link aponta direto para o mesmo inode (Links: 2) e sobrevive se apagar o nome original; symlink tem inode próprio e quebra se o alvo sumir.',
  },
  {
    cat: 'stage1', lessonId: 'e1-tar-compact', fmt: 'cmd', timeSec: 20, tag: 'Etapa 1 · Disco',
    q: 'Qual combinação mostra as maiores pastas do diretório atual ordenadas da maior para a menor (lembrando que <code>*</code> ignora ocultos)?',
    opts: ['ls -a | sort', 'du -sk * | sort -rn', 'df -i | head', 'tar -tf *'],
    ans: 1,
    exp: 'du -sk * calcula em KB e sort -rn ordena numericamente decrescente (para incluir ocultos, use du -h --max-depth=1).',
  },
  {
    cat: 'stage1', lessonId: 'e1-vim', fmt: 'cmd', timeSec: 20, tag: 'Etapa 1 · Vim',
    q: 'Você editou <code>/etc/fstab</code> no <code>vim</code> mas percebeu que bagunçou o arquivo e quer <strong>sair SEM salvar nada</strong>. O que digitar após <code>Esc</code>?',
    opts: [':wq', ':q!', ':x', 'Ctrl+Z'],
    ans: 1,
    exp: ':q! força saída descartando alterações; :wq salva e sai.',
  },

  // ---- ETAPA 2: USUÁRIOS, PERMISSÕES & SUDO ----
  {
    cat: 'stage2', lessonId: 'e2-perms-rwx', fmt: 'output', timeSec: 45, tag: 'Etapa 2 · Interpretar Saída',
    q: 'Qual valor octal corresponde exatamente à permissão <code>-rwxr-x---</code> exibida no <code>ls -l</code>?',
    opts: ['640', '750', '755', '2750'],
    ans: 1,
    exp: 'Dono rwx (4+2+1=7), Grupo r-x (4+1=5), Outros --- (0) → 750.',
  },
  {
    cat: 'stage2', lessonId: 'e2-users-groups', fmt: 'cmd', timeSec: 20, tag: 'Etapa 2 · Usuários',
    q: 'Qual a diferença entre <code>useradd -g sysmgrs john</code> e <code>useradd -G sysmgrs john</code>?',
    opts: ['Nenhuma, são idênticas', '-g define grupo PRIMÁRIO; -G adiciona como grupo SUPLEMENTAR (secundário)', '-G cria o grupo automaticamente', '-g desabilita o shell'],
    ans: 1,
    exp: 'Na prova quase sempre pedem grupo suplementar/secundário → use -G maiúsculo (e em usuários já existentes, usermod -aG!).',
  },
  {
    cat: 'stage2', lessonId: 'e2-sgid', fmt: 'cmd', timeSec: 20, tag: 'Etapa 2 · SGID',
    q: 'Qual comando transforma <code>/mnt/shares</code> em diretório colaborativo onde novos arquivos <strong>herdam o grupo</strong>?',
    opts: ['chmod 777 /mnt/shares', 'chmod 2770 /mnt/shares', 'chmod 1770 /mnt/shares', 'chmod 4770 /mnt/shares'],
    ans: 1,
    exp: '2 = SGID (herança de grupo → drwxrws---). 1 = Sticky bit; 4 = SUID.',
  },
  {
    cat: 'stage2', lessonId: 'e2-umask', fmt: 'output', timeSec: 45, tag: 'Etapa 2 · Interpretar Umask',
    q: 'Com <code>umask 277</code> ativa em <code>/home/john/.bashrc</code>, com qual permissão nascem um <strong>arquivo</strong> (base 666) e um <strong>diretório</strong> (base 777) criados por <code>john</code>?',
    opts: ['Arquivo 644 e Diretório 755', 'Arquivo 400 (r--------) e Diretório 500 (r-x------)', 'Arquivo 277 e Diretório 277', 'Arquivo 000 e Diretório 000'],
    ans: 1,
    exp: 'A umask subtrai permissões: 666 − 277 = 400 para arquivos; 777 − 277 = 500 para diretórios.',
  },
  {
    cat: 'stage2', lessonId: 'e2-sudo', fmt: 'blank', timeSec: 20, tag: 'Etapa 2 · Complete a Lacuna',
    q: 'Após criar <code>/etc/sudoers.d/sysmgrs</code> com <code>chmod 440</code>, complete o comando para validar <strong>especificamente</strong> esse arquivo:<br/><code>visudo ____ /etc/sudoers.d/sysmgrs</code>',
    opts: ['-cf', '-x', '-u', '--reload'],
    ans: 0,
    exp: 'visudo -cf <arquivo> checa (-c) o arquivo específico (-f) antes que qualquer erro possa trancar o sudo.',
  },
  {
    cat: 'stage2', lessonId: 'e2-chattr-suid', fmt: 'output', timeSec: 45, tag: 'Etapa 2 · Interpretar Saída',
    q: 'Mesmo como <code>root</code>, você recebeu <code>Operation not permitted</code> ao editar <code>/etc/resolv.conf</code> e <code>lsattr</code> mostrou:<pre>----i--------- /etc/resolv.conf</pre>Qual comando resolve?',
    opts: ['chmod 777 /etc/resolv.conf', 'chattr -i /etc/resolv.conf', 'setenforce 0', 'chown root:root /etc/resolv.conf'],
    ans: 1,
    exp: 'O bit +i (imutável) bloqueia até o root e não é afetado por chmod. Destrave com chattr -i.',
  },

  // ---- ETAPA 3: PACOTES & REPOSITÓRIOS (RHEL 10) ----
  {
    cat: 'stage3', lessonId: 'e3-rpm-provides', fmt: 'cmd', timeSec: 20, tag: 'Etapa 3 · RPM',
    q: 'No RHEL 10, qual comando descobre <strong>qual pacote RPM</strong> é dono do arquivo <code>/etc/httpd/conf/httpd.conf</code>?',
    opts: ['dpkg -S /etc/httpd/conf/httpd.conf', 'rpm -qf /etc/httpd/conf/httpd.conf', 'rpm -qa /etc/httpd/conf/httpd.conf', 'dnf search /etc/httpd/conf/httpd.conf'],
    ans: 1,
    exp: 'rpm -qf (--query --file) informa qual pacote instalou um arquivo específico. (dpkg é só Debian/Ubuntu!).',
  },
  {
    cat: 'stage3', lessonId: 'e3-rpm-provides', fmt: 'cmd', timeSec: 20, tag: 'Etapa 3 · DNF',
    q: 'Você digitou <code>semanage</code> na prova RHCSA e recebeu <code>command not found</code>. Como achar o pacote exato no RHEL 10?',
    opts: ['dnf provides */semanage', 'apt-cache search semanage', 'rpm -ivh semanage', 'dnf repolist semanage'],
    ans: 0,
    exp: 'dnf provides */semanage consulta BaseOS/AppStream e retorna policycoreutils-python-utils.',
  },
  {
    cat: 'stage3', lessonId: 'e3-rpm-provides', fmt: 'cmd', timeSec: 20, tag: 'Etapa 3 · RPM Configs',
    q: 'Qual comando lista <strong>APENAS os arquivos de configuração</strong> instalados pelo pacote <code>httpd</code>?',
    opts: ['rpm -ql httpd', 'rpm -qc httpd', 'rpm -qi httpd', 'rpm -e httpd'],
    ans: 1,
    exp: '-qc (--configfiles) filtra só arquivos de configuração; -ql lista todos; -qi mostra metadados.',
  },
  {
    cat: 'stage3', lessonId: 'e3-flatpak', fmt: 'cmd', timeSec: 20, tag: 'Etapa 3 · Novidade V10',
    q: 'Para instalar <code>codium</code> via Flatpak do remote <code>flatdb</code> <strong>apenas para <code>student</code></strong>, qual passo evita zerar a questão?',
    opts: ['Rodar flatpak install como root usando --system', 'Trocar para o usuário (su - student) e usar --user no remote-add e no install', 'Editar /etc/flatpak.conf', 'Dar sudo NOPASSWD para student'],
    ans: 1,
    exp: 'Instalar como root grava em /var/lib/flatpak (--system) e zera! Sempre su - student + --user.',
  },

  // ---- ETAPA 4: PROCESSOS, SERVIÇOS & AGENDAMENTO ----
  {
    cat: 'stage4', lessonId: 'e4-systemctl', fmt: 'cmd', timeSec: 20, tag: 'Etapa 4 · Persistência',
    q: 'Qual a diferença entre <code>systemctl start httpd</code> e <code>systemctl enable --now httpd</code>?',
    opts: ['Nenhuma diferença', 'start liga só agora (morre no reboot); enable --now liga agora E garante início no boot', 'enable --now só agenda para o boot sem iniciar agora', 'start só funciona no RHEL 8'],
    ans: 1,
    exp: 'Princípio 5: "funciona agora" ≠ "sobrevive ao reboot". Use enable --now para ambos!',
  },
  {
    cat: 'stage4', lessonId: 'e4-ps-kill', fmt: 'cmd', timeSec: 20, tag: 'Etapa 4 · Sinais',
    q: 'Qual sinal <code>kill</code> pede que um daemon <strong>recarregue a configuração sem derrubar o processo</strong>?',
    opts: ['kill -9 (SIGKILL)', 'kill -1 (SIGHUP)', 'kill -15 (SIGTERM)', 'kill -19 (SIGSTOP)'],
    ans: 1,
    exp: 'SIGHUP (1) pede reload limpo; SIGTERM (15) pede encerramento gracioso; SIGKILL (9) mata à força.',
  },
  {
    cat: 'stage4', lessonId: 'e4-bg-tmux', fmt: 'cmd', timeSec: 20, tag: 'Etapa 4 · Background',
    q: 'Você disparou um comando demorado no terminal sem <code>&amp;</code>. Qual sequência <strong>pausa e joga para background</strong> sem matar?',
    opts: ['Ctrl+C seguido de fg', 'Ctrl+Z seguido de bg (e disown -h se for fechar o SSH)', 'Ctrl+D seguido de exit', 'Ctrl+U seguido de !!'],
    ans: 1,
    exp: 'Ctrl+Z suspende o processo; bg retoma em segundo plano; disown -h protege contra SIGHUP.',
  },
  {
    cat: 'stage4', lessonId: 'e4-bg-tmux', fmt: 'cmd', timeSec: 20, tag: 'Etapa 4 · tmux',
    q: 'Você precisa rodar uma migração de 2h via SSH e reconectar depois vendo todo o output ao vivo. Qual a melhor ferramenta?',
    opts: ['Rodar ./migracao.sh &', 'Abrir sessão no tmux (tmux new -s migracao)', 'Usar cat migracao.sh', 'Mudar para rescue.target'],
    ans: 1,
    exp: 'tmux mantém o pseudo-terminal vivo mesmo se a VPN/SSH cair; reconecte com tmux attach -t migracao.',
  },
  {
    cat: 'stage4', lessonId: 'e4-cron-basic', fmt: 'cmd', timeSec: 20, tag: 'Etapa 4 · Pegadinha Cron',
    q: 'Após instalar o pacote <code>cronie</code> no RHEL 10, qual comando habilita o daemon de agendamento?',
    opts: ['systemctl enable --now cronie', 'systemctl enable --now crond', 'systemctl enable --now crontab', 'service cronie start'],
    ans: 1,
    exp: 'Pegadinha clássica: o pacote se chama cronie, mas a unit systemd é crond! (E se /etc/cron.allow existir, cron.deny é ignorado!)',
  },
  {
    cat: 'stage4', lessonId: 'e4-cron-flock', fmt: 'cmd', timeSec: 20, tag: 'Etapa 4 · Cron Lock',
    q: 'Como impedir no <code>crontab</code> que uma segunda cópia do script comece se a anterior ainda não terminou?',
    opts: ['Usar & no final da linha', 'Envolver com /usr/bin/flock -n /var/lock/job.lock', 'Colocar sleep 60 antes', 'Rodar como nobody'],
    ans: 1,
    exp: 'flock -n (non-blocking) tenta obter lock exclusivo; se já estiver travado, sai na hora sem empilhar processos.',
  },
  {
    cat: 'stage4', lessonId: 'e4-cron-flock', fmt: 'cmd', timeSec: 20, tag: 'Etapa 4 · Prioridade',
    q: 'Como rodar um script pesado dando a <strong>menor prioridade possível de CPU e Disco</strong>?',
    opts: ['nice -n -20 ionice -c1 ./script.sh', 'nice -n 19 ionice -c3 ./script.sh', 'renice 0 ./script.sh', 'nohup -low ./script.sh'],
    ans: 1,
    exp: 'No Linux, nice 19 é a MENOR prioridade de CPU (-20 é a mais alta!) e ionice -c3 (Idle) só usa disco ocioso.',
  },
  {
    cat: 'stage4', lessonId: 'e4-systemd-timer', fmt: 'cmd', timeSec: 20, tag: 'Etapa 4 · Systemd Timer',
    q: 'Num par <code>log_capture.service</code> (<code>Type=oneshot</code>) + <code>log_capture.timer</code>, qual unit você habilita?',
    opts: ['log_capture.service', 'log_capture.timer', 'timers.target', 'Ambas, senão não funciona'],
    ans: 1,
    exp: '[Install] (WantedBy=timers.target) vai APENAS no .timer, e você habilita somente o .timer (confira com systemctl list-timers --all).',
  },
  {
    cat: 'stage4', lessonId: 'e4-targets', fmt: 'cmd', timeSec: 20, tag: 'Etapa 4 · Shutdown',
    q: 'Um colega agendou um reboot errado com <code>shutdown -r +10</code> em produção! Qual comando <strong>cancela imediatamente</strong>?',
    opts: ['shutdown -c', 'reboot --cancel', 'kill -9 1', 'systemctl stop reboot'],
    ans: 0,
    exp: 'shutdown -c cancela qualquer desligamento/reinicialização agendada e notifica os usuários.',
  },

  // ---- ETAPA 5: ARMAZENAMENTO, LVM & SNAPSHOTS ----
  {
    cat: 'stage5', lessonId: 'e5-part-fstab', fmt: 'order', timeSec: 45, tag: 'Etapa 5 · Ordene os Passos',
    q: 'Qual a <strong>ordem correta</strong> para criar uma partição XFS nova em <code>/dev/sdb</code> e garantir que sobreviva ao reboot?',
    opts: [
      'fdisk → partprobe → mkfs.xfs → blkid (UUID no fstab) → systemctl daemon-reload → mount -a → reboot',
      'mkfs.xfs → fdisk → mount -a → blkid → partprobe',
      'fdisk → mount -a → mkfs.xfs → reboot',
      'blkid → fdisk → swapon -a → partprobe',
    ],
    ans: 0,
    exp: 'Ritual dos 4 Mandamentos: fdisk → partprobe → mkfs → blkid (UUID=) → daemon-reload → mount -a → reboot.',
  },
  {
    cat: 'stage5', lessonId: 'e5-lvm-pe', fmt: 'cmd', timeSec: 20, tag: 'Etapa 5 · LVM PE',
    q: 'Para criar um VG <code>qagroup</code> com Physical Extent de <code>16 MiB</code> e LV <code>qa</code> com exatamente <code>60 extensões</code>, quais flags são corretas?',
    opts: ['vgcreate -p 16M e lvcreate -L 60', 'vgcreate -s 16M e lvcreate -l 60', 'vgcreate -L 16M e lvcreate -s 60', 'vgcreate -e 16M e lvcreate -n 60'],
    ans: 1,
    exp: '-s define PE size no vgcreate; -l (minúsculo) define quantidade de extents no lvcreate (-L maiúsculo é tamanho em M/G).',
  },
  {
    cat: 'stage5', lessonId: 'e5-lvm-grow', fmt: 'cmd', timeSec: 20, tag: 'Etapa 5 · LVM Online',
    q: 'Qual comando expande um LV XFS <code>/dev/vg0/vo</code> para <code>230M</code> online ajustando o filesystem junto?',
    opts: ['lvresize -L 230M -r /dev/vg0/vo', 'lvextend -L 230M /dev/vg0/vo (sem -r e sem xfs_growfs)', 'resize2fs /dev/vg0/vo 230M', 'lvreduce -L 230M -r /dev/vg0/vo'],
    ans: 0,
    exp: 'A flag -r aciona automaticamente xfs_growfs (ou resize2fs). Também vale lvextend seguido de xfs_growfs /mnt/vo!',
  },
  {
    cat: 'stage5', lessonId: 'e5-lvm-shrink', fmt: 'order', timeSec: 45, tag: 'Etapa 5 · Ordene os Passos',
    q: 'Qual a <strong>ordem obrigatória e segura</strong> para reduzir um volume lógico <strong>ext4</strong> sem corromper dados?',
    opts: [
      'umount → e2fsck -f → resize2fs (1º FS) → lvreduce (2º LV) → mount -a',
      'lvreduce → resize2fs → umount → e2fsck -f',
      'resize2fs online → lvreduce → umount',
      'XFS reduz igual ao ext4 usando lvreduce -r',
    ],
    ans: 0,
    exp: 'Regra vital: XFS NÃO reduz! Para ext4, o filesystem (resize2fs) SEMPRE diminui ANTES do LV (lvreduce).',
  },
  {
    cat: 'stage5', lessonId: 'e5-lvm-snap', fmt: 'cmd', timeSec: 20, tag: 'Etapa 5 · Snapshots',
    q: 'O que acontece se um <strong>LVM Snapshot</strong> atingir <code>100% Data%</code> e qual o detalhe crítico do <code>lvconvert --merge</code>?',
    opts: [
      'O snapshot fica inválido (100% Data%) e degrada I/O; o merge só executa após desmontar e reativar a origem',
      'O snapshot expande sozinho usando a RAM sem impacto',
      'O merge acontece instantaneamente sem desmontar nem reiniciar',
      'Nada acontece, snapshot é igual a RAID-1',
    ],
    ans: 0,
    exp: 'Snapshot COW a 100% invalida o snapshot! E lvconvert --merge só aplica após desmontar e reativar a origem (ou no próximo boot se for /).',
  },
  {
    cat: 'stage5', lessonId: 'e5-iso-fuser', fmt: 'cmd', timeSec: 20, tag: 'Etapa 5 · umount busy',
    q: '<code>umount /mnt/iso</code> falhou com <code>target is busy</code>. Qual sequência segura identifica quem trava antes de encerrar?',
    opts: ['rm -rf /mnt/iso', '1º fuser -vm /mnt/iso (ver quem é!) → 2º fuser -km /mnt/iso → 3º umount /mnt/iso', 'partprobe /mnt/iso', 'reboot -f'],
    ans: 1,
    exp: 'Sempre inspecione com fuser -vm antes de usar fuser -km (pois -k envia SIGKILL aos processos!).',
  },

  // ---- ETAPA 6: BOOT, TEMPO & DESEMPENHO BASE ----
  {
    cat: 'stage6', lessonId: 'e6-tuned', fmt: 'cmd', timeSec: 20, tag: 'Etapa 6 · Tuned',
    q: 'Antes de aplicar um perfil com <code>tuned-adm profile</code> na prova RHCSA, qual comando você SEMPRE roda primeiro?',
    opts: ['tuned-adm best', 'tuned-adm recommend', 'tuned-adm auto', 'sysctl -a'],
    ans: 1,
    exp: 'tuned-adm recommend analisa a máquina e devolve o perfil exato esperado (ex.: virtual-guest).',
  },
  {
    cat: 'stage6', lessonId: 'e6-chrony', fmt: 'cmd', timeSec: 20, tag: 'Etapa 6 · Chrony',
    q: 'Após adicionar <code>server classroom.example.com iburst</code> em <code>/etc/chrony.conf</code>, quais 2 cuidados garantem o <code>^*</code> no <code>chronyc sources -v</code>?',
    opts: ['Comentar a linha pool padrão E reiniciar o serviço chronyd', 'Apagar o arquivo driftfile', 'Rodar setenforce 0', 'Desabilitar o NetworkManager'],
    ans: 0,
    exp: 'Sem comentar o pool padrão ele pode sincronizar fora; sem systemctl restart chronyd a nova config não entra em memória.',
  },
  {
    cat: 'stage6', lessonId: 'e6-grub-reset', fmt: 'order', timeSec: 45, tag: 'Etapa 6 · Ordene os Passos',
    q: 'Qual a sequência oficial Red Hat (<code>rd.break</code>) para resetar a senha root sem o SELinux travar o login depois?',
    opts: [
      'rd.break no GRUB → mount -o remount,rw /sysroot → chroot /sysroot → passwd → touch /.autorelabel → exit → reboot',
      'rd.break → passwd → reboot (sem /.autorelabel)',
      'rd.break → chroot /sysroot → setenforce 0 → passwd',
      'grub2-mkconfig → passwd → reboot',
    ],
    ans: 0,
    exp: 'No rd.break, /sysroot monta ro (precisa remount,rw + chroot) e touch /.autorelabel é obrigatório para o SELinux aceitar /etc/shadow!',
  },

  // ---- ETAPA 7: REDE, SSH & COMPARTILHAMENTO ----
  {
    cat: 'stage7', lessonId: 'e7-net-triage', fmt: 'cmd', timeSec: 20, tag: 'Etapa 7 · Rede RHEL 10',
    q: 'No RHEL 10, qual comando moderno substitui o legado <code>netstat -tupl</code> para ver portas TCP/UDP ouvindo e o PID?',
    opts: ['ss -tulnp', 'ip route show', 'ping -p', 'whois localhost'],
    ans: 0,
    exp: 'ss (Socket Statistics, iproute2) é o padrão nativo do RHEL 10 — mais rápido e sempre instalado.',
  },
  {
    cat: 'stage7', lessonId: 'e7-net-triage', fmt: 'cmd', timeSec: 20, tag: 'Etapa 7 · DNS Reverso',
    q: 'Qual comando faz consulta <strong>DNS reversa (PTR)</strong> para descobrir o hostname de <code>10.129.203.120</code>?',
    opts: ['dig -x 10.129.203.120', 'ping -r 10.129.203.120', 'ethtool 10.129.203.120', 'ss -x 10.129.203.120'],
    ans: 0,
    exp: 'dig -x <IP> faz lookup PTR direto (pacote bind-utils).',
  },
  {
    cat: 'stage7', lessonId: 'e7-nmcli-static', fmt: 'cmd', timeSec: 20, tag: 'Etapa 7 · Keyfile RHEL 10',
    q: 'No RHEL 10, onde o NetworkManager armazena os perfis de rede criados pelo <code>nmcli</code>?',
    opts: ['/etc/sysconfig/network-scripts/ifcfg-*', '/etc/NetworkManager/system-connections/*.nmconnection (formato keyfile)', '/etc/netplan/*.yaml', '/etc/interfaces'],
    ans: 1,
    exp: 'ifcfg-* foi removido no RHEL 9/10! O formato atual é keyfile (.nmconnection) gerenciado pelo nmcli.',
  },
  {
    cat: 'stage7', lessonId: 'e7-autofs', fmt: 'cmd', timeSec: 20, tag: 'Etapa 7 · AutoFS',
    q: 'Qual linha no <code>/etc/auto.master</code> configura um <strong>Mapa Indireto</strong> sob <code>/rhome</code>?',
    opts: ['/-   /etc/auto.rhome', '/rhome   /etc/auto.rhome', '/rhome/remoteuser18   serverb:/rhome', 'autofs /rhome nfs rw'],
    ans: 1,
    exp: 'Mapa indireto aponta o diretório pai (/rhome) para o arquivo de mapa (/etc/auto.rhome). Mapa direto usa /-.',
  },
  {
    cat: 'stage7', lessonId: 'e7-rsync', fmt: 'blank', timeSec: 20, tag: 'Etapa 7 · Complete a Lacuna',
    q: 'Antes de rodar <code>rsync -avz -e ssh --delete</code> em produção, qual flag você adiciona para <strong>simular sem apagar nada</strong>?<br/><code>rsync -avz___ -e ssh --delete /opt/app/ backup@node2:/srv/backup/</code>',
    opts: ['n (ou --dry-run)', 'f (ou --force)', 'x (ou --kill)', 'r (ou --reset)'],
    ans: 0,
    exp: 'Sempre rode com -n (--dry-run) antes de --delete para conferir exatamente o que seria apagado no destino!',
  },
  {
    cat: 'stage7', lessonId: 'e7-gpg', fmt: 'cmd', timeSec: 20, tag: 'Etapa 7 · GPG',
    q: 'Como criptografar rapidamente um arquivo <code>credenciais.txt</code> com senha simétrica no terminal Linux?',
    opts: ['gpg -c credenciais.txt', 'md5sum credenciais.txt', 'dos2unix credenciais.txt', 'chattr +i credenciais.txt'],
    ans: 0,
    exp: 'gpg -c gera credenciais.txt.gpg (AES256); para abrir depois, gpg -d credenciais.txt.gpg.',
  },

  // ---- ETAPA 8: SEGURANÇA (FIREWALL & SELINUX) ----
  {
    cat: 'stage8', lessonId: 'e8-firewalld', fmt: 'blank', timeSec: 20, tag: 'Etapa 8 · Complete a Lacuna',
    q: 'Complete para abrir <code>82/tcp</code> de forma persistente e já ativa em execução:<br/><code>firewall-cmd --permanent --add-port=82/tcp && firewall-cmd ________</code>',
    opts: ['--reload', '--restart', '--save', '--apply-now'],
    ans: 0,
    exp: '--permanent sozinho só grava no disco; --reload carrega a regra na memória imediatamente!',
  },
  {
    cat: 'stage8', lessonId: 'e8-selinux-port', fmt: 'cmd', timeSec: 20, tag: 'Etapa 8 · SELinux Porta',
    q: 'O Apache em <code>Listen 82</code> falhou ao subir mesmo com firewall liberado. O que falta mantendo <code>Enforcing</code>?',
    opts: ['setenforce 0', 'semanage port -a -t http_port_t -p tcp 82', 'chmod 777 /etc/httpd/conf/httpd.conf', 'nmcli con reload'],
    ans: 1,
    exp: 'semanage port -a -t http_port_t -p tcp 82 autoriza a porta 82 na política SELinux sem desligar a segurança.',
  },
  {
    cat: 'stage8', lessonId: 'e8-selinux-port', fmt: 'cmd', timeSec: 20, tag: 'Etapa 8 · SELinux 403',
    q: 'O Apache subiu na porta 82, mas retorna <strong>403 Forbidden</strong> nos arquivos HTML em <code>/var/www/html</code>. Qual comando corrige?',
    opts: ['restorecon -Rv /var/www/html/', 'chcon -t tmp_t /var/www/html/*', 'rm -rf /var/www/html/*', 'setenforce Permissive'],
    ans: 0,
    exp: 'restorecon -Rv restaura o contexto padrão httpd_sys_content_t sem alterar o conteúdo dos arquivos.',
  },

  // ---- ETAPA 9: DIAGNÓSTICO DE PRODUÇÃO & TRILHA JBOSS ----
  {
    cat: 'stage9', lessonId: 'e9-ghost-disk', fmt: 'cmd', timeSec: 20, tag: 'Etapa 9 · Disco Fantasma',
    q: '<code>df -h</code> mostra <code>/opt/jboss</code> em <strong>100%</strong>, mas <code>du -sh *</code> só soma 2 GB. Qual comando flagra o culpado?',
    opts: ['lsof +L1', 'lsblk -f', 'df -i', 'find /opt/jboss -size +1G'],
    ans: 0,
    exp: 'lsof +L1 lista arquivos deletados (link count < 1) mas ainda abertos por um file descriptor ativo.',
  },
  {
    cat: 'stage9', lessonId: 'e9-ghost-disk', fmt: 'cmd', timeSec: 20, tag: 'Etapa 9 · Zerar Log',
    q: 'Qual o jeito SEGURO de zerar um <code>server.log</code> gigante em uso pelo JBoss liberando espaço na hora?',
    opts: ['rm -f server.log && touch server.log', 'truncate -s 0 server.log', 'mv server.log /dev/null', 'chmod 000 server.log'],
    ans: 1,
    exp: 'truncate -s 0 (ou : > server.log) zera o conteúdo mantendo o mesmo inode/FD aberto pela JVM.',
  },
  {
    cat: 'stage9', lessonId: 'e9-inodes', fmt: 'cmd', timeSec: 20, tag: 'Etapa 9 · Inodes',
    q: 'A aplicação acusa <code>No space left on device</code>, mas <code>df -h</code> mostra 50 GB livres. O que você roda nos próximos 2 segundos?',
    opts: ['free -h', 'df -i', 'swapon --show', 'partprobe /dev/sda'],
    ans: 1,
    exp: 'df -i revela IUse% 100% causada por milhões de arquivos pequenos.',
  },
  {
    cat: 'stage9', lessonId: 'e9-load-avg', fmt: 'output', timeSec: 45, tag: 'Etapa 9 · Interpretar vmstat',
    q: 'Num servidor de 4 vCPUs com Load Average 18.4, o <code>vmstat 1</code> mostra:<pre> r  b  si  so  us sy id wa\n 1 14   0   0  11  5  8 76</pre>Qual o diagnóstico correto?',
    opts: [
      'Gargalo severo de I/O de disco (14 processos em estado D e 76% iowait)',
      'CPU saturada em código Java (precisa mais vCPUs)',
      'Falta de memória RAM fazendo swap thrashing',
      'Servidor completamente ocioso',
    ],
    ans: 0,
    exp: 'r=1 (fila CPU baixa), b=14 (14 processos bloqueados em estado D) e wa=76% provam gargalo de disco/NFS — confirme com iostat -xz!',
  },
  {
    cat: 'stage9', lessonId: 'e9-oom', fmt: 'cmd', timeSec: 20, tag: 'Etapa 9 · OOM Killer',
    q: 'O JBoss sumiu do ar sem gravar exceção no <code>server.log</code>. Onde você comprova se foi o <strong>OOM Killer</strong>?',
    opts: ['cat /etc/fstab', 'dmesg -T | grep -iE "oom|killed"', 'tuned-adm active', 'ss -tulnp'],
    ans: 1,
    exp: 'O OOM Killer envia SIGKILL imediato — a evidência fica no kernel ring buffer (dmesg -T ou journalctl -k).',
  },
  {
    cat: 'stage9', lessonId: 'e9-strace', fmt: 'cmd', timeSec: 20, tag: 'Etapa 9 · Debug Syscalls',
    q: 'Um binário fecha mudo sem gerar log. Qual comando mostra exatamente qual arquivo retornou <code>ENOENT</code> ou <code>EACCES</code>?',
    opts: ['strace -e openat /opt/app/worker', 'rpm -qa worker', 'uname -r', 'df -h'],
    ans: 0,
    exp: 'strace intercepta syscalls em tempo real e aponta exatamente o arquivo ausente ou sem permissão.',
  },
  {
    cat: 'stage9', lessonId: 'e9-hw-smart', fmt: 'cmd', timeSec: 20, tag: 'Etapa 9 · S.M.A.R.T.',
    q: 'Qual comando lê contadores físicos S.M.A.R.T. (setores realocados e temperatura) de <code>/dev/sda</code>?',
    opts: ['smartctl -A /dev/sda', 'lsblk -f /dev/sda', 'partprobe /dev/sda', 'df -h /dev/sda'],
    ans: 0,
    exp: 'smartctl -i e smartctl -A (pacote smartmontools) antecipam falhas físicas de HD/SSD.',
  },
  {
    cat: 'stage9', lessonId: 'e9-jboss-dump', fmt: 'cmd', timeSec: 20, tag: 'Trilha JBoss · Pré-Restart',
    q: 'O JBoss congelou. Qual a <strong>primeira ação de sênior</strong> ANTES de reiniciar a JVM?',
    opts: ['Rodar kill -9 imediatamente', 'Coletar 3 thread dumps (jstack/jcmd) + conferir GC (jstat -gcutil)', 'Apagar standalone/data', 'Dar chmod 777 no standalone.xml'],
    ans: 1,
    exp: 'Sem thread dumps e leitura de jstat antes do restart, toda a evidência de deadlock/pool/GC some para sempre.',
  },
  {
    cat: 'stage9', lessonId: 'e9-jboss-dump', fmt: 'output', timeSec: 45, tag: 'Trilha JBoss · Interpretar jstat',
    q: 'No <code>jstat -gcutil 4821 1000 5</code>, a coluna <code>O</code> (Old Gen) trava em <strong>99.9%</strong> e <code>FGC</code> sobe toda hora. O que é isso?',
    opts: ['Disco cheio', 'GC Thrashing / provável vazamento de memória (Memory Leak) na JVM', 'Firewall bloqueando 8080', 'NTP dessincronizado'],
    ans: 1,
    exp: 'Old Gen em ~100% com Full GCs incessantes congela as threads da aplicação (Stop-the-World).',
  },
  {
    cat: 'stage9', lessonId: 'e9-jboss-deploy', fmt: 'cmd', timeSec: 20, tag: 'Trilha JBoss · Deploy',
    q: 'Apareceu <code>app.war.failed</code> em <code>standalone/deployments/</code>. Qual o primeiro passo?',
    opts: ['Renomear para app.war.deployed na marra', 'Ler o conteúdo de app.war.failed (a causa exata está escrita dentro!)', 'Reinstalar o Java', 'Executar setenforce 0'],
    ans: 1,
    exp: 'O JBoss grava a exceção exata dentro do arquivo .failed. Depois de corrigir, crie .dodeploy.',
  },
];

/* =====================================================================
   CAÇA AO BUG (24 DESAFIOS · ETIQUETAS DE ERRO + IMPACTO + REGRA DE OURO)
   ===================================================================== */
window.PG2.BUG_HUNTS = [
  {
    id: 'bug-1-cronie', lessonId: 'e4-cron-basic', stage: 4, errorType: 'Sintaxe',
    title: 'Cron · Serviço "cronie" em vez de "crond" (Erro PDF 2)',
    tag: 'Etapa 4 · Sintaxe',
    scenario: 'Um analista seguiu um guia antigo para ativar o agendamento cron no RHEL 10. Clique na linha que vai FALHAR na hora:',
    lines: ['dnf install -y cronie', 'systemctl enable --now cronie', 'echo \'30 12 * * * /bin/echo "hello world"\' | crontab -u john -', 'crontab -l -u john'],
    bugLine: 1,
    prodImpact: 'O comando falha com "Unit file cronie.service does not exist" e o cron nunca sobe após o boot.',
    fix: 'systemctl enable --now crond',
    goldenRule: 'No RHEL, o pacote é cronie, mas o serviço systemd é crond!',
  },
  {
    id: 'bug-2-umask', lessonId: 'e2-umask', stage: 2, errorType: 'Persistência',
    title: 'Umask · Configuração que Some após Logout (Erro PDF 2)',
    tag: 'Etapa 2 · Persistência',
    scenario: 'Precisamos definir umask 277 permanente para john. Qual linha torna essa solução INÚTIL após sair do shell ou reiniciar?',
    lines: ['su - john', 'umask 277', 'touch teste && mkdir testdir', 'ls -l teste && ls -ld testdir'],
    bugLine: 1,
    prodImpact: 'Funciona só no teste daquela sessão — no próximo login ou reboot, volta para a umask padrão!',
    fix: 'echo "umask 277" >> /home/john/.bashrc',
    goldenRule: 'Umask só persiste quando gravada em ~/.bashrc (e testada com su - usuario).',
  },
  {
    id: 'bug-3-timer-sh', lessonId: 'e4-systemd-timer', stage: 4, errorType: 'Persistência',
    title: 'Systemd Timer · Habilitar .service em vez de .timer (Erro PDF 2)',
    tag: 'Etapa 4 · Persistência',
    scenario: 'Com Type=oneshot, precisamos habilitar o agendamento recorrente. Clique na linha com erro fatal de systemd:',
    lines: ['chmod +x /usr/local/bin/log_capture', 'systemctl daemon-reload', 'systemctl enable --now log_capture.service', 'systemctl list-timers --all'],
    bugLine: 2,
    prodImpact: 'O .service oneshot roda uma vez (ou falha por falta de [Install]) e o .timer fica desabilitado!',
    fix: 'systemctl enable --now log_capture.timer',
    goldenRule: 'Em service + timer, [Install] fica SÓ no .timer e você habilita SÓ o .timer.',
  },
  {
    id: 'bug-4-fstab-dev', lessonId: 'e5-swap', stage: 5, errorType: 'Persistência',
    title: 'Storage · Usar /dev/sdb1 no /etc/fstab em vez de UUID=',
    tag: 'Etapa 5 · Persistência',
    scenario: 'Este fluxo explica por que tantos candidatos zeram Storage após reiniciar a VM. Qual linha viola a regra de persistência?',
    lines: ['fdisk /dev/sdb && partprobe /dev/sdb', 'mkswap /dev/sdb1', 'echo "/dev/sdb1 none swap defaults 0 0" >> /etc/fstab', 'systemctl daemon-reload && swapon -a'],
    bugLine: 2,
    prodImpact: 'Se a ordem de detecção dos discos mudar no boot, /dev/sdb1 aponta pro disco errado ou falha no Emergency Mode!',
    fix: 'echo "UUID=$(blkid -s UUID -o value /dev/sdb1) none swap defaults 0 0" >> /etc/fstab',
    goldenRule: 'No /etc/fstab, use SEMPRE UUID= (obtido via blkid), nunca /dev/sdX1.',
  },
  {
    id: 'bug-5-lvreduce', lessonId: 'e5-lvm-shrink', stage: 5, errorType: 'Ordem',
    title: 'LVM · Corrupção de Dados ao Inverter lvreduce e resize2fs',
    tag: 'Etapa 5 · Ordem',
    scenario: 'Um analista tentou reduzir um LV ext4 de 500M para 220M e CORROMPEU os dados de produção! Clique na linha que causou o desastre:',
    lines: ['umount /mnt/dados', 'e2fsck -f /dev/vg0/dados', 'lvreduce -L 220M /dev/vg0/dados', 'resize2fs /dev/vg0/dados 220M'],
    bugLine: 2,
    prodImpact: 'Cortar o volume lógico antes de encolher o ext4 decepa blocos ativos e destrói o filesystem!',
    fix: 'Inverta: 1º resize2fs /dev/vg0/dados 220M → 2º lvreduce -L 220M /dev/vg0/dados',
    goldenRule: 'Ao reduzir ext4: SEMPRE reduza o filesystem (resize2fs) ANTES do LV (lvreduce). E XFS nunca reduz!',
  },
  {
    id: 'bug-6-selinux-cheat', lessonId: 'e8-selinux-port', stage: 8, errorType: 'Segurança',
    title: 'SELinux · Usar setenforce 0 em vez de semanage + restorecon',
    tag: 'Etapa 8 · Segurança',
    scenario: 'O Apache não subia na porta 82 e alguém "resolveu" rápido assim. Qual linha zera a prova e viola segurança?',
    lines: ['sed -i "s/Listen 80/Listen 82/" /etc/httpd/conf/httpd.conf', 'setenforce 0', 'firewall-cmd --permanent --add-port=82/tcp && firewall-cmd --reload', 'systemctl enable --now httpd'],
    bugLine: 1,
    prodImpact: 'Desabilita toda a proteção MAC do servidor, volta a Enforcing no reboot quebrando o Apache e zera o RHCSA!',
    fix: 'semanage port -a -t http_port_t -p tcp 82 && restorecon -Rv /var/www/html/',
    goldenRule: 'Nunca use setenforce 0: libere a porta com semanage port e corrija contextos com restorecon -Rv.',
  },
  {
    id: 'bug-7-grub-relabel', lessonId: 'e6-grub-reset', stage: 6, errorType: 'Segurança',
    title: 'GRUB · Reiniciar Sem touch /.autorelabel (Tranca o Login!)',
    tag: 'Etapa 6 · Segurança',
    scenario: 'O técnico trocou a senha root via GRUB, mas após reiniciar NINGUÉM consegue logar mesmo com a senha certa! Qual linha faltou/quebrou?',
    lines: ['# No GRUB: rd.break -> mount -o remount,rw /sysroot && chroot /sysroot', 'echo "compedel@777" | passwd --stdin root', 'exit && reboot', '# Resultado: Login incorrect mesmo com senha certa!'],
    bugLine: 2,
    prodImpact: '/etc/shadow fica sem contexto SELinux válido — o SELinux bloqueia qualquer login root após o boot!',
    fix: 'Rodar "touch /.autorelabel" ANTES de exit && reboot!',
    goldenRule: 'Alterou senha root fora do sistema (GRUB)? touch /.autorelabel antes de reiniciar é obrigatório!',
  },
  {
    id: 'bug-8-flatpak-root', lessonId: 'e3-flatpak', stage: 3, errorType: 'Segurança',
    title: 'Flatpak V10 · Instalar como root (--system) em vez de student (--user)',
    tag: 'Etapa 3 · Escopo V10',
    scenario: 'A questão exige configurar flatdb e instalar codium APENAS para o usuário student. Onde o candidato zerou?',
    lines: ['# Logado como root:', 'dnf install -y flatpak', 'flatpak remote-add --if-not-exists flatdb https://flathub.org/repo/flathub.flatpakrepo', 'flatpak install -y flatdb com.vscodium.codium'],
    bugLine: 2,
    prodImpact: 'Instala em /var/lib/flatpak (--system) em vez de ~/.local/share/flatpak do student!',
    fix: 'Troque antes com "su - student" e passe --user em remote-add e install!',
    goldenRule: 'Flatpak por usuário = sempre su - <usuario> + --user em todos os comandos flatpak.',
  },
  {
    id: 'bug-9-rm-jboss', lessonId: 'e9-ghost-disk', stage: 9, errorType: 'Destrutivo',
    title: 'Produção · rm em server.log Aberto NÃO Libera Disco',
    tag: 'Etapa 9 · Destrutivo',
    scenario: 'O disco /opt/jboss bateu 100% em horário comercial. Qual linha causou o "espaço fantasma" mantendo df em 100%?',
    lines: ['df -h /opt/jboss', 'rm -f /opt/jboss/standalone/log/server.log', 'df -h /opt/jboss   # Continua 100%!', 'lsof +L1           # Mostra server.log (deleted) aberto pelo Java'],
    bugLine: 1,
    prodImpact: 'Os blocos continuam presos pelo FD aberto da JVM e agora nem dá mais para zerar o arquivo pelo caminho!',
    fix: 'truncate -s 0 /opt/jboss/standalone/log/server.log',
    goldenRule: 'Nunca dê rm em log aberto por aplicação ativa: use truncate -s 0 (ou : > log).',
  },
  {
    id: 'bug-10-cron-pileup', lessonId: 'e4-cron-flock', stage: 4, errorType: 'Destrutivo',
    title: 'Produção · Crontab Sem flock Derrubou o Servidor por OOM',
    tag: 'Etapa 4 · Destrutivo',
    scenario: 'Quando o banco ficou lento, este ETL agendado empilhou cópias até o OOM Killer matar tudo! Clique na linha desprotegida:',
    lines: ['# /etc/crontab do analista', '*/5 * * * * /opt/scripts/etl_pesado.sh', '# A cada 5 min sobe outra cópia mesmo se a anterior não acabou!', '# Sem lock, sem nice/ionice e sem redirecionamento de log'],
    bugLine: 1,
    prodImpact: 'Dezenas de processos simultâneos consomem 100% da RAM e derrubam o servidor inteiro.',
    fix: '*/5 * * * * /usr/bin/flock -n /var/lock/etl.lock nice -n 19 ionice -c3 /opt/scripts/etl_pesado.sh >> /var/log/etl.log 2>&1',
    goldenRule: 'Job pesado no cron = sempre protegido por flock -n + nice -n 19 + ionice -c3.',
  },
  {
    id: 'bug-11-chrony-pool', lessonId: 'e6-chrony', stage: 6, errorType: 'Persistência',
    title: 'Chrony · Pool Padrão Ativo Sincronizando no Servidor Errado',
    tag: 'Etapa 6 · Persistência',
    scenario: 'Configuramos NTP para classroom.example.com, mas o relógio continuou apontando para fora! Qual linha em /etc/chrony.conf causou isso?',
    lines: ['pool 2.rhel.pool.ntp.org iburst', 'server classroom.example.com iburst', 'driftfile /var/lib/chrony/drift', 'rtcsync'],
    bugLine: 0,
    prodImpact: 'O chronyd escolhe um servidor do pool externo em vez do servidor obrigatório do ambiente.',
    fix: '#pool 2.rhel.pool.ntp.org iburst   (comente o pool e reinicie chronyd!)',
    goldenRule: 'Sempre comente a linha pool padrão do /etc/chrony.conf e reinicie chronyd.',
  },
  {
    id: 'bug-12-find-path', lessonId: 'e1-find', stage: 1, errorType: 'Sintaxe',
    title: 'Find · Caminho Base "/" em vez de "/usr/bin" (Erro PDF 1)',
    tag: 'Etapa 1 · Sintaxe',
    scenario: 'Enunciado: "Encontre arquivos entre 30k e 50k em /usr/bin e copie para /root/findfiles". Qual linha polui o destino?',
    lines: ['mkdir -p /root/findfiles', 'find / -size +30k -size -50k -type f -exec cp -pf {} /root/findfiles/ \\; 2>/dev/null', 'ls -la /root/findfiles | head'],
    bugLine: 1,
    prodImpact: 'Copia centenas de arquivos do sistema inteiro fora do escopo pedido.',
    fix: 'find /usr/bin -size +30k -size -50k -type f -exec cp -pf {} /root/findfiles/ \\; 2>/dev/null',
    goldenRule: 'Confira sempre o diretório inicial exato do find antes de executar -exec.',
  },
  {
    id: 'bug-13-ssh-nmcli', lessonId: 'e7-nmcli-static', stage: 7, errorType: 'Destrutivo',
    title: 'Rede · Derrubar a Própria Sessão SSH com nmcli con down',
    tag: 'Etapa 7 · Destrutivo',
    scenario: 'Você está conectado via SSH configurando o IP da placa eth0. Qual linha desconecta seu terminal antes de você poder subir de novo?',
    lines: ['hostnamectl set-hostname node1.lab.example.com', 'nmcli con mod "eth0" ipv4.method manual ipv4.addresses 10.129.203.120/24', 'nmcli con down "eth0"', 'nmcli con up "eth0"'],
    bugLine: 2,
    prodImpact: 'A interface cai e você fica trancado fora do servidor remoto!',
    fix: 'Pule o down! Rode direto: nmcli con up "eth0"',
    goldenRule: 'Via SSH, nunca rode nmcli con down isolado — use nmcli con up direto para reaplicar.',
  },
  {
    id: 'bug-14-jboss-restart', lessonId: 'e9-jboss-dump', stage: 9, errorType: 'Ordem',
    title: 'JBoss · Restart Cego com kill -9 Sem Coletar Evidências',
    tag: 'Etapa 9 · Ordem',
    scenario: 'O JBoss congelou 3 vezes essa semana. Qual linha destruiu toda a investigação de causa raiz?',
    lines: ['ps aux | grep jboss', 'kill -9 4821 && systemctl start jboss-eap', 'tail -n 30 /opt/jboss/standalone/log/server.log', '# "Não apareceu nada no log, reiniciei e voltou"'],
    bugLine: 1,
    prodImpact: 'Sem thread dumps nem jstat antes do restart, o deadlock ou memory leak volta toda semana sem solução.',
    fix: 'Antes de reiniciar: 3× jstack -l 4821, jstat -gcutil 4821 1000 5 e dmesg -T!',
    goldenRule: 'Antes de reiniciar JVM travada: colete 3× Thread Dump + jstat -gcutil.',
  },
  {
    id: 'bug-15-bg-sighup', lessonId: 'e4-bg-tmux', stage: 4, errorType: 'Persistência',
    title: 'Background · Script com "&" Morto ao Fechar o SSH',
    tag: 'Etapa 4 · Persistência',
    scenario: 'O analista disparou uma carga de 90 min sexta às 18h, fechou o terminal e o job morreu no minuto 1! Por quê?',
    lines: ['cd /opt/scripts', './carga_mensal.sh > /var/log/carga.log 2>&1 &', 'exit', '# SIGHUP ao fechar SSH matou o processo filho!'],
    bugLine: 1,
    prodImpact: 'A carga interrompe no meio deixando dados inconsistentes.',
    fix: 'nohup ./carga_mensal.sh > /var/log/carga.log 2>&1 &  (ou dentro do tmux!)',
    goldenRule: 'Apenas "&" não protege contra queda de SSH: use tmux ou nohup + disown.',
  },
  {
    id: 'bug-16-apt-on-rhel', lessonId: 'e3-dnf-basic', stage: 3, errorType: 'Distro RHEL',
    title: 'RHEL 10 · Hábito Debian/Ubuntu (apt-get) no Red Hat',
    tag: 'Etapa 3 · Distro RHEL',
    scenario: 'Um analista acostumado com Ubuntu tentou instalar o Apache no RHEL 10. Clique na linha que falha imediatamente:',
    lines: ['cat /etc/redhat-release', 'apt-get update && apt-get install -y apache2', 'systemctl enable --now httpd', 'firewall-cmd --permanent --add-service=http && firewall-cmd --reload'],
    bugLine: 1,
    prodImpact: 'command not found — no RHEL não existe apt/dpkg/ufw, e o Apache se chama httpd!',
    fix: 'dnf install -y httpd',
    goldenRule: 'No Red Hat (RHEL 10) é sempre dnf/rpm, firewall-cmd e httpd.',
  },
  {
    id: 'bug-17-chattr-immutable', lessonId: 'e2-chattr-suid', stage: 2, errorType: 'Segurança',
    title: 'Atributos · Tentar chmod 777 em Arquivo Imutável (+i)',
    tag: 'Etapa 2 · Permissões',
    scenario: 'O root leva "Operation not permitted" ao editar /etc/resolv.conf. Qual linha tenta a ferramenta errada em vez de remover +i?',
    lines: ['lsattr /etc/resolv.conf   # ----i--------- /etc/resolv.conf', 'chmod 777 /etc/resolv.conf', 'echo "nameserver 10.129.203.112" > /etc/resolv.conf', '# Erro persiste: Operation not permitted!'],
    bugLine: 1,
    prodImpact: 'Além de não destravar o arquivo, chmod 777 abre uma brecha de segurança.',
    fix: 'chattr -i /etc/resolv.conf',
    goldenRule: 'Permissões rwx (chmod) não removem atributo estendido +i: use lsattr + chattr -i.',
  },
  {
    id: 'bug-18-umount-busy', lessonId: 'e5-iso-fuser', stage: 5, errorType: 'Destrutivo',
    title: 'Storage · Rodar rm -rf em Ponto de Montagem Travado',
    tag: 'Etapa 5 · Destrutivo',
    scenario: 'umount /mnt/iso falhou com "target is busy". Qual linha é extremamente perigosa em vez de liberar o mount com fuser?',
    lines: ['mount -o loop /root/rhel10.iso /mnt/iso', 'umount /mnt/iso   # target is busy', 'rm -rf /mnt/iso', '# Nunca apague um ponto de montagem ativo!'],
    bugLine: 2,
    prodImpact: 'Se o mount for gravável (ex.: NFS ou LV de dados), rm -rf apaga os DADOS reais montados dentro dele!',
    fix: 'fuser -vm /mnt/iso && fuser -km /mnt/iso && umount /mnt/iso',
    goldenRule: 'umount busy? Olhe quem ocupa com fuser -vm antes de liberar — nunca rode rm -rf no ponto montado.',
  },
  {
    id: 'bug-19-kill9-vs-sighup', lessonId: 'e4-ps-kill', stage: 4, errorType: 'Destrutivo',
    title: 'Sinais · kill -9 para Recarregar Config de Proxy em Produção',
    tag: 'Etapa 4 · Destrutivo',
    scenario: 'Precisávamos apenas recarregar a config do proxy (PID 2190) sem derrubar clientes. Qual linha causou queda geral?',
    lines: ['pstree -p | grep haproxy', 'kill -9 2190', 'systemctl status haproxy', '# Centenas de sessões ativas receberam 502!'],
    bugLine: 1,
    prodImpact: 'SIGKILL encerra abruptamente sem drenar conexões nem salvar buffers.',
    fix: 'kill -1 2190  (SIGHUP) ou  systemctl reload haproxy',
    goldenRule: 'Reload sem downtime = kill -1 (SIGHUP) ou systemctl reload — kill -9 é último recurso.',
  },
  {
    id: 'bug-20-redir-order', lessonId: 'e1-pipes-redir', stage: 1, errorType: 'Sintaxe',
    title: 'Bash I/O · Ordem Invertida no Redirecionamento 2>&1',
    tag: 'Etapa 1 · Sintaxe',
    scenario: 'O script falhou a noite toda mas /var/log/etl.log ficou vazio de erros! Clique na linha com redirecionamento invertido:',
    lines: ['#!/bin/bash', 'set -euo pipefail', '/opt/scripts/etl.sh 2>&1 > /var/log/etl.log', '# stderr vazou para o terminal em vez de ir pro arquivo!'],
    bugLine: 2,
    prodImpact: 'Todos os erros críticos de stderr se perdem e o log parece limpo enquanto a rotina quebra.',
    fix: '/opt/scripts/etl.sh > /var/log/etl.log 2>&1',
    goldenRule: 'Sempre redirecione stdout para o arquivo primeiro e junte stderr depois: > arquivo 2>&1.',
  },
  {
    id: 'bug-21-crlf-windows', lessonId: 'e1-sed-encoding', stage: 1, errorType: 'Sintaxe',
    title: 'Encoding · Script Editado no Windows Falha com ^M',
    tag: 'Etapa 1 · Sintaxe',
    scenario: 'deploy.sh tem +x mas retorna "/bin/bash^M: bad interpreter". Qual linha erra o diagnóstico em vez de converter CRLF?',
    lines: ['file /opt/scripts/deploy.sh   # with CRLF line terminators', 'chmod +x /opt/scripts/deploy.sh', '/opt/scripts/deploy.sh        # /bin/bash^M: bad interpreter', '# chmod não remove \\r do Windows!'],
    bugLine: 1,
    prodImpact: 'O deploy fica travado enquanto o analista insiste em mudar permissões sem remover o \\r.',
    fix: 'dos2unix /opt/scripts/deploy.sh',
    goldenRule: 'Viu ^M ou CRLF no comando file? Converta imediatamente com dos2unix.',
  },
  {
    id: 'bug-22-dd-inverted', lessonId: 'e1-tar-compact', stage: 1, errorType: 'Destrutivo',
    title: 'dd · Inverter if= e of= Sobrescreve o Disco do Servidor',
    tag: 'Etapa 1 · Destrutivo',
    scenario: 'O analista queria salvar um backup em /tmp/mbr.bak, mas destruiu /dev/sda! Clique na linha assassina:',
    lines: ['lsblk /dev/sda', 'dd if=/tmp/mbr.bak of=/dev/sda bs=512 count=1', 'md5sum /tmp/mbr.bak', '# O servidor não dá mais boot!'],
    bugLine: 1,
    prodImpact: 'Sobrescreve os primeiros 512 bytes (tabela de partições/MBR) do disco principal!',
    fix: 'dd if=/dev/sda of=/tmp/mbr.bak bs=512 count=1   (if=ORIGEM, of=DESTINO!)',
    goldenRule: 'No dd, revise if= (Input/Origem) e of= (Output/Destino) 3 vezes antes de apertar Enter!',
  },
  {
    id: 'bug-23-rm-space', lessonId: 'e1-navegacao', stage: 1, errorType: 'Destrutivo',
    title: 'Arquivos · O Espaço Acidental no rm -rf /pasta/ *',
    tag: 'Etapa 1 · Destrutivo',
    scenario: 'Este comando de limpeza apagou o diretório atual inteiro por causa de um único espaço! Clique na linha fatal:',
    lines: ['BACKUP_DIR="/tmp/old_cache"', 'ls -la "$BACKUP_DIR"', 'rm -rf /tmp/old_cache/ *', '# O espaço antes do * apagou tudo na pasta atual!'],
    bugLine: 2,
    prodImpact: 'O shell passa "*" como segundo argumento e apaga recursivamente tudo no diretório atual!',
    fix: 'rm -rf /tmp/old_cache/*   (sem espaço!)',
    goldenRule: 'Nunca deixe espaço antes de "*" em rm -rf; confira sempre com ls primeiro.',
  },
  {
    id: 'bug-24-legacy-netstat', lessonId: 'e7-net-triage', stage: 7, errorType: 'Distro RHEL',
    title: 'RHEL 10 · Script Usando netstat Legado Ausente no Minimal',
    tag: 'Etapa 7 · Distro RHEL',
    scenario: 'Num servidor RHEL 10 minimal recém-criado, o monitoramento falha com "command not found". Qual linha usa ferramenta legada?',
    lines: ['ip link show', 'netstat -tupl | grep 8080', 'dig empresa.local +short', 'ethtool eth0 | grep Speed'],
    bugLine: 1,
    prodImpact: 'O script de healthcheck falha em servidores RHEL 9/10 minimal onde net-tools não vem instalado.',
    fix: 'ss -tulnp | grep 8080',
    goldenRule: 'No RHEL 10, troque ifconfig/route/netstat pelos nativos ip e ss.',
  },
];

/* =====================================================================
   COLA DE GUERRA (8 CARDS VINCULADOS ÀS ETAPAS)
   ===================================================================== */
window.PG2.CHEATSHEET_CARDS = [
  {
    stageReq: 1,
    title: '🐚 Etapa 1 · Shell, Atalhos Globais, Pipes, sed, find & tar',
    cls: '',
    pre: `# Atalhos de Shell: Ctrl+C (mata) | Ctrl+Z + bg + disown (pausa→bg) | Ctrl+R (histórico) | !! (repete)
cmd > all.log 2>&1                                # ordem certa: arquivo 1º, 2>&1 depois!
sed '/ *#/d; /^$/d' /etc/chrony.conf | tee c.conf # limpa comentários + grava cópia
dos2unix script.sh && iconv -f ISO-8859-1 -t UTF-8 in.csv > out.csv
find /usr/bin -size +30k -size -50k -type f -exec cp -pf {} /root/findfiles/ \\; 2>/dev/null
ln orig hard | ln -s orig sym | ls -li            # mesmo inode vs inode próprio
tar -czvf /root/backup.tar.gz /usr/local && tar -tzf /root/backup.tar.gz`,
  },
  {
    stageReq: 2,
    title: '👥 Etapa 2 · Permissões, Sudo, Umask, SGID, ACL & chattr',
    cls: '',
    pre: `chmod 750 /opt/app && chown -R jboss:jboss /opt/app
useradd -u 2345 -G sysmgrs -s /sbin/nologin user  # -G suplementar | usermod -aG em existentes!
echo '%sysmgrs ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/sysmgrs && chmod 440 ... && visudo -cf /etc/sudoers.d/sysmgrs
echo "umask 277" >> /home/john/.bashrc            # testar com su - john (arq=400, dir=500)
chgrp sysmgrs /mnt/shares && chmod 2770 /mnt/shares  # SGID (herança de grupo)
setfacl -m u:mary:rw /var/tmp/fstab && getfacl /var/tmp/fstab
lsattr /etc/resolv.conf && chattr -i /etc/resolv.conf  # destrava arquivo imutável (+i)!`,
  },
  {
    stageReq: 3,
    title: '📦 Etapa 3 · Red Hat (RHEL 10): RPM, DNF & Flatpak V10',
    cls: 'highlight-red',
    pre: `# NUNCA apt/dpkg/ufw no RHEL 10!
dnf clean all && dnf repolist                     # BaseOS + AppStream
dnf provides */semanage                           # acha pacote dono de comando ausente!
rpm -qa | grep httpd && rpm -qi httpd             # consulta e detalhes
rpm -qc httpd && rpm -qf /etc/httpd/conf/httpd.conf  # só configs / dono do arquivo
rpm -V httpd && rpm -q --changelog httpd          # integridade / backports de CVEs
# Flatpak V10 (--user COMO STUDENT, nunca root!)
dnf install -y flatpak && su - student
flatpak remote-add --user --if-not-exists flatdb <URL> && flatpak install --user -y flatdb com.vscodium.codium`,
  },
  {
    stageReq: 4,
    title: '⚙️ Etapa 4 · Systemd, Sinais, tmux, Cron + flock & Timers',
    cls: '',
    pre: `systemctl enable --now crond                      # NÃO 'cronie'! (cron.allow anula cron.deny)
kill -1 <PID> (SIGHUP reload) | kill -15 (SIGTERM) | kill -9 (último recurso!)
tmux new -s migracao                              # Ctrl+B D desanexa | tmux attach volta
nohup ./carga.sh > /var/log/carga.log 2>&1 &      # imune a queda de SSH
*/5 * * * * /usr/bin/flock -n /var/lock/j.lock nice -n 19 ionice -c3 /opt/job.sh >> /var/log/j.log 2>&1
# Systemd Timer (V10): [Install] + Persistent=true SÓ no .timer!
systemctl daemon-reload && systemctl enable --now log_capture.timer && systemctl list-timers --all`,
  },
  {
    stageReq: 5,
    title: '💾 Etapa 5 · Ritual Storage, LVM, Snapshots & fuser',
    cls: 'highlight-green',
    pre: `# Ritual dos 4 Mandamentos (Nunca Mais Perder Storage no Reboot!)
lsblk && blkid && findmnt                         # 1. VER antes de mexer!
fdisk /dev/sdX && partprobe /dev/sdX              # 2. Particionar + avisar kernel
blkid /dev/sdX1                                   # 3. Sempre UUID= no /etc/fstab!
systemctl daemon-reload && mount -a && swapon -a && reboot
# LVM: PV → VG (-s 16M) → LV (-l 60) | Crescer online: lvresize -L 300M -r /dev/vg0/vo
# Reduzir ext4 (XFS NUNCA reduz!): umount → e2fsck -f → resize2fs (1º FS) → lvreduce (2º LV) → mount -a
# Snapshot COW: lvcreate -L 2G -s -n snap /dev/vg/lv → lvs (Data% < 100%) → lvremove
# ISO busy: mount -o loop rhel10.iso /mnt/iso → fuser -vm → fuser -km → umount`,
  },
  {
    stageReq: 6,
    title: '🚀 Etapa 6 · Tuned, Chrony & Reset Root GRUB (rd.break)',
    cls: 'highlight-red',
    pre: `tuned-adm recommend && tuned-adm profile virtual-guest && tuned-adm active
# Chrony: comentar 'pool' + 'server classroom.example.com iburst' + systemctl restart chronyd + chronyc sources -v (^*)

# Reset Root GRUB — Caminho Oficial Red Hat (rd.break):
1) reboot → GRUB → 'e' → final da linha 'linux' adicionar: rd.break → Ctrl+X
2) mount -o remount,rw /sysroot
3) chroot /sysroot
4) passwd root  (ou echo "nova" | passwd --stdin root)
5) touch /.autorelabel     # OBRIGATÓRIO! Sem isso SELinux bloqueia login!
6) exit && reboot          # (Atalho aceito: rw init=/bin/bash → passwd → /.autorelabel → exec /sbin/init)`,
  },
  {
    stageReq: 7,
    title: '🌐 Etapas 7 & 8 · Rede (nmcli/ss/dig), AutoFS, Firewall & SELinux',
    cls: '',
    pre: `# Rede RHEL 10 (keyfile em /etc/NetworkManager/system-connections/, SEM ifcfg!)
ip link show && ss -tulnp && dig empresa.local && dig -x 10.129.203.120
nmcli con mod "eth0" ipv4.method manual ipv4.addresses ... ipv4.gateway ... ipv4.dns ... connection.autoconnect yes
nmcli con up "eth0"                               # NUNCA con down via SSH!
rsync -avzn -e ssh --delete /src/ u@h:/dst/       # SEMPRE -n (dry-run) antes de --delete!
# AutoFS Mapa Indireto: /etc/auto.master (/rhome /etc/auto.rhome) → enable --now autofs → cd /rhome/user
# Segurança (3 camadas isoladas, NUNCA setenforce 0!):
firewall-cmd --permanent --add-port=82/tcp && firewall-cmd --reload
semanage port -a -t http_port_t -p tcp 82 && restorecon -Rv /var/www/html/ && getenforce`,
  },
  {
    stageReq: 9,
    title: '🩺 Etapa 9 · Diagnóstico 30s (Load/OOM/Fantasma) & Trilha JBoss',
    cls: '',
    pre: `# Load Average Linux = Fila CPU (R) + I/O Wait (D)
nproc && uptime && vmstat 1 5 && iostat -xz 1     # r (CPU) | b (estado D) | wa | si/so (swap)
ps -eo pid,stat,wchan:20,comm | awk '$2 ~ /D/'    # processos travados em I/O
dmesg -T | grep -iE 'oom|killed|i/o error'        # OOM Killer / disco morrendo
lsof +L1 && truncate -s 0 /opt/jboss/standalone/log/server.log  # disco fantasma sem rm!
df -i && find /var/cache/sessions -type f -delete # inodes 100%
# Trilha JBoss (ANTES de reiniciar!):
ps -fp <PID> && jstack -l <PID> > /tmp/td1.txt (3x) && jstat -gcutil <PID> 1000 5 && ls /proc/<PID>/fd | wc -l`,
  },
];

/* =====================================================================
   BIBLIOTECA BUSCÁVEL DE COMANDOS RHEL 10 (COM "QUANDO USAR" & "PEGADINHA")
   ===================================================================== */
window.PG2.COMMAND_LIBRARY = [
  { cat: 'Etapa 1 · Shell', cmd: 'cat /etc/redhat-release && uname -a', when: 'Ao entrar num servidor novo para confirmar distro e kernel.', trap: 'Assumir Ubuntu/Debian sem checar e tentar rodar apt-get.' },
  { cat: 'Etapa 1 · Shell', cmd: 'apropos <tema> / whatis <cmd> / man <cmd>', when: 'Na prova ou offline quando esquecer o nome ou flag de um comando.', trap: 'Tentar chutar flags sem abrir o manual local.' },
  { cat: 'Etapa 1 · Shell', cmd: 'cmd > out.log 2>&1', when: 'Salvar saída normal e erros juntos em um único log.', trap: 'Inverter para "2>&1 > out.log" faz stderr vazar na tela!' },
  { cat: 'Etapa 1 · Shell', cmd: 'tail -f /var/log/messages / grep -R "ERROR" /var/log/', when: 'Acompanhar log ao vivo ou caçar erro em dezenas de arquivos.', trap: 'Rodar cat num log de vários GB e congelar o SSH.' },
  { cat: 'Etapa 1 · Shell', cmd: 'dos2unix script.sh / iconv -f ISO-8859-1 -t UTF-8', when: 'Script vindo do Windows dá erro ^M ou CSV vem com acento quebrado.', trap: 'Dar chmod +x achando que corrige ^M (CRLF).' },
  { cat: 'Etapa 1 · Shell', cmd: 'find /usr/bin -size +30k -size -50k -type f', when: 'Localizar arquivos por faixa de tamanho, usuário (-user) ou tempo (-mtime).', trap: 'Usar find / em vez do diretório pedido ou travar em NFS sem -xdev.' },
  { cat: 'Etapa 1 · Shell', cmd: 'ln orig hard / ln -s orig sym / ls -li', when: 'Criar atalhos (symlink) ou múltiplos nomes pro mesmo inode (hard link).', trap: 'Hard link não funciona em diretórios nem entre partições diferentes.' },
  { cat: 'Etapa 1 · Shell', cmd: 'tar -czvf bkp.tar.gz dir && tar -tzf bkp.tar.gz', when: 'Criar e testar backup compactado (-j bzip2, -J xz, -C extrair em pasta).', trap: 'Esquecer de validar o tar com -t ou sobrescrever arquivos sem -C.' },
  { cat: 'Etapa 1 · Shell', cmd: 'dd if=/dev/zero of=/tmp/teste.img bs=1M count=10', when: 'Criar imagem/arquivo binário de tamanho fixo ou clonar blocos.', trap: 'Inverter if= (origem) e of= (destino) apontando of=/dev/sda apaga o disco!' },
  { cat: 'Etapa 2 · Users', cmd: 'chmod 750 /pasta && chown -R user:grp /pasta', when: 'Ajustar permissões mínimas (r=4,w=2,x=1) e dono/grupo.', trap: 'Usar chmod 777 para "resolver rápido" abrindo brecha grave.' },
  { cat: 'Etapa 2 · Users', cmd: 'useradd -u 2345 -G grp -s /sbin/nologin u', when: 'Criar conta com UID fixo, grupo suplementar ou conta de serviço sem shell.', trap: 'Usar -g (primário) em vez de -G, ou usermod -G sem -a (apaga grupos antigos!).' },
  { cat: 'Etapa 2 · Users', cmd: 'visudo -cf /etc/sudoers.d/sysmgrs', when: 'Validar sintaxe de arquivo modular de sudo (com chmod 440).', trap: 'Esquecer o % em grupos (%sysmgrs) ou salvar erro sem checar.' },
  { cat: 'Etapa 2 · Users', cmd: 'echo "umask 277" >> /home/john/.bashrc', when: 'Alterar permissão padrão de criação de forma persistente.', trap: 'Rodar umask só na sessão (morre ao fazer logout!).' },
  { cat: 'Etapa 2 · Users', cmd: 'chgrp grp /pasta && chmod 2770 /pasta', when: 'Criar pasta colaborativa onde novos arquivos herdam o grupo (SGID).', trap: 'Usar 770 sem o dígito 2 (perde herança de grupo).' },
  { cat: 'Etapa 2 · Users', cmd: 'setfacl -m u:mary:rw arq && getfacl arq', when: 'Dar ou negar permissão a usuário específico sem mudar dono/grupo.', trap: 'Aplicar ACL no arquivo original em vez da cópia pedida.' },
  { cat: 'Etapa 2 · Users', cmd: 'lsattr arq && chattr -i arq / chattr +a log', when: 'Root recebe Operation not permitted (+i imutável) ou blindar log (+a).', trap: 'Tentar chmod 777 em arquivo +i — só chattr -i destrava!' },
  { cat: 'Etapa 3 · RPM/DNF', cmd: 'dnf provides */semanage', when: 'Comando não encontrado no RHEL minimal e você precisa do nome do pacote.', trap: 'Tentar "dnf install semanage" em vez do pacote policycoreutils-python-utils.' },
  { cat: 'Etapa 3 · RPM/DNF', cmd: 'rpm -qf /etc/httpd/conf/httpd.conf / rpm -qc httpd / rpm -V httpd', when: 'Descobrir dono de um arquivo, listar só configs ou auditar integridade.', trap: 'Usar dpkg -S/-L no Red Hat.' },
  { cat: 'Etapa 3 · RPM/DNF', cmd: 'rpm -q --changelog httpd', when: 'Auditoria de segurança pergunta se um CVE foi corrigido via backport Red Hat.', trap: 'Julgar vulnerabilidade só olhando o número principal da versão.' },
  { cat: 'Etapa 3 · RPM/DNF', cmd: 'su - student && flatpak install --user -y flatdb <app>', when: 'Instalar aplicativo Flatpak isolado para um único usuário (RHCSA V10).', trap: 'Rodar como root sem --user instala em --system e zera a questão!' },
  { cat: 'Etapa 4 · Serviços', cmd: 'systemctl enable --now crond && journalctl -u <svc>', when: 'Ativar serviço agora + no boot e ler a causa exata se falhar.', trap: 'Usar "cronie" em vez de "crond", ou só "start" (morre no reboot!).' },
  { cat: 'Etapa 4 · Serviços', cmd: 'pstree -p / kill -1 <PID> (SIGHUP) / kill -15', when: 'Ver hierarquia de processos e recarregar config sem derrubar clientes.', trap: 'Usar kill -9 só para recarregar configuração em horário comercial.' },
  { cat: 'Etapa 4 · Serviços', cmd: 'tmux new -s job / nohup ./s.sh > s.log 2>&1 &', when: 'Rodar carga longa via SSH sem risco de morrer se a VPN cair.', trap: 'Usar apenas "&" sem nohup/tmux (morre com SIGHUP no logout).' },
  { cat: 'Etapa 4 · Serviços', cmd: '/usr/bin/flock -n /var/lock/j.lock nice -n 19 ionice -c3 ./job.sh', when: 'Impedir empilhamento de cron e proteger CPU/disco da produção.', trap: 'Achar que nice -20 é prioridade baixa (19 é baixa; -20 é máxima!).' },
  { cat: 'Etapa 4 · Serviços', cmd: 'systemctl daemon-reload && systemctl enable --now x.timer', when: 'Ativar agendamento recorrente via Systemd Timer (Foco V10).', trap: 'Habilitar o .service em vez do .timer (ou esquecer list-timers).' },
  { cat: 'Etapa 5 · Storage', cmd: 'lsblk && blkid && findmnt', when: 'Sempre ANTES de particionar, formatar ou montar qualquer disco.', trap: 'Particionar o disco errado por não conferir lsblk.' },
  { cat: 'Etapa 5 · Storage', cmd: 'partprobe /dev/sdb && blkid /dev/sdb1', when: 'Avisar o kernel após fdisk e pegar UUID para gravar no /etc/fstab.', trap: 'Gravar /dev/sdb1 no fstab em vez de UUID= ou esquecer daemon-reload.' },
  { cat: 'Etapa 5 · Storage', cmd: 'vgcreate -s 16M vg /dev/sdc1 && lvcreate -l 60 -n lv vg', when: 'Criar VG com tamanho de PE específico e LV por número de extents.', trap: 'Trocar -l (extents) por -L (tamanho em M/G).' },
  { cat: 'Etapa 5 · Storage', cmd: 'lvresize -L 300M -r /dev/vg0/vo', when: 'Expandir LV e filesystem (ext4/XFS) online sem downtime.', trap: 'Esquecer -r (o LV cresce mas o df -h fica igual até rodar xfs_growfs/resize2fs).' },
  { cat: 'Etapa 5 · Storage', cmd: 'umount → e2fsck -f → resize2fs → lvreduce → mount -a', when: 'Reduzir volume lógico ext4 offline com segurança.', trap: 'Inverter lvreduce antes de resize2fs (corrompe dados!) ou tentar em XFS.' },
  { cat: 'Etapa 5 · Storage', cmd: 'lvcreate -L 2G -s -n snap /dev/vg/lv && lvs && lvremove', when: 'Criar ponto de rollback temporário antes de mudança arriscada.', trap: 'Deixar atingir 100% Data% (invalida!) ou esquecer que merge exige desmontar.' },
  { cat: 'Etapa 5 · Storage', cmd: 'mount -o loop rhel10.iso /mnt/iso && fuser -vm /mnt/iso', when: 'Montar imagem ISO local e ver quem trava um umount busy.', trap: 'Rodar fuser -km sem checar fuser -vm antes (-k envia SIGKILL!).' },
  { cat: 'Etapa 6 · Boot', cmd: 'tuned-adm recommend && tuned-adm profile <perfil>', when: 'Aplicar o perfil de kernel ótimo para VM ou servidor físico.', trap: 'Escolher perfil no chute sem rodar tuned-adm recommend.' },
  { cat: 'Etapa 6 · Boot', cmd: 'systemctl restart chronyd && chronyc sources -v', when: 'Validar sincronização NTP exclusiva (procurando ^*).', trap: 'Esquecer de comentar a linha pool padrão ou esquecer restart.' },
  { cat: 'Etapa 6 · Boot', cmd: 'rd.break → remount,rw /sysroot → chroot /sysroot → passwd → touch /.autorelabel', when: 'Resetar senha root perdida na inicialização do RHEL 10.', trap: 'Esquecer touch /.autorelabel — SELinux tranca o login após o reboot!' },
  { cat: 'Etapa 7 · Rede', cmd: 'ip link show && ss -tulnp && dig empresa.local', when: 'Triagem rápida de conectividade (interface, porta/PID e DNS).', trap: 'Usar netstat/ifconfig em RHEL 10 minimal onde net-tools não existe.' },
  { cat: 'Etapa 7 · Rede', cmd: 'nmcli con mod "eth0" ... && nmcli con up "eth0"', when: 'Configurar IP estático, GW e DNS persistentes em formato keyfile.', trap: 'Rodar nmcli con down via SSH (derruba sua sessão!) ou procurar ifcfg.' },
  { cat: 'Etapa 7 · Rede', cmd: 'ssh-keygen -t ed25519 && ssh-copy-id user@host', when: 'Configurar acesso SSH sem senha entre servidores.', trap: 'Copiar chave privada ou deixar ~/.ssh com permissão aberta.' },
  { cat: 'Etapa 7 · Rede', cmd: 'rsync -avzn -e ssh --delete /src/ user@host:/dst/', when: 'Simular backup incremental via SSH antes de espelhar remoções.', trap: 'Rodar --delete sem -n (--dry-run) antes e apagar o destino!' },
  { cat: 'Etapa 7 · Rede', cmd: 'ethtool eth0 / tcpdump -i eth0 tcp port 80', when: 'Checar link físico e provar se pacotes SYN chegam ao servidor.', trap: 'Culpar a aplicação sem confirmar no tcpdump se o tráfego chegou.' },
  { cat: 'Etapa 8 · Segurança', cmd: 'firewall-cmd --permanent --add-port=82/tcp && firewall-cmd --reload', when: 'Abrir porta permanentemente no firewalld já valendo em execução.', trap: 'Esquecer --permanent (some no reboot) ou --reload (não abre agora).' },
  { cat: 'Etapa 8 · Segurança', cmd: 'semanage port -a -t http_port_t -p tcp 82 && restorecon -Rv /var/www/html/', when: 'Liberar porta não-padrão e corrigir 403 Forbidden mantendo Enforcing.', trap: 'Usar setenforce 0 ou esquecer restorecon após mover arquivos HTML.' },
  { cat: 'Etapa 9 · Diagnóstico', cmd: 'lsof +L1 && truncate -s 0 /opt/jboss/standalone/log/server.log', when: 'df acusa 100% mas du mostra pouco espaço (arquivo deletado aberto).', trap: 'Rodar rm em log aberto em vez de truncate -s 0.' },
  { cat: 'Etapa 9 · Diagnóstico', cmd: 'df -i && find /var/cache/sessions -type f -delete', when: 'No space left on device mesmo sobrando dezenas de GB no df -h.', trap: 'Tentar rm * em 400 mil arquivos (Argument list too long!).' },
  { cat: 'Etapa 9 · Diagnóstico', cmd: 'nproc && vmstat 1 5 && iostat -xz 1', when: 'Diferenciar Load Average alto por CPU (r) vs I/O Wait (b / estado D / wa).', trap: 'Achar que Load alto = sempre falta de vCPU.' },
  { cat: 'Etapa 9 · Diagnóstico', cmd: 'dmesg -T | grep -iE "oom|killed"', when: 'Processo Java/aplicação morreu silenciosamente sem nada no server.log.', trap: 'Ignorar logs do kernel quando o log do app não tem exceção.' },
  { cat: 'Etapa 9 · Diagnóstico', cmd: 'strace -e openat /opt/app/worker / smartctl -A /dev/sda', when: 'Depurar binário mudo (ENOENT/EACCES) ou checar saúde física S.M.A.R.T.', trap: 'Não instalar smartmontools / strace via dnf quando ausentes.' },
  { cat: 'Trilha JBoss', cmd: 'jstack -l <PID> / jstat -gcutil <PID> 1000 5 / jboss-cli.sh :reload', when: 'Coletar 3× thread dumps + GC antes de reiniciar JBoss travado.', trap: 'Dar kill -9 imediato apagando toda a evidência do incidente.' },
];
