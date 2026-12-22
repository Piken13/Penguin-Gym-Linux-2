/* =====================================================================
   MAN PAGES PT-BR — REFERÊNCIA RÁPIDA (RHCSA V10 + PRODUÇÃO)
   ===================================================================== */
window.PG2 = window.PG2 || {};

window.PG2.MAN_PAGES = {
  fdisk: `FDISK(8) — Manipulador de tabela de partições (GPT / MBR)
FLUXO RHCSA:
  fdisk /dev/sdb
    g        -> cria tabela GPT (use APENAS em disco vazio)
    n        -> nova partição (+756M, +1000M...)
    t        -> muda tipo da partição:
                GPT: 19 = Linux swap | 44 = Linux LVM | 20 = Linux filesystem
                MBR: 82 = Linux swap | 8e = Linux LVM | 83 = Linux
    w        -> grava e sai
REGRA DE OURO: sempre rode 'partprobe /dev/sdX' logo após sair do fdisk!`,

  partprobe: `PARTPROBE(8) — Informa ao kernel mudanças na tabela de partições
USO:
  partprobe /dev/sdb
  partprobe /dev/sdc
POR QUÊ: sem partprobe, /dev/sdb1 pode não existir no kernel até o reboot.`,

  blkid: `BLKID(8) — Exibe UUID e tipo de sistema de arquivos de blocos
USO:
  blkid /dev/sdb1
  blkid /dev/qagroup/qa
REGRA RHCSA: use SEMPRE UUID=<valor> no /etc/fstab (nunca /dev/sdX1).`,

  mkswap: `MKSWAP(8) & SWAPON(8) — Configurar área de swap persistente
USO:
  mkswap /dev/sdb1
  blkid /dev/sdb1
  # /etc/fstab -> UUID=<uuid>  none  swap  defaults  0 0
  systemctl daemon-reload
  swapon -a
  swapon --show && free -h`,

  lvcreate: `LVCREATE(8) — Cria Volumes Lógicos (LV) e Snapshots LVM
LV POR EXTENSÕES (-l) OU TAMANHO (-L):
  vgcreate -s 16M qagroup /dev/sdc1       # PE size de 16 MiB
  lvcreate -l 60 -n qa qagroup            # 60 * 16M = 960 MiB
  lvcreate -L 960M -n qa qagroup
LVM SNAPSHOT (Copy-on-Write):
  vgs                                     # confira VFree antes!
  lvcreate -L 5G -s -n snap_app /dev/vg_app/lv_app
  lvs                                     # monitore Data% (100% = inválido!)
  lvconvert --merge /dev/vg_app/snap_app  # rollback
  lvremove /dev/vg_app/snap_app           # SEMPRE remover após validar`,

  lvresize: `LVRESIZE(8) — Redimensiona LV e Filesystem
AUMENTAR ONLINE (ext4 e XFS):
  lvresize -L 230M -r /dev/vg0/vo         # tamanho final exato
  lvresize -L +400M -r /dev/vg0/vo        # relativo (+400M)
  (-r chama resize2fs ou xfs_growfs automaticamente!)
REDUZIR EXT4 (OFFLINE — ORDEM OBRIGATÓRIA):
  umount /mnt/dados
  e2fsck -f /dev/vg0/dados
  resize2fs /dev/vg0/dados 220M           # 1º FS
  lvreduce -L 220M /dev/vg0/dados         # 2º LV
  mount -a
ALERTA: XFS NÃO PODE SER REDUZIDO!`,

  autofs: `AUTOFS(5) — Montagem sob demanda (NFS / Homes remotos)
MAPA INDIRETO (mais comum no RHCSA):
  1) /etc/auto.master (ou /etc/auto.master.d/rhome.autofs):
     /rhome   /etc/auto.rhome
  2) /etc/auto.rhome:
     remoteuser18  -fstype=nfs,rw,sync  serverb.lab.example.com:/rhome/remoteuser18
     (ou wildcard: * -fstype=nfs,rw,sync serverb.lab.example.com:/rhome/&)
  3) systemctl enable --now autofs && systemctl restart autofs
  4) Dispare o mount acessando: cd /rhome/remoteuser18 && mount | grep rhome`,

  lsof: `LSOF(8) — Lista arquivos abertos por processos
EMERGÊNCIA DISCO 100% FANTASMA:
  lsof +L1                # arquivos deletados (link count < 1) ainda abertos!
  lsof | grep deleted
  # Se o JBoss segura server.log deletado, o espaço não volta até fechar/reiniciar.
  # Jeito certo de zerar log em uso: truncate -s 0 server.log (ou : > server.log)
PORTAS & FDs:
  lsof -i :8080           # quem ocupa a porta 8080
  ls /proc/<PID>/fd | wc -l`,

  truncate: `TRUNCATE(1) — Zera ou ajusta tamanho de arquivo sem apagar o inode
USO EM PRODUÇÃO:
  truncate -s 0 /opt/jboss/standalone/log/server.log
  # Equivalente shell: : > /opt/jboss/standalone/log/server.log
POR QUÊ: mantém o mesmo file descriptor aberto pelo JBoss e libera disco na hora!`,

  vmstat: `VMSTAT(8) — Estatísticas de CPU, fila de execução, I/O e Swap
USO: vmstat 1 5
COLUNAS-CHAVE:
  r  -> processos esperando CPU (se > nproc, gargalo de CPU)
  b  -> processos bloqueados em uninterruptible sleep (estado D = I/O!)
  si/so -> swap in / swap out (se > 0 constante, falta RAM!)
  us/sy/id/wa -> % CPU user, kernel, idle, iowait`,

  iostat: `IOSTAT(1) — Latência e saturação de disco (pacote sysstat)
USO: iostat -xz 1
COLUNAS-CHAVE:
  await  -> latência média de I/O (ms)
  %util  -> saturação do dispositivo (próximo a 100% = disco no talo!)
  r/s, w/s -> leituras/escritas por segundo`,

  dmesg: `DMESG(1) — Buffer de mensagens do kernel
USO EM INCIDENTES:
  dmesg -T | grep -iE 'oom|killed'     # OOM Killer matou a JVM/JBoss?
  dmesg -T | grep -iE 'i/o error|nfs'  # falhas de disco ou NFS travado
  journalctl -k | grep -i killed`,

  'tuned-adm': `TUNED-ADM(8) — Perfis dinâmicos de performance do kernel
USO RHCSA:
  dnf install -y tuned && systemctl enable --now tuned
  tuned-adm recommend               # SEMPRE rode antes (ex.: virtual-guest)
  tuned-adm profile virtual-guest   # aplique o perfil recomendado
  tuned-adm active                  # valide o perfil ativo`,

  chronyc: `CHRONYC(1) — Cliente NTP (chrony)
CONFIGURAÇÃO (/etc/chrony.conf):
  # Comente a linha 'pool ...' padrão!
  server classroom.example.com iburst
ATIVAR E VALIDAR:
  systemctl enable --now chronyd && systemctl restart chronyd
  chronyc sources -v                # procure '*' ao lado do servidor!
  chronyc tracking`,

  'systemd.timer': `SYSTEMD.TIMER(5) — Agendamento recorrente nativo do systemd (FOCO V10)
1) /etc/systemd/system/log_capture.service:
   [Unit]
   Description=Capture /tmp list
   [Service]
   Type=oneshot
   ExecStart=/usr/local/bin/log_capture
   (SEM seção [Install]!)

2) /etc/systemd/system/log_capture.timer:
   [Unit]
   Description=Run every 1 minute
   [Timer]
   OnBootSec=1min
   OnUnitActiveSec=1min
   Unit=log_capture.service
   [Install]
   WantedBy=timers.target

3) ATIVAR:
   systemctl daemon-reload
   systemctl enable --now log_capture.timer   # habilite o .timer, NÃO o .service!
   systemctl list-timers --all`,

  crontab: `CRONTAB(5) — Agendamento de tarefas via crond
SERVIÇO: systemctl enable --now crond  (NÃO 'cronie'!)
COMANDOS:
  crontab -e -u john       # edita cron do usuário john
  crontab -l -u john       # lista cron do usuário john
FORMATO: min hora dia-mês mês dia-sem comando
PRODUÇÃO COM LOCK ANTI-EMPILHAMENTO:
  */5 * * * * /usr/bin/flock -n /var/lock/job.lock nice -n 19 ionice -c3 /opt/scripts/job.sh >> /var/log/job.log 2>&1
NEGAR USUÁRIO: echo "natasha" >> /etc/cron.deny`,

  flock: `FLOCK(1) — Lock de arquivo para impedir execuções simultâneas
USO NO CRON:
  /usr/bin/flock -n /var/lock/etl.lock /opt/scripts/etl.sh
FLAGS:
  -n (--nonblock) -> se já houver uma instância rodando, sai imediatamente sem empilhar!`,

  tmux: `TMUX(1) — Multiplexador de terminal resistente à queda de SSH
ESSENCIAIS DE PRODUÇÃO:
  tmux new -s migracao     # cria sessão nomeada
  Ctrl+B depois D          # desanexa (script continua rodando!)
  tmux ls                  # lista sessões ativas
  tmux attach -t migracao  # reconecta vendo toda a saída`,

  nohup: `NOHUP(1) — Executa comando imune a SIGHUP (desconexão SSH)
USO:
  nohup /opt/scripts/carga.sh > /var/log/carga.log 2>&1 &
SE JÁ RODOU SEM NOHUP:
  Ctrl+Z -> bg -> disown -h %1`,

  semanage: `SEMANAGE(8) — Políticas persistentes do SELinux (policycoreutils-python-utils)
LIBERAR PORTA NÃO-PADRÃO:
  semanage port -l | grep http_port_t
  semanage port -a -t http_port_t -p tcp 82
CONTEXTO DE DIRETÓRIO PERSISTENTE:
  semanage fcontext -a -t httpd_sys_content_t "/web(/.*)?"
  restorecon -Rv /web
REGRA: NUNCA use setenforce 0!`,

  restorecon: `RESTORECON(8) — Restaura contextos SELinux padrão dos arquivos
USO:
  restorecon -Rv /var/www/html/
POR QUÊ: corrige arquivos copiados/movidos com contexto errado (ex: admin_home_t -> httpd_sys_content_t).`,

  'firewall-cmd': `FIREWALL-CMD(1) — Gerenciamento do firewalld
USO PERSISTENTE:
  firewall-cmd --permanent --add-port=82/tcp
  firewall-cmd --permanent --add-service=http
  firewall-cmd --reload
  firewall-cmd --list-all`,

  'jboss-cli': `JBOSS-CLI.SH — Console administrativo do JBoss EAP / WildFly
USO:
  /opt/jboss/bin/jboss-cli.sh --connect --command=":read-attribute(name=server-state)"
  /opt/jboss/bin/jboss-cli.sh --connect --command="/subsystem=datasources/data-source=VendasDS:test-connection-in-pool"
  /opt/jboss/bin/jboss-cli.sh --connect --command=":reload"
  /opt/jboss/bin/jboss-cli.sh --connect --command=":shutdown"
DEPLOY MARKERS (standalone/deployments/):
  .dodeploy | .deployed | .failed (leia o erro dentro!) | .undeployed`,

  jstack: `JSTACK(1) / JCMD(1) — Thread Dumps da JVM (JBoss travado)
PROTOCOLO PRÉ-RESTART:
  Tire 3 thread dumps espaçados por 5–10s ANTES de reiniciar!
  jstack -l <PID> > /tmp/td1.txt
  jcmd <PID> Thread.print > /tmp/td2.txt
  kill -3 <PID>    # despeja thread dump no stdout/console log
PROCURAR POR: BLOCKED, WAITING, deadlock, pool de conexão esgotado.`,

  jstat: `JSTAT(1) — Monitoramento de Garbage Collection da JVM
USO:
  jstat -gcutil <PID> 1000 5
COLUNAS CRÍTICAS:
  O (Old Gen %) -> travado em 99-100% indica pressão severa/memory leak!
  FGC / FGCT    -> Full GCs disparando continuamente = GC Thrashing (app congelando).`,

  flatpak: `FLATPAK(1) — Gerenciador de apps sandboxed (NOVO NO RHCSA V10!)
ERRO #1 DA PROVA: rodar como root instala --system e ZERA a questão!
FLUXO CERTO (--user):
  1) Como root: dnf install -y flatpak
  2) Trocar de usuário: su - student
  3) Como student:
     flatpak remote-add --user --if-not-exists flatdb <URL>
     flatpak install --user -y flatdb com.vscodium.codium
     flatpak list --user`,

  nmcli: `NMCLI(1) — Configuração persistente de rede (NetworkManager)
USO:
  hostnamectl set-hostname node1.lab.example.com
  nmcli con mod "eth0" ipv4.method manual ipv4.addresses 10.129.203.120/24 ipv4.gateway 10.129.203.112 ipv4.dns 10.129.203.112 ipv4.dns-search lab.example.com connection.autoconnect yes
  nmcli con up "eth0"
VERIFICAR: ip a && ip route && cat /etc/resolv.conf`,

  useradd: `USERADD(8) — Criação de usuários com precisão
FLAGS CRÍTICAS:
  -u 2345           -> UID específico
  -g grupo          -> grupo PRIMÁRIO
  -G sysmgrs        -> grupo SUPLEMENTAR (mais comum na prova!)
  -s /sbin/nologin  -> sem shell interativo
  -M                -> sem diretório home
SENHA NÃO-INTERATIVA:
  echo "compedel@314" | passwd --stdin john`,

  visudo: `VISUDO(8) — Validação segura de regras sudo
BOA PRÁTICA: crie arquivo em /etc/sudoers.d/ em vez de editar /etc/sudoers!
  echo '%sysmgrs ALL=(ALL) NOPASSWD: ALL' > /etc/sudoers.d/sysmgrs
  chmod 440 /etc/sudoers.d/sysmgrs
  visudo -c
  sudo -l -U john`,

  setfacl: `SETFACL(1) / GETFACL(1) — Listas de Controle de Acesso (ACLs)
USO:
  setfacl -m u:mary:rw /var/tmp/fstab
  setfacl -m u:alice:rx /var/tmp/fstab
  setfacl -m u:harry:--- /var/tmp/fstab    # nega tudo
  getfacl /var/tmp/fstab`,

  chage: `CHAGE(1) — Política de expiração de senhas
USO:
  chage -M 30 -m 2 -W 7 john
  -M -> dias máximos até expirar
  -m -> dias mínimos entre trocas
  -W -> dias de aviso prévio
  chage -l john`,

  openssl: `OPENSSL(1) / KEYTOOL(1) — Diagnóstico de certificados TLS/SSL
CHEQUE REMOTO DE VALIDADE:
  openssl s_client -connect api.empresa.local:443 -servername api.empresa.local </dev/null 2>/dev/null | openssl x509 -noout -dates
JAVA KEYSTORE / TRUSTSTORE:
  keytool -list -v -keystore /opt/jboss/standalone/configuration/application.keystore`,

  find: `FIND(1) — Busca e ação em arquivos
POR USUÁRIO:
  find / -user harry -exec cp -rpvf {} /root/harry-files/ \\; 2>/dev/null
POR TAMANHO (30k < tam < 50k em /usr/bin):
  find /usr/bin -size +30k -size -50k -type f -exec cp -pf {} /root/findfiles/ \\; 2>/dev/null
UNIDADES: c (bytes) | k (KB) | M (MB) | G (GB) | +N (maior) | -N (menor)`,

  tar: `TAR(1) — Arquivamento e compactação
GZIP (.tar.gz):  tar -czvf /root/backup.tar.gz /usr/local
BZIP2 (.tar.bz2): tar -cjvf /root/backup.tar.bz2 /usr/local
XZ (.tar.xz):    tar -cJvf /root/backup.tar.xz /usr/local
TESTAR CONTEÚDO: tar -tzf /root/backup.tar.gz | head`,

  rpm: `RPM(8) — Gerenciador de pacotes nativo do Red Hat (RHEL 10)
CONSULTAS E AUDITORIA (MEMORIZE PARA RHCSA!):
  rpm -qa | grep httpd             # lista pacotes instalados
  rpm -qi httpd                    # informações detalhadas do pacote
  rpm -ql httpd                    # todos os arquivos instalados pelo pacote
  rpm -qc httpd                    # APENAS arquivos de configuração do pacote
  rpm -qf /etc/httpd/conf/httpd.conf  # descobre QUAL pacote é dono deste arquivo!
  rpm -V httpd                     # verifica integridade (S=size, 5=hash, M=mode)
INSTALAÇÃO LOCAL:
  rpm -ivh pacote.rpm | rpm -Uvh pacote.rpm | rpm -e pacote`,

  dnf: `DNF(8) — Gerenciador de pacotes e repositórios do RHEL 10 (substitui yum)
COMANDOS DE PROVA E PLANTÃO:
  dnf repolist                     # confirma BaseOS e AppStream ativos
  dnf provides */semanage          # descobre qual pacote fornece um comando/arquivo!
  dnf search <termo>               # busca por nome e descrição
  dnf install -y <pacote>          # instala resolvendo dependências
  dnf list installed               # lista pacotes instalados
  dnf clean all                    # limpa cache local
ALERTA RHEL: NUNCA use apt/apt-get/dpkg no Red Hat — só dnf e rpm!`,

  chattr: `CHATTR(1) / LSATTR(1) — Atributos estendidos de arquivos (ext4/XFS)
ATRIBUTOS CRÍTICOS:
  lsattr /etc/resolv.conf          # mostra atributos ocultos (ex: ----i---------)
  chattr +i /etc/resolv.conf       # IMUTÁVEL: nem o ROOT consegue editar ou apagar!
  chattr -i /etc/resolv.conf       # remove trava imutável
  chattr +a /var/log/audit.log     # APPEND-ONLY: só permite acrescentar (>>), nunca apagar
PRODUÇÃO: quando 'rm -f' falha como root com 'Operation not permitted', rode lsattr!`,

  ln: `LN(1) — Criação de Hard Links e Links Simbólicos (Symlinks)
DIFERENÇA DE PROVA:
  ln origem destino                # HARD LINK: compartilha o MESMO número de inode!
                                   #   - sobrevive se apagar o nome original
                                   #   - não cruza partições e não funciona em diretórios
  ln -s /caminho/origem destino    # SYMLINK (soft): tem inode PRÓPRIO, aponta p/ o caminho
                                   #   - cruza filesystems e aceita diretórios
                                   #   - quebra se a origem for removida/movida
VERIFICAR INODES: ls -li`,

  fuser: `FUSER(1) — Identifica e encerra processos travando arquivo ou ponto de montagem
QUANDO umount FALHA COM "target is busy":
  fuser -vm /mnt/iso               # lista PID, usuário e acesso (c=cwd, f=arquivo aberto)
  fuser -km /mnt/iso               # envia SIGKILL aos processos segurando /mnt/iso
  umount /mnt/iso                  # agora desmonta limpo!
ISO LOOPBACK NO RHEL:
  mount -o loop /root/rhel10.iso /mnt/iso`,

  strace: `STRACE(1) — Rastreia chamadas de sistema (syscalls) de um processo
DIAGNÓSTICO DE SÊNIOR:
  strace -e openat /opt/app/bin/worker    # vê exatamente qual arquivo/config está falhando (ENOENT/EACCES)
  strace -p <PID>                         # anexa a processo já em execução
  strace -c <comando>                     # resumo de tempo por syscall
ÚTIL QUANDO: o binário cai sem log claro ou acusa erro genérico de permissão/biblioteca.`,

  pstree: `PSTREE(1) — Árvore hierárquica de processos (pai -> filhos)
USO:
  pstree -p                        # exibe árvore completa com PIDs
  ps -e -o pid,ppid,stat,args --forest
SINAIS ESSENCIAIS (kill):
  kill -1 <PID>  (SIGHUP)          # recarrega configuração SEM derrubar o serviço
  kill -15 <PID> (SIGTERM)         # encerramento gracioso (padrão do kill)
  kill -9 <PID>  (SIGKILL)         # força bruta (último recurso; sem cleanup!)`,

  rsync: `RSYNC(1) — Sincronização incremental eficiente (local ou via SSH)
FLAGS DE OURO:
  rsync -avz /opt/app/ /backup/app/
  rsync -avz -e ssh --delete /opt/app/ backup@node2:/srv/backup/app/
  -a -> archive (preserva permissões, dono, grupo, timestamps, links, recursivo)
  -v -> verbose | -z -> comprime na rede | --delete -> espelha remoções
  -n (--dry-run) -> SEMPRE simule antes de usar --delete em produção!`,

  sed: `SED(1) — Editor de fluxo para filtrar e transformar texto/configs
COMANDOS CLÁSSICOS DE SYSADMIN:
  sed '/ *#/d; /^$/d' /etc/httpd/conf/httpd.conf   # limpa comentários e linhas vazias!
  sed -i 's/Listen 80/Listen 82/g' /etc/httpd/conf/httpd.conf
  sed -n '10,20p' arquivo.log                      # imprime só linhas 10 a 20
COMBINE COM TEE:
  sed '/ *#/d; /^$/d' /etc/chrony.conf | tee /tmp/chrony_clean.conf`,

  at: `AT(1) — Agendamento de execução ÚNICA (one-shot via atd)
QUANDO USAR: manutenção pontual hoje à noite (cron é para recorrência!).
USO:
  systemctl enable --now atd
  echo "/opt/scripts/limpeza.sh" | at now + 5 min
  echo "/sbin/reboot" | at 03:00
  atq                              # lista jobs agendados
  atrm <job_id>                    # cancela job agendado`,

  lsmod: `LSMOD(8) / MODPROBE(8) — Módulos do Kernel Linux (RHEL 10)
INSPEÇÃO DE KERNEL & HARDWARE:
  uname -a && cat /etc/redhat-release
  lsmod                            # lista módulos carregados no kernel
  modprobe xfs                     # carrega módulo resolvendo dependências
  lspci -tv / lsusb -tv            # dispositivos PCI e USB
  ldd /usr/bin/ssh                 # bibliotecas compartilhadas (.so) de um binário
  last reboot                      # histórico de inicializações do servidor`,

  pwck: `PWCK(8) / GRPCK(8) — Auditoria de integridade de contas e senhas
COMANDOS DE AUDITORIA:
  pwck -r                          # verifica /etc/passwd e /etc/shadow (read-only)
  grpck -r                         # verifica /etc/group e /etc/gshadow
  passwd -l usuario                # bloqueia (lock) login por senha
  passwd -u usuario                # desbloqueia (unlock) conta
  chsh -l                          # lista shells válidos (/etc/shells)`,

  file: `FILE(1) / WHICH(1) / WHEREIS(1) — Identificar tipo de arquivo e localizar binários
USO DIÁRIO:
  file /usr/bin/ssh                # tipo real (ELF 64-bit, script ASCII, CRLF, gzip...)
  which ssh                        # caminho exato do executável no $PATH
  whereis httpd                    # binário, código-fonte e man pages
  locate *.conf                    # busca instantânea no banco (atualize com updatedb)
  tree /opt/app                    # estrutura visual em árvore`,

  dos2unix: `DOS2UNIX(1) / ICONV(1) — Corrigir quebras de linha CRLF e encoding
CLÁSSICO DE PRODUÇÃO (script editado no Windows dá erro ^M / bad interpreter!):
  dos2unix /opt/scripts/deploy.sh  # remove \r (CRLF -> LF Unix)
  unix2dos arquivo.txt             # converte LF -> CRLF
CONVERSÃO DE ENCODING (acentos quebrados em CSV):
  iconv -l                         # lista codificações suportadas
  iconv -f ISO-8859-1 -t UTF-8 entrada.csv > saida_utf8.csv`,

  dd: `DD(1) — Cópia e conversão de baixo nível (blocos, imagens e discos)
USO SEGURO (CUIDADO COM if= vs of=!):
  dd if=/dev/sda of=/tmp/mbr.bak bs=512 count=1    # backup dos primeiros 512 bytes (MBR)
  dd if=/dev/zero of=/swapfile bs=1M count=1024    # cria arquivo de 1 GiB zerado
  md5sum /tmp/mbr.bak                              # valida integridade por hash
REGRA DE OURO: if=Input File (origem), of=Output File (destino). Inverter destrói o disco!`,

  shutdown: `SHUTDOWN(8) — Desligamento e reinicialização programada com aviso
USO EM PRODUÇÃO:
  shutdown -r +30 "Manutencao programada"   # agenda reboot em 30 min e avisa logados
  shutdown -h now                           # desliga imediatamente
  shutdown -c                               # CANCELA desligamento/reboot agendado!`,

  ss: `SS(8) — Socket Statistics (substituto moderno do netstat no RHEL 9/10)
USO DE PLANTÃO:
  ss -tulnp                        # apenas sockets TCP/UDP em LISTEN + PID/processo
  ss -putona                       # mnemônico completo: -p (PID) -u (UDP) -t (TCP) -o (timers) -n (numérico) -a (todos LISTEN+ESTAB)
  ss -t state established          # apenas conexões TCP estabelecidas
  ip link show                     # status das interfaces de rede (UP/DOWN)
  cat /proc/net/dev                # contadores de bytes, pacotes e erros por NIC`,

  dig: `DIG(1) / NSLOOKUP(1) / HOST(1) — Diagnóstico de DNS
USO DE PLANTÃO:
  dig empresa.local                # consulta registro A + tempo de resposta + servidor DNS
  dig -x 10.129.203.120            # consulta DNS reverso (PTR)
  nslookup empresa.local           # resolução direta/reversa rápida
  host empresa.local               # saída enxuta direta
  whois empresa.local              # registro/dono do domínio`,

  tcpdump: `TCPDUMP(8) — Captura e inspeção de pacotes de rede ao vivo
USO DE PLANTÃO:
  tcpdump -i eth0 tcp port 80      # captura tráfego HTTP na interface eth0
  tcpdump -nn -i any port 8080 -c 50   # sem resolver DNS, 50 pacotes
  ethtool ens192                   # velocidade (1000Mb/s), duplex e link detectado (use ip link para ver o nome real)`,

  wget: `WGET(1) / SMBCLIENT(1) — Downloads resilientes e compartilhamentos Windows
USO:
  wget -c https://servidor/patch.rpm     # -c retoma download interrompido
  curl -C - -O https://servidor/patch.rpm # retoma com curl
  smbclient -L //fileserver.local        # lista compartilhamentos SMB/Samba`,

  gpg: `GPG(1) — Criptografia de arquivos com GNU Privacy Guard
USO RÁPIDO (SIMÉTRICO):
  gpg -c /tmp/credenciais.txt            # gera /tmp/credenciais.txt.gpg (pede senha interativamente)
  gpg -d /tmp/credenciais.txt.gpg        # descriptografa sem expor senha no histórico do shell`,

  smartctl: `SMARTCTL(8) / DMIDECODE(8) — Saúde de disco (S.M.A.R.T.) e inventário de hardware
USO:
  smartctl -i /dev/sda             # verifica modelo e se SMART está habilitado
  smartctl -A /dev/sda             # atributos de saúde (interpretar tendência, não 1 número isolado)
  dmidecode -q                     # inventário BIOS, placa-mãe, CPU e pentes de RAM
  lspci                            # dispositivos PCI/NVMe/NIC`,

  man: `MAN(1) — Manual de referência do sistema (RHEL 10)
USO:
  man <comando>        # abre manual completo (tecle /termo para buscar, q para sair)
  man 5 fstab          # seção 5 = formatos de arquivo de configuração
  man -k <palavra>     # equivalente a apropos`,

  apropos: `APROPOS(1) / WHATIS(1) — Busca por palavra-chave nas páginas man
USO:
  apropos selinux      # lista páginas man relacionadas a selinux
  whatis systemctl     # descrição em 1 linha do comando`,

  info: `INFO(1) — Documentação GNU Info e /usr/share/doc
USO:
  info coreutils       # documentação estruturada em nós (alternativa ao man)
  ls /usr/share/doc/   # exemplos de configuração e READMEs oficiais dos pacotes`,

  bash: `BASH(1) — Shell GNU Bourne-Again (REDIRECTION, CONDICIONAIS E LAÇOS)
REDIRECIONAMENTO (A ORDEM IMPORTA!):
  cmd > out.txt        # sobrescreve stdout
  cmd >> out.txt       # acrescenta stdout
  cmd 2> err.txt       # envia apenas stderr
  cmd > tudo.log 2>&1  # redireciona stdout primeiro e depois junta stderr ao stdout
  cmd | tee log.txt    # mostra na tela E grava em arquivo
SCRIPTS DEFENSIVOS:
  set -euo pipefail    # sai em erro, variável indefinida ou falha em pipe`,

  tee: `TEE(1) — Lê da entrada padrão e grava na saída padrão E em arquivos
USO:
  dmesg | tee /tmp/boot.log      # grava sobrescrevendo e exibe na tela
  echo "linha" | tee -a /tmp/f   # -a acrescenta (append) sem apagar o arquivo`,

  vim: `VIM(1) — Editor de texto modal (Normal / Insert / Command-line)
ATALHOS ESSENCIAIS:
  i / a / o    entra no modo INSERT
  Esc          volta para o modo NORMAL
  /texto       busca para frente (n = próximo)
  dd           apaga a linha inteira (yy copia, p cola, u desfaz)
  :wq          salva e sai
  :q!          sai SEM salvar (aborta alterações)`,

  grep: `GREP(1) — Filtra linhas que casam com padrões e expressões regulares
USO:
  grep -in "error" /var/log/messages     # -i ignora maiúsculas, -n mostra linha
  grep -v "^#" /etc/chrony.conf          # -v inverte (exclui linhas que começam com #)
  grep -E "^(ERROR|FATAL)" app.log       # -E regex estendida
  grep -R "Listen" /etc/httpd/           # busca recursiva em diretório`,

  less: `LESS(1) / TAIL(1) / HEAD(1) — Leitura segura de arquivos grandes e logs
USO:
  less /var/log/messages     # leitura paginada sem carregar tudo na tela (/busca, G fim, q sair)
  head -n 20 arquivo         # primeiras 20 linhas
  tail -n 30 arquivo         # últimas 30 linhas
  tail -f /var/log/messages  # acompanha novas linhas em tempo real (Ctrl+C sai)
  tac arquivo                # imprime de baixo para cima`,

  chmod: `CHMOD(1) — Altera bits de permissão rwx e especiais (SUID/SGID/Sticky)
OCTAL: r=4, w=2, x=1 (Dono · Grupo · Outros)
  chmod 750 /opt/app          # rwxr-x--- (em diretório, x permite atravessar!)
  chmod 640 /opt/app/cfg.yml  # rw-r-----
  chmod 2770 /srv/equipe      # 2 = SGID (novos arquivos herdam grupo do diretório)
  chmod 1777 /tmp/compart     # 1 = Sticky Bit (só o dono apaga o próprio arquivo)`,

  chown: `CHOWN(1) / CHGRP(1) — Altera dono e grupo de arquivos/diretórios
USO:
  chown -R appuser:appgrp /opt/app   # recursivo em diretório
  chgrp equipe /srv/equipe           # altera apenas o grupo`,

  umask: `UMASK(1P) — Máscara de criação de novos arquivos e diretórios
CÁLCULO:
  Diretórios partem de 777; arquivos partem de 666 (sem bit x automático).
  umask 022 -> dir 755, arq 644 (padrão comum)
  umask 077 -> dir 700, arq 600 (privacidade padrão: só dono lê/escreve)
  umask 277 -> dir 500, arq 400 (caso restritivo: remove escrita até do dono!)`,

  usermod: `USERMOD(8) / GROUPMOD(8) / USERDEL(8) — Ciclo de vida de contas
USO:
  usermod -aG wheel maria    # -aG ACRESCENTA grupo (-G sozinho SUBSTITUI todos!)
  usermod -s /sbin/nologin u # remove shell interativo
  usermod -e 2026-12-31 u    # expira conta inteira (bloqueia senha E chave SSH!)
  passwd -l u / passwd -u u  # bloqueia/desbloqueia APENAS autenticação por senha`,

  passwd: `PASSWD(1) — Gerencia senhas de contas
ATENÇÃO:
  passwd -l usuario  # bloqueia a senha (coloca ! no /etc/shadow), MAS não bloqueia chave SSH!
  Para bloquear completamente a conta: usermod -e 1 usuario && usermod -s /sbin/nologin usuario`,

  systemctl: `SYSTEMCTL(1) — Controle de serviços, targets e unidades systemd
USO:
  systemctl status httpd         # estado atual + últimas linhas do journal
  systemctl enable --now httpd   # habilita no boot e inicia SE parado (NÃO recarrega config se já ativo!)
  systemctl restart httpd        # reinicia serviço ativo para reler configuração
  systemctl daemon-reload        # obrigatório após criar/editar units ou /etc/fstab
  systemctl get-default / set-default multi-user.target`,

  journalctl: `JOURNALCTL(1) — Consulta logs do systemd-journald e persistência
USO:
  journalctl -u httpd -xe        # logs do serviço httpd com explicações
  journalctl -b -p err           # erros do boot atual (-b -1 = boot anterior)
  journalctl -k                  # mensagens do kernel (equivalente ao dmesg)
PERSISTÊNCIA NO RHEL 10:
  mkdir -p /var/log/journal
  systemd-tmpfiles --create --prefix /var/log/journal
  systemctl restart systemd-journald`,

  kill: `KILL(1) / SIGNAL(7) — Envio de sinais a processos
SINAIS PRINCIPAIS:
  kill -TERM <PID>  (15)  # encerramento gracioso (padrão)
  kill -KILL <PID>  (9)   # encerramento forçado pelo kernel (último recurso)
  kill -HUP  <PID>  (1)   # ação padrão na signal(7) é TERMINAR! Apenas daemons que interceptam HUP fazem reload.`,

  nice: `NICE(1) / RENICE(1) — Prioridade de agendamento de processos (CPU)
ESCALA: -20 (maior prioridade, exige root) até +19 (menor prioridade; padrão = 0)
USO:
  nice -n 10 /usr/local/bin/relatorio.sh   # inicia processo com niceness +10
  renice -n 5 -p 2345                      # altera prioridade de processo em execução
  ps -eo pid,ni,pri,comm                   # confere niceness (NI) real`,

  parted: `PARTED(8) / FDISK(8) / UDEVADM(8) — Particionamento GPT em discos descartáveis
USO:
  parted /dev/vdb mklabel gpt                    # cria tabela GPT no disco de lab
  parted /dev/vdb mkpart primary xfs 1MiB 501MiB # cria partição GPT
  parted /dev/vdb rm 2                           # remove partição 2
  udevadm settle && partprobe /dev/vdb           # sincroniza kernel com nova tabela`,

  udevadm: `UDEVADM(8) — Sincronização de dispositivos udev após particionamento
USO:
  udevadm settle       # aguarda o kernel/udev processar eventos de novas partições
  partprobe /dev/vdb   # relê tabela de partições do disco`,

  'mkfs.vfat': `MKFS.VFAT(8) — Formata partição ou imagem com filesystem VFAT (FAT32)
USO:
  mkfs.vfat /dev/vdb2                 # cria filesystem VFAT
  mount -t vfat /dev/vdb2 /mnt/vfat   # monta em ponto de montagem
  blkid /dev/vdb2                     # captura UUID para persistir em /etc/fstab`,

  lvextend: `LVEXTEND(8) / LVRESIZE(8) — Expansão online de Logical Volumes
USO:
  lvextend -r -L +500M /dev/vg_dados/lv_app   # -r expande LV + filesystem (XFS ou ext4) online!
  lvresize -r -L 2G /dev/vg_dados/lv_app      # define tamanho final absoluto com -r
NOTA: XFS suporta expansão online, mas NUNCA suporta redução (shrink).`,

  lvreduce: `LVREDUCE(8) / RESIZE2FS(8) / E2FSCK(8) — Redução offline de ext4 (ORDEM OBRIGATÓRIA!)
ATENÇÃO: XFS NÃO PODE SER REDUZIDO! Apenas ext4 (offline):
  1. Backup dos dados
  2. umount /dados_ext4
  3. e2fsck -f /dev/vg_dados/lv_ext4
  4. resize2fs /dev/vg_dados/lv_ext4 300M     # reduz filesystem PRIMEIRO!
  5. lvreduce -L 300M /dev/vg_dados/lv_ext4   # reduz LV DEPOIS!
  6. mount /dados_ext4`,

  vgextend: `VGEXTEND(8) — Adiciona novo Physical Volume a um Volume Group cheio
USO:
  pvcreate /dev/vdc                 # inicializa novo disco descartável como PV
  vgextend vg_dados /dev/vdc        # adiciona espaço livre ao VG
  vgs                               # confirma novo espaço livre (VFree)`,

  resize2fs: `RESIZE2FS(8) — Redimensiona filesystem ext2/ext3/ext4
USO:
  e2fsck -f /dev/vg/lv      # obrigatório antes de reduzir ext4
  resize2fs /dev/vg/lv 300M # reduz filesystem ANTES de encolher o LV`,

  mount: `MOUNT(8) / FINDMNT(8) / FSTAB(5) — Montagens locais, VFAT, ISO e NFS
USO:
  findmnt --verify                  # verifica sintaxe do /etc/fstab
  mount -a                          # testa todas as entradas do /etc/fstab ANTES de reiniciar!
  mount -o loop,ro img.iso /mnt/iso # monta ISO loopback somente leitura
  mount -t nfs srv:/export /mnt/nfs # monta compartilhamento NFS`,

  ssh: `SSH(1) / SSH-KEYGEN(1) / SSH-COPY-ID(1) — Acesso remoto seguro por chave
USO:
  ssh-keygen -t ed25519                      # gera par de chaves moderno
  ssh-copy-id -p 22 devops@node2             # instala chave pública com permissões corretas
  PERMISSÕES OBRIGATÓRIAS: ~/.ssh = 700, authorized_keys = 600, chave privada = 600`,

  'ssh-keygen': `SSH-KEYGEN(1) — Geração de par de chaves SSH
USO:
  ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519
  chmod 700 ~/.ssh && chmod 600 ~/.ssh/id_ed25519`,

  'ssh-copy-id': `SSH-COPY-ID(1) — Copia chave pública para authorized_keys remoto
USO:
  ssh-copy-id devops@node2
  ssh -o PasswordAuthentication=no devops@node2  # prova login real por chave`,

  ethtool: `ETHTOOL(8) — Consulta velocidade, duplex e link físico da interface
USO:
  ip -br link             # descubra primeiro o nome real da interface (ex: ens192, enp1s0)
  ethtool ens192          # Link detected: yes · Speed: 1000Mb/s · Full duplex`,

  sysctl: `SYSCTL(8) — Parâmetros de kernel em tempo de execução e persistentes
VOLÁTIL vs PERSISTENTE:
  /proc/sys/net/ipv4/ip_forward        # volátil (perde no reboot!)
  /etc/sysctl.d/99-forward.conf        # persistente (net.ipv4.ip_forward = 1)
  sysctl --system                      # aplica todos os arquivos em /etc/sysctl.d/`,

  setsebool: `SETSEBOOL(8) / GETSEBOOL(8) — Booleans do SELinux
USO:
  getsebool -a | grep httpd                   # lista booleans do Apache
  setsebool -P httpd_can_network_connect on   # -P grava persistentemente na política!
ATENÇÃO: sem -P a alteração desaparece após o reboot.`,

  getsebool: `GETSEBOOL(8) — Consulta valores atuais de booleans SELinux
USO:
  getsebool httpd_can_network_connect
  semanage boolean -l | grep httpd`,

  setenforce: `SETENFORCE(8) / GETENFORCE(8) — Modos Enforcing e Permissive do SELinux
USO:
  getenforce        # mostra Enforcing, Permissive ou Disabled
  setenforce 0      # Permissive TEMPORÁRIO (apenas para diagnosticar AVC, NUNCA correção final!)
  setenforce 1      # retorna imediatamente para Enforcing após corrigir contexto/porta/boolean
PERSISTÊNCIA: /etc/selinux/config (SELINUX=enforcing)`,

  fstab: `FSTAB(5) — Tabela de montagens persistentes do sistema
FORMATO: UUID=<uuid>  <ponto_montagem>  <tipo>  defaults  0 0
REGRA DE OURO:
  Após editar /etc/fstab:
  1. systemctl daemon-reload
  2. mount -a   (se retornar erro, corrija ANTES de reiniciar — senão entra em Emergency Mode!)`,

  'rd.break': `GRUB / RD.BREAK — Recuperação de senha root no RHEL 10 (Caminho Oficial)
PASSOS NO MENU GRUB (edição temporária, não é comando Bash!):
  1. Pressione 'e' na entrada do kernel e adicione 'rd.break' ao fim da linha linux
  2. Ctrl+X -> cai no initramfs (switch_root:/#)
  3. mount -o remount,rw /sysroot
  4. chroot /sysroot
  5. passwd root
  6. touch /.autorelabel   (obrigatório para SELinux reetiquetar /etc/shadow!)
  7. exit && reboot`,

  readelf: `READELF(1) / LDD(1) — Inspeção de binários ELF e bibliotecas compartilhadas
SEGURANÇA:
  readelf -d /opt/app/binario | grep NEEDED  # inspeção ESTÁTICA segura (não executa o binário!)
  ldd /usr/bin/httpd                         # usar APENAS em binários confiáveis`,

  logrotate: `LOGROTATE(8) — Rotação, compressão e retenção de logs
USO:
  /etc/logrotate.d/<servico>     # regras por serviço (daily, rotate 7, compress)
  logrotate -d /etc/logrotate.d/app   # -d = dry-run (simula sem alterar arquivos!)
  postrotate / reload            # preferível a copytruncate quando o daemon suporta reabrir log`,

  dmidecode: `DMIDECODE(8) — Inventário de hardware SMBIOS/DMI (BIOS, placa-mãe, RAM)
USO:
  dmidecode -t memory   # slots e módulos de memória instalados
  dmidecode -t system   # fabricante, modelo e serial`,

  keytool: `KEYTOOL(1) — Inspeção e gerenciamento de Keystores Java (JKS / PKCS12)
USO:
  keytool -list -v -keystore /opt/jboss/standalone/configuration/server.keystore`,

  df: `DF(1) / DU(1) — Espaço em disco, filesystems e inodes
CONTRASTE:
  df -hT           # espaço livre por filesystem + tipo (xfs, ext4, vfat)
  df -i            # uso de INODES (pode estar 100% com GB livres!)
  du -shx /var/*   # uso real por diretório (-x fica no mesmo filesystem)`,

  lsblk: `LSBLK(8) / FINDMNT(8) — Radiografia de discos, partições e pontos de montagem
USO:
  lsblk -f         # árvore de discos, partições, FSTYPE, LABEL, UUID e MOUNTPOINTS
  findmnt          # hierarquia real do que está montado agora`,

  /* ---- Páginas de Manual da Avaliação Semana 01 (Modo Só man e --help) ---- */
  ls: `LS(1) — Lista conteúdo de diretórios
SINOPSE:
  ls [OPÇÃO]... [ARQUIVO]...
OPÇÕES PRINCIPAIS:
  -l   formato longo (permissões, dono, tamanho, data)
  -a   mostra arquivos ocultos (iniciados por .)
  -h   tamanhos legíveis por humanos (K, M, G)
  -R   lista subdiretórios recursivamente
  -S   ordena por tamanho (maior primeiro; -r inverte)
EXEMPLOS:
  ls -lahR ~/lab       # lista tudo detalhado, legível e recursivo
  ls -lSr /var/log     # maiores logs no final da saída`,

  cd: `CD(1) — Muda o diretório de trabalho atual (builtin do shell)
SINOPSE:
  cd [DIRETÓRIO]
OPÇÕES / ATALHOS:
  cd             volta para o diretório pessoal ($HOME / ~)
  cd -           alterna para o diretório anterior ($OLDPWD)
  cd ..          sobe um nível na árvore
EXEMPLOS:
  cd /home/aluno/lab/dados   # caminho absoluto (começa com /)
  cd ../reports              # caminho relativo (parte do diretório atual)`,

  pwd: `PWD(1) — Imprime o caminho absoluto do diretório atual
SINOPSE:
  pwd [-L | -P]
EXEMPLOS:
  pwd        # confirma onde você está antes de usar caminhos relativos ou rm
  pwd -P     # resolve links simbólicos até o caminho físico real`,

  tree: `TREE(1) — Exibe hierarquia de diretórios em forma de árvore
SINOPSE:
  tree [OPÇÃO]... [DIRETÓRIO]
OPÇÕES PRINCIPAIS:
  -L N   limita a profundidade a N níveis
  -a     exibe arquivos ocultos
  -d     exibe apenas diretórios
EXEMPLOS:
  tree ~/lab/app       # valida estrutura completa da aplicação
  tree -L 2 /etc       # mostra apenas 2 níveis de profundidade`,

  mkdir: `MKDIR(1) — Cria diretórios
SINOPSE:
  mkdir [OPÇÃO]... DIRETÓRIO...
OPÇÕES PRINCIPAIS:
  -p   cria diretórios pais automaticamente e não erra se já existir
  -v   exibe cada diretório criado
EXEMPLOS:
  mkdir -p app/{bin,conf,logs,data/{in,out}}   # expansão de chaves (SEM espaço interno!)
  mkdir -p ~/lab/app/reports`,

  touch: `TOUCH(1) — Cria arquivo vazio ou atualiza timestamp de modificação
SINOPSE:
  touch ARQUIVO...
EXEMPLOS:
  touch ~/lab/app/conf/app.conf
  touch ~/lab/novo_arquivo.txt`,

  cp: `CP(1) — Copia arquivos e diretórios
SINOPSE:
  cp [OPÇÃO]... ORIGEM... DESTINO
OPÇÕES PRINCIPAIS:
  -r, -R   copia diretórios recursivamente
  -p       preserva modo, dono e timestamps
  -a       modo arquivo (-dR --preserve=all)
  -i       pede confirmação antes de sobrescrever
EXEMPLOS:
  cp ~/lab/entrada/app.log ~/lab/app/logs/
  cp -rp app app_backup`,

  mv: `MV(1) — Move ou renomeia arquivos e diretórios
SINOPSE:
  mv [OPÇÃO]... ORIGEM DESTINO
OPÇÕES PRINCIPAIS:
  -i   confirma antes de sobrescrever destino existente
  -n   nunca sobrescreve arquivo existente
EXEMPLOS:
  mv relatorio.tmp relatorio.txt         # renomeia na mesma pasta
  mv ~/lab/app/tmp/a.log ~/lab/app/logs/ # move para outro diretório`,

  rm: `RM(1) — Remove arquivos ou diretórios
SINOPSE:
  rm [OPÇÃO]... ARQUIVO...
OPÇÕES PRINCIPAIS:
  -r, -R   remove diretórios e todo o conteúdo recursivamente
  -i       pede confirmação (mais seguro!)
  -f       força remoção sem perguntar (PERIGOSO com glob!)
EXEMPLOS:
  rm -ri pasta_antiga       # remove diretório com confirmação
  rm -rf /tmp/app/*         # CUIDADO: nunca deixe espaço antes do *!`,

  rmdir: `RMDIR(1) — Remove apenas diretórios VAZIOS
SINOPSE:
  rmdir DIRETÓRIO...
EXEMPLOS:
  rmdir ~/lab/app/tmp       # falha com segurança se ainda houver arquivos dentro
  rmdir -p a/b/c            # remove cadeia de diretórios vazios`,

  locate: `LOCATE(1) — Busca rápida de arquivos usando banco indexado
SINOPSE:
  locate [OPÇÃO]... PADRÃO
OPÇÕES PRINCIPAIS:
  -i   ignora maiúsculas/minúsculas
  -c   apenas conta resultados
NOTA:
  locate NÃO lê o disco na hora — consulta um banco atualizado por updatedb.
  Arquivos recém-criados só aparecem depois de rodar updatedb!
EXEMPLOS:
  locate app.log
  locate -i acesso`,

  updatedb: `UPDATEDB(8) — Atualiza o banco de dados usado pelo comando locate
SINOPSE:
  updatedb
EXEMPLOS:
  touch ~/lab/arquivo_novo.txt && updatedb && locate arquivo_novo.txt`,

  cat: `CAT(1) — Concatena e exibe conteúdo de arquivos na saída padrão
SINOPSE:
  cat [OPÇÃO]... [ARQUIVO]...
OPÇÕES PRINCIPAIS:
  -n   numera todas as linhas
  -b   numera apenas linhas não vazias
ARMADILHA:
  Evite cat em logs gigantes (GBs) — use less, head ou tail.
EXEMPLOS:
  cat /etc/hosts
  cat -n ~/lab/app/reports/resumo_niveis.txt`,

  head: `HEAD(1) — Exibe as primeiras linhas de um arquivo (padrão: 10)
SINOPSE:
  head [-n N] [ARQUIVO]...
EXEMPLOS:
  head -n 15 app.log           # 15 primeiras linhas
  head -n 15 app.log | tail -n 1   # exatamente a 15ª linha!`,

  tail: `TAIL(1) — Exibe as últimas linhas de um arquivo (padrão: 10)
SINOPSE:
  tail [-n N] [-f] [ARQUIVO]...
OPÇÕES PRINCIPAIS:
  -n N   mostra as últimas N linhas
  -f     acompanha novas linhas em tempo real (follow)
EXEMPLOS:
  tail -n 3 app.log     # 3 últimas linhas
  tail -f app.log       # acompanha em tempo real (Ctrl+C sai)`,

  wc: `WC(1) — Conta linhas, palavras e bytes
SINOPSE:
  wc [OPÇÃO]... [ARQUIVO]...
OPÇÕES PRINCIPAIS:
  -l   conta linhas
  -w   conta palavras
  -c   conta bytes
EXEMPLOS:
  wc -l ~/lab/entrada/app.log
  awk '$3=="WARN" && $4=="auth"' app.log | wc -l`,

  awk: `AWK(1) — Linguagem de filtragem e extração por colunas
SINOPSE:
  awk [-F SEP] 'condição { ação }' [ARQUIVO]
VARIÁVEIS ESPECIAIS:
  $0   linha inteira       $1, $2, $3...   colunas (padrão: espaços)
  NR   número da linha     NF              número de colunas da linha
  -F   define separador de campos (ex: -F':' ou -F',')
EXEMPLOS:
  awk '{print $1, $3, $4}' app.log
  awk '$1=="2026-12-28" && $3=="ERROR" && $4=="payment"' app.log`,

  sort: `SORT(1) — Ordena linhas de texto
SINOPSE:
  sort [OPÇÃO]... [ARQUIVO]...
OPÇÕES PRINCIPAIS:
  -n   ordenação numérica (2 vem antes de 10)
  -r   ordem reversa (decrescente)
  -k N ordena pela coluna N
  -u   remove linhas duplicadas
EXEMPLOS:
  awk '{print $4}' app.log | sort | uniq -c | sort -rn
  sort -t',' -k2 -n dados.csv`,

  uniq: `UNIQ(1) — Agrupa ou omite linhas repetidas ADJACENTES
SINOPSE:
  uniq [OPÇÃO]... [ARQUIVO]
OPÇÕES PRINCIPAIS:
  -c   mostra a contagem antes de cada linha
  -d   exibe apenas linhas repetidas
  -u   exibe apenas linhas únicas
ARMADILHA:
  uniq SÓ junta linhas vizinhas! Quase sempre precisa de sort ANTES.
EXEMPLOS:
  awk '{print $3}' app.log | sort | uniq -c
  grep ERROR app.log | awk '{print $4}' | sort | uniq -c | sort -rn`,

  cut: `CUT(1) — Extrai trechos/colunas de cada linha
SINOPSE:
  cut -d'DELIM' -fCAMPOS [ARQUIVO]
OPÇÕES PRINCIPAIS:
  -d   delimitador de campo único (ex: -d' ' ou -d':')
  -f   campos a extrair (ex: -f1,3 ou -f4)
  -c   corta por posição de caractere (ex: -c1-10)
EXEMPLOS:
  cut -d' ' -f3,4 app.log
  cut -d':' -f1,7 /etc/passwd`,
};
