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
  ss -tulnp                        # portas TCP/UDP em LISTEN + PID/processo!
  ss -t state established          # conexões TCP estabelecidas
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
  ethtool eth0                     # velocidade (1000Mb/s), duplex e link detectado`,

  wget: `WGET(1) / SMBCLIENT(1) — Downloads resilientes e compartilhamentos Windows
USO:
  wget -c https://servidor/patch.rpm     # -c retoma download interrompido!
  smbclient -L //fileserver.local        # lista compartilhamentos SMB/Samba de host Windows`,

  gpg: `GPG(1) — Criptografia de arquivos com GNU Privacy Guard
USO RÁPIDO (SIMÉTRICO COM SENHA):
  gpg -c /tmp/credenciais.txt            # gera /tmp/credenciais.txt.gpg criptografado
  gpg -d /tmp/credenciais.txt.gpg        # descriptografa pedindo a senha`,

  smartctl: `SMARTCTL(8) / DMIDECODE(8) — Saúde de disco (S.M.A.R.T.) e inventário de hardware
USO:
  smartctl -i /dev/sda             # verifica modelo e se SMART está habilitado
  smartctl -A /dev/sda             # atributos de saúde (Reallocated_Sector_Ct, Temp)
  dmidecode -q                     # inventário BIOS, placa-mãe, CPU e pentes de RAM
  watch -n1 'cat /proc/interrupts' # monitora comando a cada 1 segundo ao vivo`,
};
