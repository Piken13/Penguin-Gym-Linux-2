/* =====================================================================
   SPRINT FLASH DRILLS (50) + CAÇA AO BUG (24) + COLA DE GUERRA + GUIA
   ===================================================================== */
window.PG2 = window.PG2 || {};

window.PG2.SPRINT_DRILLS = [
  // ---- STORAGE & SNAPSHOTS ----
  {
    cat: 'storage', tag: 'Produção · Disco',
    q: '<code>df -h</code> mostra <code>/opt/jboss</code> em <strong>100%</strong>, mas <code>du -sh *</code> só soma 2 GB. Qual comando flagra o arquivo deletado ainda aberto pelo JBoss?',
    opts: ['lsof +L1', 'lsblk -f', 'df -i', 'find /opt/jboss -size +1G'],
    ans: 0,
    exp: 'lsof +L1 lista arquivos com link count menor que 1 (deletados via rm) mas ainda presos por um file descriptor aberto.',
  },
  {
    cat: 'storage', tag: 'Produção · Logs',
    q: 'Qual é o jeito SEGURO de zerar um <code>server.log</code> gigante em uso pelo JBoss sem derrubar a aplicação e liberando espaço na hora?',
    opts: ['rm -f server.log && touch server.log', 'truncate -s 0 server.log', 'mv server.log /dev/null', 'chmod 000 server.log'],
    ans: 1,
    exp: 'truncate -s 0 (ou : > server.log) zera o conteúdo mantendo o mesmo inode/FD aberto pelo processo Java.',
  },
  {
    cat: 'storage', tag: 'Produção · Inodes',
    q: 'A aplicação acusa <code>No space left on device</code>, mas <code>df -h</code> mostra 50 GB livres. O que você roda nos próximos 2 segundos?',
    opts: ['free -h', 'df -i', 'swapon --show', 'partprobe /dev/sda'],
    ans: 1,
    exp: 'df -i mostra uso de inodes (IUse%). Milhões de arquivos pequenos de cache/sessão podem atingir 100% de inodes com bastante GB livre.',
  },
  {
    cat: 'storage', tag: 'RHCSA Q18 · LVM',
    q: 'Você precisa expandir um volume lógico XFS <code>/dev/vg0/vo</code> para <code>230M</code> online, ajustando o filesystem junto. Qual comando faz tudo em 1 linha?',
    opts: ['lvresize -L 230M -r /dev/vg0/vo', 'lvextend -L 230M /dev/vg0/vo', 'resize2fs /dev/vg0/vo 230M', 'lvreduce -L 230M -r /dev/vg0/vo'],
    ans: 0,
    exp: 'A flag -r (--resizefs) aciona automaticamente xfs_growfs (para XFS) ou resize2fs (para ext4) logo após crescer o LV.',
  },
  {
    cat: 'storage', tag: 'RHCSA Q18 · Pegadinha',
    q: 'Um colega pediu para reduzir um volume lógico formatado em <strong>XFS</strong> de 500M para 250M. O que acontece?',
    opts: ['Funciona online com lvreduce -r', 'Funciona offline após xfs_repair', 'XFS NÃO pode ser reduzido (só backup → recria → restaura)', 'Basta desmontar e rodar resize2fs'],
    ans: 2,
    exp: 'Regra de ferro no Linux/RHCSA: XFS cresce online, mas NÃO suporta redução (shrink). Só ext4 reduz offline.',
  },
  {
    cat: 'storage', tag: 'RHCSA Q19 · LVM',
    q: 'Para criar um VG <code>qagroup</code> com Physical Extent (PE) de <code>16 MiB</code> e um LV <code>qa</code> com exatamente <code>60 extensões</code>, quais flags são corretas?',
    opts: ['vgcreate -p 16M e lvcreate -L 60', 'vgcreate -s 16M e lvcreate -l 60', 'vgcreate -L 16M e lvcreate -s 60', 'vgcreate -e 16M e lvcreate -n 60'],
    ans: 1,
    exp: '-s define PE size no vgcreate; -l (minúsculo) define número de extensões no lvcreate (-L maiúsculo é tamanho em M/G).',
  },
  {
    cat: 'storage', tag: 'RHCSA Q17 · Swap',
    q: 'Logo após gravar uma nova partição no <code>fdisk /dev/sdb</code> (tecla <code>w</code>), qual comando garante que o kernel enxergue <code>/dev/sdb1</code> sem reboot?',
    opts: ['mount -a', 'partprobe /dev/sdb', 'blkid /dev/sdb', 'mkswap /dev/sdb'],
    ans: 1,
    exp: 'partprobe informa ao kernel a nova tabela de partições. Sem ele, o dispositivo /dev/sdb1 pode não aparecer até reiniciar.',
  },
  {
    cat: 'storage', tag: 'Produção · Snapshots',
    q: 'Qual o maior risco de esquecer um <strong>LVM Snapshot</strong> aberto por semanas em um servidor de produção?',
    opts: ['Ele apaga o LV original automaticamente em 7 dias', 'O delta COW degrada I/O e, ao atingir 100% Data%, invalida o snapshot', 'Ele bloqueia o SSH do servidor', 'Nenhum risco, snapshot funciona como RAID-1'],
    ans: 1,
    exp: 'Snapshot usa Copy-on-Write: cada escrita duplica trabalho de disco e se a área alocada encher 100%, o snapshot fica inválido (e no VMware pode encher o datastore inteiro!).',
  },
  {
    cat: 'storage', tag: 'RHCSA Q5 · AutoFS',
    q: 'No AutoFS, qual linha no <code>/etc/auto.master</code> (ou <code>/etc/auto.master.d/</code>) configura um <strong>Mapa Indireto</strong> sob <code>/rhome</code>?',
    opts: ['/-   /etc/auto.rhome', '/rhome   /etc/auto.rhome', '/rhome/remoteuser18   serverb:/rhome', 'autofs /rhome nfs rw'],
    ans: 1,
    exp: 'Mapa indireto aponta o diretório pai (/rhome) para o mapa (/etc/auto.rhome). Já /- é usado para Mapa Direto.',
  },
  {
    cat: 'storage', tag: 'RHCSA · Persistência',
    q: 'Após editar o <code>/etc/fstab</code> no RHEL 9/10 com o <code>UUID=</code> de um novo LV, qual a ordem correta antes do reboot?',
    opts: ['mount -a && reboot', 'systemctl daemon-reload && mount -a', 'swapon -a && blkid', 'partprobe && fdisk -l'],
    ans: 1,
    exp: 'No RHEL 9/10 o systemd gera mount units a partir do fstab — sempre rode systemctl daemon-reload antes de mount -a / swapon -a.',
  },

  // ---- LOAD AVERAGE, SYSTEMD & BOOT ----
  {
    cat: 'perf', tag: 'Produção · Load Average',
    q: 'O servidor tem <strong>4 vCPUs</strong>, CPU user em <strong>10%</strong> e <strong>Load Average 21.0</strong>. O que explica esse número no Linux?',
    opts: ['Bug no comando uptime', 'Processos em estado D (uninterruptible sleep / I/O Wait) também entram no Load Average', 'Falta de licença Red Hat', 'Excesso de memória RAM livre'],
    ans: 1,
    exp: 'No Linux, Load Average = fila de CPU (R) + tarefas bloqueadas em I/O não-interrompível (D). CPU baixa + Load alto = gargalo de disco ou NFS travado!',
  },
  {
    cat: 'perf', tag: 'Produção · Triage 30s',
    q: 'No <code>vmstat 1 5</code>, quais colunas denunciam que a máquina está sofrendo <strong>paginação pesada em Swap</strong> (thrashing)?',
    opts: ['us e sy', 'si e so', 'cs e in', 'bi e bo'],
    ans: 1,
    exp: 'si (swap in) e so (swap out) diferentes de zero continuamente indicam pressão severa de RAM — o sistema está engasgando em disco.',
  },
  {
    cat: 'perf', tag: 'Produção · Kernel',
    q: 'O JBoss sumiu do ar sem gravar nenhuma exceção no <code>server.log</code>. Onde você comprova se foi o <strong>OOM Killer</strong>?',
    opts: ['cat /etc/fstab', 'dmesg -T | grep -iE "oom|killed"', 'tuned-adm active', 'ss -tulpn'],
    ans: 1,
    exp: 'O OOM Killer do kernel envia SIGKILL imediato (a JVM não tem tempo de escrever no server.log). A evidência fica no kernel ring buffer (dmesg -T / journalctl -k).',
  },
  {
    cat: 'perf', tag: 'RHCSA Q15 · GRUB',
    q: 'Após resetar a senha root via GRUB (<code>rw init=/bin/bash</code> + <code>passwd</code>), qual passo é <strong>OBRIGATÓRIO</strong> para não travar o login após o boot?',
    opts: ['setenforce 0', 'touch /.autorelabel', 'systemctl daemon-reload', 'grub2-mkconfig'],
    ans: 1,
    exp: 'Editar /etc/shadow fora do SELinux corrompe seu contexto. Sem touch /.autorelabel, o SELinux impede qualquer login após reiniciar!',
  },
  {
    cat: 'perf', tag: 'RHCSA Q20 · Tuned',
    q: 'Antes de aplicar um perfil com <code>tuned-adm profile</code> na prova RHCSA, qual comando você SEMPRE roda primeiro?',
    opts: ['tuned-adm best', 'tuned-adm recommend', 'tuned-adm auto', 'sysctl -a'],
    ans: 1,
    exp: 'tuned-adm recommend analisa o hardware/VM e imprime o perfil exato esperado (ex.: virtual-guest).',
  },
  {
    cat: 'perf', tag: 'RHCSA Q7 · Chrony',
    q: 'Ao configurar <code>server classroom.example.com iburst</code> no <code>/etc/chrony.conf</code>, qual erro faz perder a questão?',
    opts: ['Esquecer de comentar a linha pool padrão do RHEL', 'Usar a palavra iburst', 'Reiniciar o serviço chronyd', 'Verificar com chronyc sources -v'],
    ans: 0,
    exp: 'Se você não comentar o pool padrão, o chronyd pode sincronizar em outro servidor. O asterisco (*) no chronyc sources -v deve estar ao lado de classroom.example.com.',
  },

  // ---- SCRIPTS, CRON & TIMERS ----
  {
    cat: 'scripts', tag: 'Produção · Background',
    q: 'Você precisa rodar uma migração demorada de 2h via SSH e quer poder fechar o notebook e reconectar depois vendo todo o output. Qual a melhor ferramenta?',
    opts: ['Rodar ./migracao.sh &', 'Abrir sessão no tmux (tmux new -s migracao)', 'Usar cat migracao.sh', 'Mudar para runlevel 1'],
    ans: 1,
    exp: 'tmux (ou screen) mantém o pseudo-terminal vivo mesmo se a rede cair, permitindo reconectar com tmux attach -t migracao vendo o progresso em tempo real.',
  },
  {
    cat: 'scripts', tag: 'Produção · Cron Lock',
    q: 'Como impedir no <code>crontab</code> que uma segunda execução do mesmo script comece se a anterior ainda não terminou?',
    opts: ['Usar & no final da linha', 'Envolver com /usr/bin/flock -n /var/lock/job.lock', 'Colocar sleep 60 antes', 'Rodar como usuário nobody'],
    ans: 1,
    exp: 'flock -n (non-blocking) tenta obter lock exclusivo no arquivo; se o job anterior ainda segura o lock, aborta na hora sem empilhar processos.',
  },
  {
    cat: 'scripts', tag: 'RHCSA Q6 · Pegadinha',
    q: 'Após instalar o pacote <code>cronie</code> no RHEL 10, qual comando habilita o daemon de agendamento?',
    opts: ['systemctl enable --now cronie', 'systemctl enable --now crond', 'systemctl enable --now crontab', 'service cronie start'],
    ans: 1,
    exp: 'Pegadinha clássica! O pacote se chama cronie, mas a unit do systemd é crond.',
  },
  {
    cat: 'scripts', tag: 'RHCSA Q13 · Systemd Timer',
    q: 'Num par <code>log_capture.service</code> (<code>Type=oneshot</code>) + <code>log_capture.timer</code>, qual unit você habilita com <code>systemctl enable --now</code>?',
    opts: ['log_capture.service', 'log_capture.timer', 'timers.target', 'Ambas, senão não funciona'],
    ans: 1,
    exp: 'A seção [Install] (WantedBy=timers.target) vai APENAS no .timer, e você habilita somente o .timer!',
  },
  {
    cat: 'scripts', tag: 'Produção · Prioridade',
    q: 'Como rodar um script pesado de compactação em produção dando a <strong>menor prioridade possível de CPU e Disco</strong>?',
    opts: ['nice -n -20 ionice -c1 ./script.sh', 'nice -n 19 ionice -c3 ./script.sh', 'renice 0 ./script.sh', 'nohup -low ./script.sh'],
    ans: 1,
    exp: 'No Linux, nice 19 é a MENOR prioridade de CPU (-20 é a mais alta!) e ionice -c3 (Idle) só usa disco quando nenhum outro processo precisa.',
  },
  {
    cat: 'scripts', tag: 'RHCSA Q8 · Find',
    q: 'Qual comando encontra arquivos entre 30k e 50k dentro de <code>/usr/bin</code> e copia preservando permissões para <code>/root/findfiles/</code>?',
    opts: ['find /usr/bin -size +30k -size -50k -type f -exec cp -pf {} /root/findfiles/ \\; 2>/dev/null', 'find / -size 30k-50k -exec mv {} /root/findfiles/ \\;', 'grep -size 30k /usr/bin', 'find /usr/bin -size -30k -size +50k'],
    ans: 0,
    exp: '+30k (maior que 30k) e -50k (menor que 50k), -type f para arquivos regulares, cp -pf para preservar dono/permissões.',
  },

  // ---- JBOSS, WEB, SELINUX & REDE ----
  {
    cat: 'jboss', tag: 'Produção · JBoss Travado',
    q: 'O JBoss está no ar mas travou de responder requisições. Qual a <strong>primeira ação de sênior</strong> ANTES de reiniciar o serviço?',
    opts: ['Rodar kill -9 imediatamente', 'Coletar 3 thread dumps (jstack/jcmd) + conferir GC (jstat -gcutil)', 'Apagar toda a pasta standalone/data', 'Dar chmod 777 no standalone.xml'],
    ans: 1,
    exp: 'Sem 3 thread dumps espaçados (5–10s) e leitura do jstat -gcutil antes do restart, toda a evidência de deadlock, pool travado ou GC thrashing some para sempre.',
  },
  {
    cat: 'jboss', tag: 'Produção · JVM GC',
    q: 'No <code>jstat -gcutil &lt;PID&gt; 1000 10</code>, a coluna <code>O</code> (Old Gen) fica cravada em <strong>99.9%</strong> e <code>FGC</code> sobe toda hora. O que está acontecendo?',
    opts: ['O disco está cheio', 'GC Thrashing / provável vazamento de memória (Memory Leak) na JVM', 'O firewall bloqueou a porta 8080', 'O NTP está dessincronizado'],
    ans: 1,
    exp: 'Old Gen em ~100% com Full GCs incessantes congela as threads da aplicação (Stop-the-World), gerando lentidão extrema e timeouts 503.',
  },
  {
    cat: 'jboss', tag: 'Produção · JBoss Deploy',
    q: 'Você copiou <code>app.war</code> para <code>standalone/deployments/</code> e apareceu um arquivo <code>app.war.failed</code>. O que fazer primeiro?',
    opts: ['Renomear para app.war.deployed na marra', 'Ler o conteúdo de app.war.failed (a causa exata está escrita dentro dele!)', 'Reinstalar o Java', 'Executar setenforce 0'],
    ans: 1,
    exp: 'O JBoss escreve a mensagem de erro exata do deploy dentro do arquivo .failed. Depois de corrigir a causa, crie .dodeploy para reimplantar.',
  },
  {
    cat: 'jboss', tag: 'RHCSA Q3 · SELinux',
    q: 'O Apache foi configurado em <code>Listen 82</code> e o firewall já liberou <code>82/tcp</code>, mas o <code>httpd</code> falha ao iniciar. O que falta?',
    opts: ['setenforce 0', 'semanage port -a -t http_port_t -p tcp 82', 'chmod 777 /etc/httpd/conf/httpd.conf', 'nmcli con reload'],
    ans: 1,
    exp: 'O SELinux só libera portas conhecidas para httpd_t. semanage port -a -t http_port_t -p tcp 82 autoriza a porta 82 mantendo SELinux Enforcing.',
  },
  {
    cat: 'jboss', tag: 'RHCSA Q3 · Contexto SELinux',
    q: 'O Apache subiu na porta 82, mas retorna <strong>403 Forbidden</strong> em arquivos HTML movidos para <code>/var/www/html</code> (sem poder alterar os arquivos). Qual comando corrige?',
    opts: ['restorecon -Rv /var/www/html/', 'chcon -t tmp_t /var/www/html/*', 'rm -rf /var/www/html/*', 'setenforce Permissive'],
    ans: 0,
    exp: 'restorecon -Rv /var/www/html/ restaura o contexto padrão httpd_sys_content_t sem modificar o conteúdo dos arquivos.',
  },

  // ---- USERS, PERMISSIONS & FLATPAK ----
  {
    cat: 'users', tag: 'RHCSA Q21 · V10 NOVO',
    q: 'A questão pede: "Instale <code>codium</code> via Flatpak do remote <code>flatdb</code> <strong>apenas para o usuário <code>student</code></strong>". Qual o passo CRÍTICO que evita zerar?',
    opts: ['Rodar flatpak install como root usando --system', 'Trocar para o usuário (su - student) e usar --user no remote-add e no install', 'Editar /etc/flatpak.conf', 'Dar sudo NOPASSWD para student'],
    ans: 1,
    exp: 'Instalar como root grava em /var/lib/flatpak (--system) e zera a questão! Entre com su - student e use --user.',
  },
  {
    cat: 'users', tag: 'RHCSA Q4 · Usuários',
    q: 'Qual a diferença entre <code>useradd -g sysmgrs john</code> e <code>useradd -G sysmgrs john</code>?',
    opts: ['Nenhuma, são idênticas', '-g define grupo PRIMÁRIO; -G adiciona como grupo SUPLEMENTAR (secundário)', '-G cria o grupo automaticamente', '-g desabilita o shell'],
    ans: 1,
    exp: 'Na prova quase sempre pedem "grupo suplementar/secundário" → use -G maiúsculo!',
  },
  {
    cat: 'users', tag: 'RHCSA Q12 · SGID',
    q: 'Qual comando transforma <code>/mnt/shares</code> em diretório colaborativo onde apenas membros do grupo leem/escrevem e novos arquivos <strong>herdam o grupo</strong>?',
    opts: ['chmod 777 /mnt/shares', 'chmod 2770 /mnt/shares', 'chmod 1770 /mnt/shares', 'chmod 4770 /mnt/shares'],
    ans: 1,
    exp: '2 = SGID (herança de grupo → drwxrws---). 1 = Sticky bit (como /tmp); 4 = SUID.',
  },

  // ---- RED HAT (RHEL 10), RPM/DNF, FHS, CHATTR, LINKS & DEBUG (12) ----
  {
    cat: 'rhel', tag: 'RHEL 10 · RPM',
    q: 'No Red Hat (RHEL 10), qual comando descobre <strong>qual pacote RPM</strong> é dono do arquivo <code>/etc/httpd/conf/httpd.conf</code>?',
    opts: ['dpkg -S /etc/httpd/conf/httpd.conf', 'rpm -qf /etc/httpd/conf/httpd.conf', 'rpm -qa /etc/httpd/conf/httpd.conf', 'dnf search /etc/httpd/conf/httpd.conf'],
    ans: 1,
    exp: 'rpm -qf (--query --file) informa exatamente qual pacote instalou um arquivo específico. (dpkg é apenas para Debian/Ubuntu!)',
  },
  {
    cat: 'rhel', tag: 'RHEL 10 · DNF',
    q: 'Você digitou <code>semanage</code> na prova RHCSA e recebeu <code>command not found</code>. Qual comando DNF descobre o pacote exato que fornece esse binário?',
    opts: ['dnf provides */semanage', 'apt-cache search semanage', 'rpm -ivh semanage', 'dnf repolist semanage'],
    ans: 0,
    exp: 'dnf provides */semanage pesquisa nos metadados dos repositórios BaseOS/AppStream e retorna policycoreutils-python-utils.',
  },
  {
    cat: 'rhel', tag: 'RHEL 10 · RPM Auditoria',
    q: 'Qual comando lista <strong>APENAS os arquivos de configuração</strong> instalados pelo pacote <code>httpd</code> no RHEL?',
    opts: ['rpm -ql httpd', 'rpm -qc httpd', 'rpm -qi httpd', 'rpm -e httpd'],
    ans: 1,
    exp: '-qc (--configfiles) filtra somente arquivos de configuração. -ql lista todos os arquivos; -qi mostra metadados; -V valida integridade.',
  },
  {
    cat: 'rhel', tag: 'RHEL 10 · Imutável',
    q: 'Mesmo logado como <code>root</code>, você tenta editar ou remover <code>/etc/resolv.conf</code> e recebe <code>Operation not permitted</code>. O que você checa primeiro?',
    opts: ['lsattr /etc/resolv.conf (pode estar com chattr +i)', 'chmod 777 /etc/resolv.conf', 'setenforce 0', 'rm -rf /etc'],
    ans: 0,
    exp: 'O atributo estendido +i (imutável) impede modificações ou remoção até pelo root! Cheque com lsattr e destrave com chattr -i.',
  },
  {
    cat: 'rhel', tag: 'RHEL 10 · Inodes & Links',
    q: 'Qual a diferença fundamental entre <strong>Hard Link</strong> (<code>ln</code>) e <strong>Symlink</strong> (<code>ln -s</code>)?',
    opts: [
      'Hard link compartilha o MESMO inode e sobrevive se o nome original for apagado; symlink tem inode próprio e aponta para o caminho',
      'Symlink não funciona em diretórios, enquanto hard link funciona entre discos diferentes',
      'Hard link é sempre mais lento porque exige leitura em dois inodes',
      'Não existe diferença técnica no XFS do RHEL 10',
    ],
    ans: 0,
    exp: 'Hard link aponta direto para o mesmo inode (não cruza partições e não liga diretórios). Symlink aponta para o caminho e quebra se a origem sumir.',
  },
  {
    cat: 'rhel', tag: 'RHEL 10 · ISO & fuser',
    q: 'Você montou uma ISO com <code>mount -o loop /root/rhel10.iso /mnt/iso</code>, mas <code>umount /mnt/iso</code> falha com <code>target is busy</code>. Como identificar e encerrar quem trava?',
    opts: ['rm -rf /mnt/iso', 'fuser -vm /mnt/iso  e  fuser -km /mnt/iso', 'partprobe /mnt/iso', 'reboot -f imediato'],
    ans: 1,
    exp: 'fuser -vm lista quais processos/usuários estão dentro do ponto de montagem; fuser -km encerra esses processos liberando o umount.',
  },
  {
    cat: 'rhel', tag: 'RHEL 10 · FHS & /proc',
    q: 'No Linux (FHS), o que realmente é o diretório <code>/proc</code> (como <code>/proc/cpuinfo</code> e <code>/proc/meminfo</code>)?',
    opts: [
      'Um backup estático salvo em disco no boot',
      'Um pseudo-filesystem virtual em memória RAM exposto em tempo real pelo kernel',
      'A pasta onde ficam os instaladores RPM baixados pelo DNF',
      'O diretório exclusivo de logs do systemd',
    ],
    ans: 1,
    exp: '/proc não ocupa espaço em disco — o kernel gera esses arquivos dinamicamente na memória com estado vivo da CPU, RAM, PIDs e montagens.',
  },
  {
    cat: 'rhel', tag: 'RHEL 10 · Sinais',
    q: 'Qual sinal <code>kill</code> solicita que um daemon <strong>recarregue sua configuração sem derrubar o processo</strong>?',
    opts: ['kill -9 (SIGKILL)', 'kill -1 (SIGHUP)', 'kill -15 (SIGTERM)', 'kill -19 (SIGSTOP)'],
    ans: 1,
    exp: 'SIGHUP (1) instrui daemons como nginx, sshd e rsyslog a recarregar arquivos de config. SIGTERM (15) encerra graciosamente; SIGKILL (9) mata à força.',
  },
  {
    cat: 'rhel', tag: 'RHEL 10 · Debug',
    q: 'Um binário interno fecha imediatamente sem gravar nada nos logs. Qual comando revela exatamente qual <strong>chamada de sistema (openat/arquivo ausente)</strong> falhou?',
    opts: ['strace -e openat /opt/app/worker', 'rpm -qa worker', 'uname -r', 'df -h'],
    ans: 0,
    exp: 'strace intercepta syscalls em tempo real e mostra ENOENT (arquivo inexistente) ou EACCES (permissão negada) na hora.',
  },
  {
    cat: 'rhel', tag: 'RHEL 10 · rsync',
    q: 'Qual combinação de flags do <code>rsync</code> preserva permissões/links/donos, comprime na rede SSH e espelha arquivos removidos na origem?',
    opts: ['rsync -avz -e ssh --delete', 'rsync -rf --force', 'cp -a ssh://', 'tar -xzf --delete'],
    ans: 0,
    exp: '-a (archive), -v (verbose), -z (compressão), -e ssh (transporte seguro) e --delete (espelha deleções — teste antes com -n / --dry-run!).',
  },
  {
    cat: 'rhel', tag: 'RHEL 10 · Atalhos Shell',
    q: 'Você disparou um comando demorado no terminal sem <code>&amp;</code> e esqueceu de pausar. Qual sequência <strong>pausa e joga para background</strong> sem matar o processo?',
    opts: ['Ctrl+C seguido de fg', 'Ctrl+Z seguido de bg (e disown -h se for fechar o SSH)', 'Ctrl+D seguido de exit', 'Ctrl+U seguido de !!'],
    ans: 1,
    exp: 'Ctrl+Z envia SIGTSTP (suspende o job); bg retoma em segundo plano; disown -h protege contra SIGHUP. (Ctrl+R busca no histórico; !! repete último comando.)',
  },
  {
    cat: 'rhel', tag: 'RHEL 10 · Redirecionamento',
    q: 'Para salvar <strong>stdout E stderr juntos</strong> no arquivo <code>/var/log/job.log</code> no Bash, qual sintaxe é a correta?',
    opts: [
      'script.sh 2>&1 > /var/log/job.log',
      'script.sh > /var/log/job.log 2>&1',
      'script.sh 1>2 /var/log/job.log',
      'script.sh | > /var/log/job.log',
    ],
    ans: 1,
    exp: 'O Bash avalia redirecionamentos da esquerda para a direita! Primeiro aponte stdout (>) para o arquivo e só depois copie stderr (2>&1) para o mesmo destino.',
  },

  // ---- ARQUIVOS, TEXTO, ENCODING & BACKUP (4) ----
  {
    cat: 'files', tag: 'Dia a Dia · Encoding',
    q: 'Um script <code>deploy.sh</code> editado no Windows falha no Linux com <code>/bin/bash^M: bad interpreter</code>. Qual comando resolve na hora?',
    opts: ['chmod 777 deploy.sh', 'dos2unix deploy.sh', 'gzip deploy.sh', 'cat deploy.sh'],
    ans: 1,
    exp: 'Windows usa CRLF (\\r\\n) e o Linux espera LF (\\n). dos2unix remove os caracteres ^M (\\r) instantaneamente.',
  },
  {
    cat: 'files', tag: 'Dia a Dia · Busca',
    q: 'Qual opção do <code>find</code> impede que a busca em <code>/</code> entre em compartilhamentos NFS ou montagens externas lentas?',
    opts: ['-xdev', '-maxdepth 0', '-atime +100', '-exec'],
    ans: 0,
    exp: 'find / -xdev restringe a varredura ao mesmo filesystem (device), evitando travar em mounts NFS ou pseudo-FS.',
  },
  {
    cat: 'files', tag: 'Dia a Dia · Disco',
    q: 'Qual combinação mostra rapidamente as <strong>maiores pastas do diretório atual ordenadas da maior para a menor</strong>?',
    opts: ['ls -a | sort', 'du -sk * | sort -rn', 'df -i | head', 'tar -tf *'],
    ans: 1,
    exp: 'du -sk * calcula o tamanho em KB de cada item e sort -rn ordena numericamente em ordem decrescente.',
  },
  {
    cat: 'files', tag: 'Dia a Dia · Energia',
    q: 'Um colega agendou um reboot errado com <code>shutdown -r +10</code> em produção! Qual comando <strong>cancela imediatamente</strong> o desligamento programado?',
    opts: ['shutdown -c', 'reboot --cancel', 'kill -9 1', 'systemctl stop reboot'],
    ans: 0,
    exp: 'shutdown -c cancela qualquer desligamento ou reinicialização agendada e avisa os usuários conectados.',
  },

  // ---- REDE, DNS, SSH, GPG & HARDWARE (4) ----
  {
    cat: 'net', tag: 'RHEL 10 · Rede',
    q: 'No RHEL 10, qual comando moderno substitui o legado <code>netstat -tupl</code> para ver portas TCP/UDP ouvindo e o PID de cada serviço?',
    opts: ['ss -tulnp', 'ip route show', 'ping -p', 'whois localhost'],
    ans: 0,
    exp: 'ss (Socket Statistics, pacote iproute) é o padrão nativo do RHEL 9/10 — muito mais rápido que o antigo netstat.',
  },
  {
    cat: 'net', tag: 'Dia a Dia · DNS',
    q: 'Qual comando realiza uma consulta <strong>DNS reversa (PTR)</strong> para descobrir o hostname associado ao IP <code>10.129.203.120</code>?',
    opts: ['dig -x 10.129.203.120', 'ping -r 10.129.203.120', 'ethtool 10.129.203.120', 'ss -x 10.129.203.120'],
    ans: 0,
    exp: 'dig -x <IP> faz lookup reverso (PTR) direto, muito útil para validar registros de servidores de e-mail e bancos.',
  },
  {
    cat: 'net', tag: 'Dia a Dia · Segurança',
    q: 'Precisamos enviar um arquivo <code>credenciais.txt</code> criptografado com senha simétrica rápida no terminal Linux. Qual comando usar?',
    opts: ['gpg -c credenciais.txt', 'md5sum credenciais.txt', 'dos2unix credenciais.txt', 'chattr +i credenciais.txt'],
    ans: 0,
    exp: 'gpg -c cria credenciais.txt.gpg criptografado com cifra simétrica (AES). Para abrir depois: gpg -d credenciais.txt.gpg.',
  },
  {
    cat: 'net', tag: 'RHEL 10 · Hardware',
    q: 'Qual ferramenta verifica a saúde física S.M.A.R.T. de um disco (setores realocados, temperatura e falhas iminentes) no Linux?',
    opts: ['smartctl -A /dev/sda', 'lsblk -f /dev/sda', 'partprobe /dev/sda', 'df -h /dev/sda'],
    ans: 0,
    exp: 'smartctl -i (info/status) e smartctl -A (atributos S.M.A.R.T.) permitem antecipar falhas de HD/SSD antes de perder dados.',
  },
];

/* =====================================================================
   CAÇA AO BUG (24 DESAFIOS — PRODUÇÃO + RHEL 10 + DIA A DIA + PDFs!)
   ===================================================================== */
window.PG2.BUG_HUNTS = [
  {
    id: 'bug-1-cronie',
    title: 'Q6 · Serviço do Cron (Erro Real do PDF 2)',
    tag: 'RHCSA Q6 · Pegadinha',
    scenario: 'Um analista seguiu um guia antigo para ativar o agendamento cron do usuário john no RHEL 10. Clique na linha que vai FALHAR na hora:',
    lines: [
      'dnf install -y cronie',
      'systemctl enable --now cronie',
      'echo \'30 12 * * * /bin/echo "hello world"\' | crontab -u john -',
      'crontab -l -u john',
    ],
    bugLine: 1,
    fix: 'systemctl enable --now crond',
    explain: 'O pacote se chama cronie, mas o serviço systemd no RHEL é crond! Rodar systemctl enable cronie retorna "Unit file cronie.service does not exist".',
  },
  {
    id: 'bug-2-umask',
    title: 'Q12 · Umask que Some após Logout (PDF 2)',
    tag: 'RHCSA Q12 · Persistência',
    scenario: 'Precisamos definir umask 277 permanente para o usuário john. Qual linha torna essa solução INÚTIL após reiniciar a VM?',
    lines: [
      'su - john',
      'umask 277',
      'touch teste && mkdir testdir',
      'ls -l teste && ls -ld testdir',
    ],
    bugLine: 1,
    fix: 'echo "umask 277" >> /home/john/.bashrc',
    explain: 'Rodar umask 277 apenas na sessão interativa morre assim que você sai do shell ou reinicia! Para persistir, grave no /home/john/.bashrc.',
  },
  {
    id: 'bug-3-timer-sh',
    title: 'Q13 · Nome Errado & Flag Inválida no Timer (PDF 2)',
    tag: 'RHCSA Q13 · V10',
    scenario: 'O enunciado exige /usr/local/bin/log_capture e habilitar o timer persistente. Clique na linha com erro fatal de systemd:',
    lines: [
      'chmod +x /usr/local/bin/log_capture',
      'systemctl daemon-reload',
      'systemctl enable --now log_capture.service',
      'systemctl list-timers --all',
    ],
    bugLine: 2,
    fix: 'systemctl enable --now log_capture.timer',
    explain: 'Com Type=oneshot, o [Install] (WantedBy=timers.target) fica no .timer! Você deve habilitar log_capture.timer, NÃO o .service (e atenção também para não criar .sh se o enunciado pediu sem .sh).',
  },
  {
    id: 'bug-4-fstab-dev',
    title: 'Q17 · Swap que Some após Reboot (Storage 25%)',
    tag: 'RHCSA Q17 · Storage',
    scenario: 'Este fluxo explica por que tanta gente perde pontos em Storage após reiniciar a VM. Qual linha viola a regra de ouro de persistência?',
    lines: [
      'fdisk /dev/sdb && partprobe /dev/sdb',
      'mkswap /dev/sdb1',
      'echo "/dev/sdb1 none swap defaults 0 0" >> /etc/fstab',
      'systemctl daemon-reload && swapon -a',
    ],
    bugLine: 2,
    fix: 'echo "UUID=$(blkid -s UUID -o value /dev/sdb1) none swap defaults 0 0" >> /etc/fstab',
    explain: 'Nomes de bloco como /dev/sdb1 podem mudar de ordem entre boots! Sempre use UUID= obtido via blkid no /etc/fstab.',
  },
  {
    id: 'bug-5-lvreduce',
    title: 'Q18 · Corrupção de Dados ao Reduzir LV ext4',
    tag: 'RHCSA Q18 · Perigo Real',
    scenario: 'Um analista tentou reduzir um LV ext4 de 500M para 220M e CORROMPEU os dados de produção! Clique na linha que causou o desastre:',
    lines: [
      'umount /mnt/dados',
      'e2fsck -f /dev/vg0/dados',
      'lvreduce -L 220M /dev/vg0/dados',
      'resize2fs /dev/vg0/dados 220M',
    ],
    bugLine: 2,
    fix: 'Inverta: 1º resize2fs /dev/vg0/dados 220M → 2º lvreduce -L 220M /dev/vg0/dados',
    explain: 'Ao reduzir ext4, o filesystem SEMPRE diminui ANTES do volume lógico! Rodar lvreduce primeiro decepa o final do ext4 e destrói os dados.',
  },
  {
    id: 'bug-6-selinux-cheat',
    title: 'Q3 · A "Solução" que Zera a Prova e Dá Esporro',
    tag: 'RHCSA Q3 · SELinux',
    scenario: 'O Apache não subia na porta 82 e alguém "resolveu" rápido assim. Qual linha vai zerar a questão na Red Hat e gerar alerta grave de segurança?',
    lines: [
      'sed -i "s/Listen 80/Listen 82/" /etc/httpd/conf/httpd.conf',
      'setenforce 0',
      'firewall-cmd --permanent --add-port=82/tcp && firewall-cmd --reload',
      'systemctl enable --now httpd',
    ],
    bugLine: 1,
    fix: 'semanage port -a -t http_port_t -p tcp 82 && restorecon -Rv /var/www/html/',
    explain: 'NUNCA use setenforce 0! Além de não persistir no reboot, a Red Hat penaliza desabilitar SELinux. Sempre libere a porta com semanage port e restaure contextos com restorecon.',
  },
  {
    id: 'bug-7-grub-relabel',
    title: 'Q15 · Reset Root que Tranca o Servidor no Boot',
    tag: 'RHCSA Q15 · GRUB',
    scenario: 'O técnico entrou via GRUB com rw init=/bin/bash, trocou a senha root, mas depois do reboot NINGUÉM consegue logar! O que faltou/quebrou na sequência?',
    lines: [
      '# No GRUB: linux ... rw init=/bin/bash (Ctrl+X)',
      'echo "compedel@777" | passwd --stdin root',
      'sync; sync; reboot -f',
      '# Resultado: Login incorrect mesmo com senha certa!',
    ],
    bugLine: 2,
    fix: 'Inserir "touch /.autorelabel" ANTES de exec /sbin/init ou reboot -f!',
    explain: 'Modificar /etc/shadow fora do SELinux deixa o arquivo sem rótulo válido. Sem touch /.autorelabel, o SELinux bloqueia a autenticação de root após reiniciar.',
  },
  {
    id: 'bug-8-flatpak-root',
    title: 'Q21 · Erro #1 de Flatpak no RHCSA V10',
    tag: 'RHCSA Q21 · V10',
    scenario: 'A questão pede para configurar o remote flatdb e instalar codium APENAS para o usuário student. Onde o candidato zerou a questão?',
    lines: [
      '# Logado como root:',
      'dnf install -y flatpak',
      'flatpak remote-add --if-not-exists flatdb https://flathub.org/repo/flathub.flatpakrepo',
      'flatpak install -y flatdb com.vscodium.codium',
    ],
    bugLine: 2,
    fix: 'Primeiro rode "su - student" e depois use --user no remote-add e no install!',
    explain: 'Rodar flatpak remote-add/install como root (sem su - student e sem --user) instala em escopo global (--system) em vez de ~/.local/share/flatpak do student.',
  },
  {
    id: 'bug-9-rm-jboss',
    title: 'Produção · Limpeza de Log que NÃO Libera Disco',
    tag: 'Produção · JBoss',
    scenario: 'O disco /opt/jboss bateu 100% em pleno horário comercial. Um analista tentou liberar espaço sem reiniciar o JBoss, mas df -h continuou 100%! Qual linha causou o "espaço fantasma"?',
    lines: [
      'df -h /opt/jboss',
      'rm -f /opt/jboss/standalone/log/server.log',
      'df -h /opt/jboss   # Continua 100%!',
      'lsof +L1           # Mostra server.log (deleted) aberto pelo Java',
    ],
    bugLine: 1,
    fix: 'truncate -s 0 /opt/jboss/standalone/log/server.log  (ou : > server.log)',
    explain: 'rm apenas remove a entrada de diretório; enquanto a JVM segura o file descriptor aberto, os blocos continuam alocados no disco. Use truncate -s 0.',
  },
  {
    id: 'bug-10-cron-pileup',
    title: 'Produção · Crontab que Derrubou o Servidor por OOM',
    tag: 'Produção · Scripts',
    scenario: 'Este agendamento de ETL pesado rodou bem no primeiro dia, mas quando o banco ficou lento, derrubou a VM inteira! Clique na linha desprotegida:',
    lines: [
      '# /etc/crontab do analista',
      '*/5 * * * * /opt/scripts/etl_pesado.sh',
      '# A cada 5 min sobe outra cópia mesmo se a anterior ainda está rodando!',
      '# Sem log, sem lock e competindo CPU/IO com o JBoss',
    ],
    bugLine: 1,
    fix: '*/5 * * * * /usr/bin/flock -n /var/lock/etl.lock nice -n 19 ionice -c3 /opt/scripts/etl_pesado.sh >> /var/log/etl.log 2>&1',
    explain: 'Sem flock -n, atrasos empilham instâncias até o OOM Killer entrar. E sem nice/ionice, o script rouba CPU e I/O do servidor de aplicação.',
  },
  {
    id: 'bug-11-chrony-pool',
    title: 'Q7 · Chrony que Sincroniza no Servidor Errado',
    tag: 'RHCSA Q7 · NTP',
    scenario: 'Configuramos o cliente NTP para classroom.example.com, mas o corretor marcou falha! Qual linha em /etc/chrony.conf estragou tudo?',
    lines: [
      'pool 2.rhel.pool.ntp.org iburst',
      'server classroom.example.com iburst',
      'driftfile /var/lib/chrony/drift',
      'rtcsync',
    ],
    bugLine: 0,
    fix: '#pool 2.rhel.pool.ntp.org iburst   (comente o pool padrão!)',
    explain: 'Se o pool padrão continuar ativo, o chronyd pode preferir servidores externos do pool em vez de classroom.example.com.',
  },
  {
    id: 'bug-12-find-path',
    title: 'Q8 · Caminho Base Errado no Find (Erro do PDF 1)',
    tag: 'RHCSA Q8 · Pegadinha',
    scenario: 'Enunciado: "Encontre arquivos entre 30k e 50k em /usr/bin e copie para /root/findfiles". Ache a linha que polui o destino com arquivos fora do pedido:',
    lines: [
      'mkdir -p /root/findfiles',
      'find / -size +30k -size -50k -type f -exec cp -pf {} /root/findfiles/ \\; 2>/dev/null',
      'ls -la /root/findfiles | head',
    ],
    bugLine: 1,
    fix: 'find /usr/bin -size +30k -size -50k -type f -exec cp -pf {} /root/findfiles/ \\; 2>/dev/null',
    explain: 'Usar find / em vez de find /usr/bin copia centenas de arquivos do sistema inteiro que não foram pedidos no enunciado!',
  },
  {
    id: 'bug-13-ssh-nmcli',
    title: 'Q1 · Derrubando a Própria Sessão SSH no nmcli',
    tag: 'RHCSA Q1 · Rede',
    scenario: 'Você está conectado via SSH no servidor remoto configurando o IP na placa eth0. Qual linha pode desconectar seu terminal antes de subir a placa novamente?',
    lines: [
      'hostnamectl set-hostname node1.lab.example.com',
      'nmcli con mod "eth0" ipv4.method manual ipv4.addresses 10.129.203.120/24',
      'nmcli con down "eth0"',
      'nmcli con up "eth0"',
    ],
    bugLine: 2,
    fix: 'Pule o down! Rode direto "nmcli con up eth0" (reaplica a config sem matar a interface antes).',
    explain: 'Se você der nmcli con down via SSH numa linha separada, a conexão cai antes de você conseguir digitar o up! nmcli con up reaplica diretamente.',
  },
  {
    id: 'bug-14-jboss-restart',
    title: 'Produção · Restart Cego de JBoss Travado',
    tag: 'Produção · JBoss',
    scenario: 'O JBoss congelou 3 vezes essa semana. O analista recebeu bronca do tech lead ao mandar esse histórico no chamado. Qual ação destruiu a investigação?',
    lines: [
      'ps aux | grep jboss',
      'kill -9 4821 && systemctl start jboss-eap',
      'tail -n 30 /opt/jboss/standalone/log/server.log',
      '# "Não apareceu nada no log, reiniciei e voltou"',
    ],
    bugLine: 1,
    fix: 'Antes de reiniciar: colete 3x jstack -l 4821, jstat -gcutil 4821 1000 5 e cheque dmesg -T!',
    explain: 'Matar com kill -9 antes de coletar thread dumps e métricas de GC apaga toda a evidência da causa raiz (deadlock, pool esgotado ou GC thrashing).',
  },
  {
    id: 'bug-15-bg-sighup',
    title: 'Produção · Script Morto ao Fechar o Notebook',
    tag: 'Produção · Background',
    scenario: 'O analista disparou uma carga de 90 minutos sexta-feira às 18h, fechou o terminal SSH e foi embora. Segunda-feira o processo tinha morrido no minuto 1! Por quê?',
    lines: [
      'cd /opt/scripts',
      './carga_mensal.sh > /var/log/carga.log 2>&1 &',
      'exit',
      '# SIGHUP enviado ao fechar o SSH matou o processo filho!',
    ],
    bugLine: 1,
    fix: 'nohup ./carga_mensal.sh > /var/log/carga.log 2>&1 &  (ou rode dentro do tmux!)',
    explain: 'Apenas colocar & joga o job em background na sessão atual, mas ele ainda recebe SIGHUP quando o SSH fecha. Use tmux ou nohup + disown.',
  },
  {
    id: 'bug-16-apt-on-rhel',
    title: 'RHEL 10 · Hábito Debian/Ubuntu que Quebra no Red Hat',
    tag: 'RHEL 10 · Distro',
    scenario: 'Um analista acostumado com Ubuntu tentou preparar um servidor Red Hat Enterprise Linux 10 para o RHCSA. Clique na linha que falha imediatamente com "command not found":',
    lines: [
      'cat /etc/redhat-release',
      'apt-get update && apt-get install -y apache2',
      'systemctl enable --now httpd',
      'firewall-cmd --permanent --add-service=http && firewall-cmd --reload',
    ],
    bugLine: 1,
    fix: 'dnf install -y httpd   (no RHEL é dnf/rpm e o pacote do Apache chama httpd, não apache2!)',
    explain: 'No Red Hat Enterprise Linux 10 não existe apt, apt-get, dpkg nem ufw! Use sempre dnf, rpm, httpd e firewall-cmd.',
  },
  {
    id: 'bug-17-chattr-immutable',
    title: 'RHEL 10 · Root Bloqueado pelo Atributo Imutável (+i)',
    tag: 'RHEL 10 · chattr',
    scenario: 'Mesmo como root, tentar sobrescrever /etc/resolv.conf falha com "Operation not permitted". Qual linha está tentando forçar permissão clássica em vez de remover o atributo estendido?',
    lines: [
      'lsattr /etc/resolv.conf   # saída: ----i--------- /etc/resolv.conf',
      'chmod 777 /etc/resolv.conf',
      'echo "nameserver 10.129.203.112" > /etc/resolv.conf',
      '# Erro persiste: Operation not permitted!',
    ],
    bugLine: 1,
    fix: 'chattr -i /etc/resolv.conf   (remove o atributo imutável; chmod não remove +i!)',
    explain: 'Permissões rwx (chmod) não sobrepõem atributos estendidos do filesystem (+i imutável / +a append-only). Sempre remova com chattr -i.',
  },
  {
    id: 'bug-18-umount-busy',
    title: 'RHEL 10 · Destruindo Dados ao Errar Desmontagem Travada',
    tag: 'RHEL 10 · fuser',
    scenario: 'A desmontagem da ISO/volume /mnt/iso falhou com "target is busy". Clique na linha perigosa/errada que não libera os processos ocupando o mount:',
    lines: [
      'mount -o loop /root/rhel10.iso /mnt/iso',
      'umount /mnt/iso   # umount: /mnt/iso: target is busy.',
      'rm -rf /mnt/iso',
      '# Nunca tente apagar um ponto de montagem ativo!',
    ],
    bugLine: 2,
    fix: 'fuser -vm /mnt/iso && fuser -km /mnt/iso && umount /mnt/iso',
    explain: 'Quando umount acusa target is busy, um shell ou processo está usando aquele diretório. Identifique com fuser -vm (ou lsof +D), encerre com fuser -km e só então rode umount.',
  },
  {
    id: 'bug-19-kill9-vs-sighup',
    title: 'Produção · kill -9 em vez de SIGHUP para Recarregar Config',
    tag: 'RHEL 10 · Sinais',
    scenario: 'Precisávamos apenas recarregar um novo certificado/config no proxy reverso (PID 2190) em horário comercial SEM derrubar sessões dos clientes. Qual linha derrubou todo mundo?',
    lines: [
      'pstree -p | grep proxy',
      'kill -9 2190',
      'systemctl status proxy',
      '# Resultado: centenas de conexões ativas receberam Reset/502!',
    ],
    bugLine: 1,
    fix: 'kill -1 2190  (SIGHUP) ou  systemctl reload proxy',
    explain: 'kill -9 (SIGKILL) mata o processo instantaneamente sem fechar conexões nem salvar buffers. Para recarregar configuração sem queda, use SIGHUP (kill -1) ou systemctl reload.',
  },
  {
    id: 'bug-20-redir-order',
    title: 'Scripts · Ordem Invertida no Redirecionamento 2>&1',
    tag: 'RHEL 10 · Bash I/O',
    scenario: 'Um script agendado no cron falhou a noite inteira, mas /var/log/etl.log ficou vazio de erros porque o stderr vazou para fora do arquivo! Clique na linha com a ordem invertida:',
    lines: [
      '#!/bin/bash',
      'set -euo pipefail',
      '/opt/scripts/etl.sh 2>&1 > /var/log/etl.log',
      '# stderr foi copiado para o terminal ANTES de stdout ir para o arquivo!',
    ],
    bugLine: 2,
    fix: '/opt/scripts/etl.sh > /var/log/etl.log 2>&1',
    explain: 'O Bash processa redirecionamentos da esquerda para a direita. Em "2>&1 > arquivo", stderr aponta para o stdout antigo (tela) e só depois stdout vai para o arquivo!',
  },
  {
    id: 'bug-21-crlf-windows',
    title: 'Dia a Dia · Script Editado no Windows Quebra no Linux (^M)',
    tag: 'Dia a Dia · dos2unix',
    scenario: 'O script /opt/scripts/deploy.sh tem permissão +x, mas ao executar retorna "/bin/bash^M: bad interpreter". Qual linha tenta corrigir o problema errado em vez de converter CRLF -> LF?',
    lines: [
      'file /opt/scripts/deploy.sh   # ASCII text, with CRLF line terminators',
      'chmod +x /opt/scripts/deploy.sh',
      '/opt/scripts/deploy.sh        # bash: /bin/bash^M: bad interpreter',
      '# chmod não remove caracteres \\r do Windows!',
    ],
    bugLine: 1,
    fix: 'dos2unix /opt/scripts/deploy.sh  (ou sed -i "s/\\r$//" /opt/scripts/deploy.sh)',
    explain: 'Quando file mostra "with CRLF line terminators", o kernel lê #!/bin/bash\\r como nome do interpretador. Converta com dos2unix!',
  },
  {
    id: 'bug-22-dd-inverted',
    title: 'Storage · O Erro Fatal que Apaga o Disco com dd',
    tag: 'Dia a Dia · dd Perigo',
    scenario: 'O analista queria salvar um backup dos primeiros 512 bytes (MBR) de /dev/sda em /tmp/mbr.bak, mas destruiu a tabela de partições do servidor! Clique na linha assassina:',
    lines: [
      'lsblk /dev/sda',
      'dd if=/tmp/mbr.bak of=/dev/sda bs=512 count=1',
      'md5sum /tmp/mbr.bak',
      '# Resultado: o servidor não dá mais boot!',
    ],
    bugLine: 1,
    fix: 'dd if=/dev/sda of=/tmp/mbr.bak bs=512 count=1   (if=ORIGEM, of=DESTINO!)',
    explain: 'dd é apelidado de "Disk Destroyer" por esse motivo: if= é Input File (origem) e of= é Output File (destino). Inverter sobrescreve o disco!',
  },
  {
    id: 'bug-23-rm-space',
    title: 'Dia a Dia · O Espaço Acidental no rm -rf',
    tag: 'Dia a Dia · Perigo Real',
    scenario: 'Este script de limpeza semanal apagou o diretório atual e quase levou o servidor junto por causa de um espaço fatal. Clique na linha perigosa:',
    lines: [
      'BACKUP_DIR="/tmp/old_cache"',
      'ls -la "$BACKUP_DIR"',
      'rm -rf /tmp/old_cache/ *',
      '# O espaço antes do * fez o shell apagar tudo na pasta atual!',
    ],
    bugLine: 2,
    fix: 'rm -rf /tmp/old_cache/*   (sem espaço! E sempre use aspas e valide a variável antes)',
    explain: 'Em "rm -rf /tmp/old_cache/ *", o shell interpreta dois argumentos separados: "/tmp/old_cache/" E "*" (tudo no diretório atual!).',
  },
  {
    id: 'bug-24-legacy-netstat',
    title: 'RHEL 10 · Ferramenta de Rede Legada Ausente no Servidor',
    tag: 'RHEL 10 · Rede',
    scenario: 'Num servidor RHEL 10 minimal recém-provisionado, um script de monitoramento antigo falha com "command not found" na linha de rede. Qual linha usa o comando legado substituído por ss/ip?',
    lines: [
      'ip link show',
      'netstat -tupl | grep 8080',
      'dig empresa.local +short',
      'ethtool eth0 | grep Speed',
    ],
    bugLine: 1,
    fix: 'ss -tulnp | grep 8080   (ip e ss vêm instalados por padrão no RHEL 10!)',
    explain: 'net-tools (ifconfig, route, netstat) foi descontinuado no RHEL moderno em favor do iproute2 (ip e ss). Sempre use ss -tulnp!',
  },
];

/* =====================================================================
   COLA DE GUERRA (CHEATSHEET CARDS)
   ===================================================================== */
window.PG2.CHEATSHEET_CARDS = [
  {
    title: '⚡ Ritual dos 4 Mandamentos (Nunca Mais Perder Storage no Reboot)',
    cls: 'highlight-green',
    pre: `1. partprobe /dev/sdX          # logo após fdisk -> w
2. blkid /dev/sdX1             # pegue o UUID (NUNCA /dev/sdb1 no fstab!)
3. systemctl daemon-reload     # ANTES de mount -a / swapon -a
4. mount -a && swapon -a       # teste ANTES do reboot
5. reboot                      # valide persistência real!`,
  },
  {
    title: '📊 Triage de 30 Segundos — Load Average Alto',
    cls: '',
    pre: `# No Linux: Load Average = Fila CPU (R) + I/O Wait (D)
nproc                                           # quantas vCPUs?
uptime                                          # 1m / 5m / 15m vs nproc
vmstat 1 5                                      # r (CPU) | b (I/O) | wa | si/so (swap!)
iostat -xz 1                                    # %util ~100% ou await alto
ps -eo pid,stat,wchan:20,comm | awk '$2 ~ /D/'  # quem está preso em I/O
dmesg -T | grep -iE 'oom|killed|i/o error'      # OOM Killer ou disco falhando`,
  },
  {
    title: '☕ Protocolo JBoss / WildFly (Antes de Reiniciar!)',
    cls: '',
    pre: `ps -fp <PID>                                    # checar -Xms / -Xmx reais
jstack -l <PID> > /tmp/td1.txt                  # repetir 3x (intervalo 5-10s)
jstat -gcutil <PID> 1000 5                      # Old Gen 99%+ & FGC = GC Thrashing
ls /proc/<PID>/fd | wc -l                       # Too many open files?
lsof +L1                                        # server.log deletado ainda aberto!
truncate -s 0 /opt/jboss/standalone/log/server.log  # zerar log em uso sem rm
/opt/jboss/bin/jboss-cli.sh --connect --command=":reload"`,
  },
  {
    title: '📸 Snapshots LVM & Scripts em Background Seguros',
    cls: '',
    pre: `# LVM Snapshot (NUNCA esqueça aberto em produção!)
vgs                                             # checar VFree
lvcreate -L 5G -s -n snap_app /dev/vg0/lv_app   # criar snapshot COW
lvs                                             # monitorar Data% (<100%)
lvconvert --merge /dev/vg0/snap_app             # rollback se der ruim
lvremove -f /dev/vg0/snap_app                   # remover após validação

# Scripts Background / Cron Blindado
tmux new -s migracao                            # Ctrl+B D solta | tmux attach volta
nohup ./script.sh > /var/log/s.log 2>&1 &       # imune a SIGHUP
*/5 * * * * /usr/bin/flock -n /var/lock/j.lock nice -n 19 ionice -c3 /opt/job.sh >> /var/log/j.log 2>&1`,
  },
  {
    title: '🔑 Reset Root GRUB (Sem man page na prova!)',
    cls: 'highlight-red',
    pre: `1) reboot -> tela GRUB -> tecla 'e'
2) Linha 'linux' -> final da linha (Ctrl+E) -> trocar 'ro' por 'rw' + init=/bin/bash
3) Ctrl+X (entra em shell root rw)
4) echo "compedel@777" | passwd --stdin root
5) touch /.autorelabel     # OBRIGATÓRIO! Sem isso SELinux bloqueia login!
6) exec /sbin/init         # aguarde relabel concluir`,
  },
  {
    title: '🛡️ SELinux + Firewall + Systemd Timer + Flatpak V10',
    cls: '',
    pre: `# SELinux Porta Não-Padrão (NUNCA setenforce 0!)
semanage port -a -t http_port_t -p tcp 82
firewall-cmd --permanent --add-port=82/tcp && firewall-cmd --reload
restorecon -Rv /var/www/html/
getenforce                                      # SEMPRE Enforcing

# Systemd Timer (V10) -> [Install] SÓ no .timer!
systemctl daemon-reload && systemctl enable --now log_capture.timer
systemctl list-timers --all

# Flatpak V10 (--user COMO STUDENT, nunca como root!)
dnf install -y flatpak && su - student
flatpak remote-add --user --if-not-exists flatdb <URL>
flatpak install --user -y flatdb com.vscodium.codium`,
  },
  {
    title: '🎩 Red Hat Enterprise Linux 10: RPM, DNF, FHS & /proc',
    cls: 'highlight-red',
    pre: `# Identidade, Kernel & /proc (Pseudo-FS em RAM)
cat /etc/redhat-release && uname -a             # distro RHEL 10 + kernel 6.12
cat /proc/cpuinfo | grep -c processor           # vCPUs | /proc/meminfo | /proc/mounts
lsmod && ldd /usr/bin/ssh && last reboot        # módulos, libs .so e histórico de boot

# RPM & DNF Nativos (NUNCA apt/dpkg/ufw no RHEL!)
rpm -qa | grep httpd                            # lista pacotes instalados
rpm -qi httpd && rpm -qc httpd                  # info detalhada e SÓ configs
rpm -qf /etc/httpd/conf/httpd.conf              # qual pacote é dono deste arquivo?
rpm -V httpd                                    # integridade (S=size, 5=hash, M=mode)
dnf provides */semanage                         # acha pacote dono de um binário!`,
  },
  {
    title: '🔧 Atalhos Globais, chattr, Links, fuser, strace & rsync',
    cls: '',
    pre: `# Atalhos de Shell (Memória Muscular)
Ctrl+C (mata) | Ctrl+Z + bg + disown (pausa→bg) | Ctrl+R (busca histórico) | !! (repete)
Ctrl+A / Ctrl+E (início/fim da linha) | Ctrl+U (apaga antes) | Ctrl+W (apaga palavra)

# Atributos, SUID, Links, ISO & Debug
lsattr /etc/resolv.conf && chattr -i /etc/resolv.conf   # destrava arquivo imutável!
chattr +a /var/log/audit.log                            # append-only
find / -perm -4000 2>/dev/null && chmod 1777 /mnt/tmp   # SUID e Sticky Bit
ln orig hard | ln -s orig sym | ls -li                  # mesmo inode vs inode próprio
mount -o loop rhel10.iso /mnt/iso && fuser -km /mnt/iso && umount /mnt/iso
kill -1 <PID> (SIGHUP reload) | strace -e openat <bin> | apropos <termo>
sed '/ *#/d; /^$/d' conf | tee clean.conf               # limpa comentários + grava
rsync -avz -e ssh --delete /src/ user@host:/dst/        # sync incremental SSH
echo "/opt/job.sh" | at now + 5 min && atq              # tarefa única (atd)
pwck -r && grpck -r && passwd -l usuario                # auditoria e bloqueio`,
  },
];

/* =====================================================================
   BIBLIOTECA BUSCÁVEL DE COMANDOS RHEL 10 (GUIA 500 COMANDOS ADAPTADO)
   ===================================================================== */
window.PG2.COMMAND_LIBRARY = [
  // Sistema & Hardware
  { cat: 'Sistema & HW', cmd: 'cat /etc/redhat-release', desc: 'Exibe a versão exata do Red Hat Enterprise Linux.' },
  { cat: 'Sistema & HW', cmd: 'uname -a / uname -r / arch', desc: 'Mostra kernel, hostname e arquitetura (x86_64).' },
  { cat: 'Sistema & HW', cmd: 'dmidecode -q', desc: 'Inventário de hardware (BIOS, placa-mãe, CPU, RAM).' },
  { cat: 'Sistema & HW', cmd: 'lspci -tv / lsusb -tv', desc: 'Lista barramentos e dispositivos PCI e USB em árvore.' },
  { cat: 'Sistema & HW', cmd: 'cat /proc/cpuinfo / /proc/meminfo', desc: 'Telemetria viva da CPU e memória exposta pelo kernel.' },
  { cat: 'Sistema & HW', cmd: 'cat /proc/interrupts / /proc/mounts / /proc/swaps', desc: 'Interrupções, sistemas montados e swaps ativas no kernel.' },
  { cat: 'Sistema & HW', cmd: 'lsmod / modprobe <mod>', desc: 'Lista ou carrega módulos do kernel com dependências.' },
  { cat: 'Sistema & HW', cmd: 'last reboot / uptime / w', desc: 'Histórico de reboots, tempo ligado, Load Average e usuários online.' },
  { cat: 'Sistema & HW', cmd: 'date / cal / whoami', desc: 'Data/hora do sistema, calendário e usuário atual.' },
  { cat: 'Sistema & HW', cmd: 'smartctl -i /dev/sda && smartctl -A /dev/sda', desc: 'Verifica suporte e atributos de saúde S.M.A.R.T. do disco.' },
  { cat: 'Sistema & HW', cmd: 'shutdown -r +30 "msg" / shutdown -c', desc: 'Agenda reinicialização com aviso / cancela desligamento agendado.' },
  // Arquivos & Busca
  { cat: 'Arquivos & Busca', cmd: 'pwd / cd - / cd ~user', desc: 'Caminho atual, volta ao diretório anterior ou home de usuário.' },
  { cat: 'Arquivos & Busca', cmd: 'ls -al / ls -lSr / ls -li', desc: 'Lista ocultos, ordena por tamanho crescente ou exibe número de inode.' },
  { cat: 'Arquivos & Busca', cmd: 'tree /opt/app', desc: 'Exibe estrutura de pastas e arquivos em árvore visual.' },
  { cat: 'Arquivos & Busca', cmd: 'mkdir -p a/b/c / cp -a orig dst / mv a b', desc: 'Cria árvore de pastas, cópia preservando tudo, move/renomeia.' },
  { cat: 'Arquivos & Busca', cmd: 'ln orig hard / ln -s orig sym', desc: 'Cria hard link (mesmo inode) ou link simbólico (inode próprio).' },
  { cat: 'Arquivos & Busca', cmd: 'file <arq> / stat <arq>', desc: 'Mostra tipo real (ELF/ASCII/CRLF) e metadados completos/inode.' },
  { cat: 'Arquivos & Busca', cmd: 'which <cmd> / whereis <cmd> / locate <arq>', desc: 'Localiza executável no PATH, man pages ou busca rápida no banco.' },
  { cat: 'Arquivos & Busca', cmd: 'find /var/log -type f -mtime -10', desc: 'Encontra arquivos modificados nos últimos 10 dias (-atime para acesso).' },
  { cat: 'Arquivos & Busca', cmd: 'find / -xdev -name "*.rpm"', desc: 'Busca sem cruzar outros filesystems/mounts NFS.' },
  { cat: 'Arquivos & Busca', cmd: 'find /usr/bin -size +30k -size -50k -type f', desc: 'Encontra arquivos por faixa de tamanho.' },
  // Texto, Logs & Encoding
  { cat: 'Texto & Logs', cmd: 'cat / tac / head -n 20 / tail -f /var/log/messages', desc: 'Lê arquivo, inverte linhas, início ou acompanha log ao vivo.' },
  { cat: 'Texto & Logs', cmd: 'grep -R "ERROR" /var/log/ / grep "^Dec" arq', desc: 'Busca recursiva de texto ou por início de linha (regex).' },
  { cat: 'Texto & Logs', cmd: "sed '/ *#/d; /^$/d' conf | tee clean.conf", desc: 'Remove comentários e linhas vazias gravando cópia com tee.' },
  { cat: 'Texto & Logs', cmd: "sed -n '/ERROR/p' arq / sed -e '1d' arq", desc: 'Imprime só linhas que casam ou remove a 1ª linha.' },
  { cat: 'Texto & Logs', cmd: 'dos2unix script.sh / unix2dos arq.txt', desc: 'Corrige quebra de linha CRLF do Windows (^M) para LF Unix.' },
  { cat: 'Texto & Logs', cmd: 'iconv -f ISO-8859-1 -t UTF-8 in.csv > out.csv', desc: 'Converte codificação de caracteres (acentos em CSV/logs).' },
  { cat: 'Texto & Logs', cmd: 'cmd > out.log 2>&1 / cmd > out.log 2> err.log', desc: 'Redireciona stdout+stderr juntos ou em arquivos separados.' },
  // Compactação & Backup
  { cat: 'Backup & Tar', cmd: 'tar -czvf bkp.tar.gz dir / tar -cjvf bkp.tar.bz2 dir', desc: 'Empacota e compacta com gzip ou bzip2 (-cJvf para xz).' },
  { cat: 'Backup & Tar', cmd: 'tar -tf bkp.tar.gz / tar -xvf bkp.tar.gz -C /tmp', desc: 'Lista conteúdo sem extrair ou extrai em diretório específico.' },
  { cat: 'Backup & Tar', cmd: 'gzip -9 arq / gunzip arq.gz / bzip2 / bunzip2', desc: 'Comprime (nível máximo) ou descompacta arquivos avulsos.' },
  { cat: 'Backup & Tar', cmd: 'zip -r app.zip /opt/app / unzip app.zip', desc: 'Compactação .zip interoperável entre Linux e Windows.' },
  { cat: 'Backup & Tar', cmd: 'rsync -avz -e ssh --delete /src/ user@host:/dst/', desc: 'Sincronização incremental segura via SSH (teste antes com -n).' },
  { cat: 'Backup & Tar', cmd: 'dd if=/dev/sda of=/tmp/mbr.bak bs=512 count=1', desc: 'Cópia binária de baixo nível (if=origem, of=destino!).' },
  { cat: 'Backup & Tar', cmd: 'md5sum arq / sha256sum arq', desc: 'Gera hash criptográfico para validar integridade de arquivos.' },
  // Storage, LVM & Disco
  { cat: 'Storage & LVM', cmd: 'df -h / df -i / du -sk * | sort -rn', desc: 'Uso de disco, uso de inodes e maiores pastas ordenadas.' },
  { cat: 'Storage & LVM', cmd: 'lsblk / fdisk /dev/sdb / partprobe /dev/sdb', desc: 'Lista blocos, particiona GPT e atualiza tabela no kernel.' },
  { cat: 'Storage & LVM', cmd: 'blkid / mkswap / swapon -a / mount -a', desc: 'Obtém UUID, cria swap e valida montagens do /etc/fstab.' },
  { cat: 'Storage & LVM', cmd: 'pvcreate / vgcreate -s 16M / lvcreate -l 60', desc: 'Fluxo LVM completo com tamanho de Physical Extent.' },
  { cat: 'Storage & LVM', cmd: 'lvresize -L 300M -r /dev/vg0/vo', desc: 'Expande LV e filesystem (ext4/XFS) online em um comando.' },
  { cat: 'Storage & LVM', cmd: 'lvcreate -L 5G -s -n snap / lvs / lvremove', desc: 'Cria, monitora Data% e remove Snapshot LVM (COW).' },
  { cat: 'Storage & LVM', cmd: 'mount -o loop rhel10.iso /mnt/iso', desc: 'Monta imagem ISO em modo loopback somente leitura.' },
  { cat: 'Storage & LVM', cmd: 'fuser -vm /mnt/iso && fuser -km /mnt/iso', desc: 'Identifica e encerra processos travando um umount ocupado.' },
  { cat: 'Storage & LVM', cmd: 'lsof +L1 && truncate -s 0 server.log', desc: 'Flagra arquivo deletado aberto e zera log sem reiniciar JVM.' },
  // RPM & DNF (RHEL 10)
  { cat: 'RPM & DNF', cmd: 'dnf repolist / dnf install -y <pkg> / dnf clean all', desc: 'Gerencia repositórios BaseOS/AppStream e instala pacotes RHEL 10.' },
  { cat: 'RPM & DNF', cmd: 'dnf provides */semanage', desc: 'Descobre qual pacote RPM fornece um comando ou arquivo.' },
  { cat: 'RPM & DNF', cmd: 'rpm -qa | grep httpd / rpm -qi httpd', desc: 'Lista pacotes instalados e exibe metadados detalhados.' },
  { cat: 'RPM & DNF', cmd: 'rpm -qc httpd / rpm -ql httpd / rpm -qf <arq>', desc: 'Lista só configs, todos os arquivos ou dono de um arquivo.' },
  { cat: 'RPM & DNF', cmd: 'rpm -V httpd / rpm -q --changelog httpd', desc: 'Audita integridade de arquivos e histórico de patches/CVEs.' },
  { cat: 'RPM & DNF', cmd: "rpm -qa --qf '%10{SIZE}\\t%{NAME}\\n' | sort -k1,1n", desc: 'Lista pacotes RPM instalados ordenados por tamanho.' },
  // Usuários, Permissões & Atributos
  { cat: 'Users & Perms', cmd: 'useradd -u 2345 -G grp -s /sbin/nologin u / userdel -r u', desc: 'Cria usuário com UID/grupo/shell ou remove com home.' },
  { cat: 'Users & Perms', cmd: 'usermod -G grp u / groupmod -n novo antigo / newgrp', desc: 'Altera usuário, renomeia grupo ou troca grupo ativo na sessão.' },
  { cat: 'Users & Perms', cmd: 'passwd -l u / passwd -u u / chage -M 30 u', desc: 'Bloqueia/desbloqueia conta e define política de expiração.' },
  { cat: 'Users & Perms', cmd: 'pwck -r / grpck -r / chsh -l', desc: 'Audita integridade de /etc/passwd e /etc/group e lista shells.' },
  { cat: 'Users & Perms', cmd: 'chown -R user:grp dir / chmod 2770 / chmod 1777', desc: 'Altera dono/grupo recursivo, aplica SGID (2) ou Sticky Bit (1).' },
  { cat: 'Users & Perms', cmd: 'find / -perm -4000 2>/dev/null', desc: 'Audita binários com bit SUID ativo no sistema.' },
  { cat: 'Users & Perms', cmd: 'lsattr <arq> / chattr +i / chattr -i / chattr +a', desc: 'Inspeciona e gerencia atributos imutável (+i) e append-only (+a).' },
  { cat: 'Users & Perms', cmd: 'setfacl -m u:user:rw arq / getfacl arq', desc: 'Define e inspeciona permissões granulares via ACL.' },
  // Rede, DNS, SSH & Segurança
  { cat: 'Rede & SSH', cmd: 'nmcli con mod / nmcli con up / hostnamectl', desc: 'Configura IP estático, gateway, DNS e hostname persistentes.' },
  { cat: 'Rede & SSH', cmd: 'ip a / ip link show / ip route / cat /proc/net/dev', desc: 'Interfaces, link UP/DOWN, tabela de rotas e contadores de pacotes.' },
  { cat: 'Rede & SSH', cmd: 'ss -tulnp', desc: 'Substituto moderno do netstat: portas TCP/UDP ouvindo + PIDs.' },
  { cat: 'Rede & SSH', cmd: 'dig host / dig -x IP / nslookup / host / whois', desc: 'Consultas DNS diretas, reversas (PTR) e registro de domínio.' },
  { cat: 'Rede & SSH', cmd: 'ethtool eth0 / tcpdump -i eth0 tcp port 80', desc: 'Velocidade/duplex da NIC e captura de pacotes ao vivo.' },
  { cat: 'Rede & SSH', cmd: 'echo 1 > /proc/sys/net/ipv4/ip_forward', desc: 'Ativa encaminhamento de pacotes IPv4 no kernel.' },
  { cat: 'Rede & SSH', cmd: 'wget -c <URL> / smbclient -L //host', desc: 'Retoma download interrompido e lista compartilhamentos Samba.' },
  { cat: 'Rede & SSH', cmd: 'ssh-keygen -t ed25519 && ssh-copy-id user@host', desc: 'Gera chave SSH e configura login sem senha no host remoto.' },
  { cat: 'Rede & SSH', cmd: 'gpg -c arq / gpg -d arq.gpg', desc: 'Criptografa e descriptografa arquivos com senha simétrica.' },
  { cat: 'Rede & SSH', cmd: 'semanage port -a -t http_port_t -p tcp 82 && restorecon -Rv', desc: 'Libera porta no SELinux e restaura contextos mantendo Enforcing.' },
  { cat: 'Rede & SSH', cmd: 'firewall-cmd --permanent --add-port=82/tcp && firewall-cmd --reload', desc: 'Libera porta permanentemente no firewalld do RHEL 10.' },
  // Processos, Performance, JBoss & Debug
  { cat: 'Perf & Debug', cmd: 'nproc / vmstat 1 5 / iostat -xz 1 / pidstat 1', desc: 'Triage de 30s para diferenciar gargalo de CPU (R) vs I/O (D).' },
  { cat: 'Perf & Debug', cmd: 'pstree -p / ps -e -o pid,ppid,stat,args --forest', desc: 'Visualiza árvore hierárquica de processos pai → filhos.' },
  { cat: 'Perf & Debug', cmd: 'kill -1 <PID> / kill -15 <PID> / kill -9 <PID>', desc: 'SIGHUP (reload sem queda), SIGTERM (gracioso), SIGKILL (força).' },
  { cat: 'Perf & Debug', cmd: 'strace -e openat <bin> / ldd <bin>', desc: 'Rastreia syscalls falhando (ENOENT/EACCES) e bibliotecas .so.' },
  { cat: 'Perf & Debug', cmd: "watch -n1 'cat /proc/interrupts'", desc: 'Executa comando continuamente a cada 1 segundo.' },
  { cat: 'Perf & Debug', cmd: 'dmesg -T | grep -iE "oom|killed"', desc: 'Comprova se o OOM Killer do kernel matou a JVM/aplicação.' },
  { cat: 'Perf & Debug', cmd: 'jstack -l <PID> / jstat -gcutil <PID> 1000 5 / jboss-cli.sh', desc: 'Protocolo pré-restart de JBoss: 3x thread dumps, GC e CLI.' },
  { cat: 'Perf & Debug', cmd: 'tmux new -s job / nohup ./s.sh > s.log 2>&1 & / flock -n', desc: 'Sessões imunes a queda SSH e cron protegido contra empilhamento.' },
  { cat: 'Perf & Debug', cmd: 'echo "cmd" | at now + 5 min / atq / systemctl list-timers', desc: 'Agendamento pontual (atd) e timers recorrentes do systemd.' },
  { cat: 'Perf & Debug', cmd: 'apropos <termo> / whatis <cmd> / alias ll="ls -lh"', desc: 'Busca offline em man pages na prova e atalhos personalizados.' },
];
