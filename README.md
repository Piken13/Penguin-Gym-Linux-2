# 🐧 Penguin Gym Linux 2 (Avançado · RHEL 10)

Substituto definitivo do Penguin Gym Linux — simulador interativo gamificado focado **100% em Red Hat Enterprise Linux 10 (RHEL 10)**, unindo **Dia a Dia de Analista de Sistemas** (Guia de 500 Comandos modernizado para RHEL 10) + **Produção** (JBoss/WildFly, Snapshots LVM, Load Average `R`+`D`, OOM Killer, `tmux`/`nohup`/`flock`) + **Simulado Completo RHCSA V10 (EX200)**.

## Modos de Treino
- **🏋️ Terminal Lab (50 Missões em 9 Módulos):** emulador RHEL 10 + JBoss com checklist de sub-etapas ao vivo, guarda anti-Debian (alerta educativo se digitar `apt`/`dpkg`/`ufw`), painel gráfico em tempo real (`Monitor`, `Storage`, `Serviços`, `Sistema`), editor `vim`/`nano` integrado, simulador de **GRUB (Q15)** e botão **`⚡ Reboot VM`** que testa persistência real (`/etc/fstab` UUID, `systemctl enable`, `timers`, SELinux `Enforcing`).
  - **Módulo 1:** Storage, LVM, FS & Snapshots (8)
  - **Módulo 2:** Load Average, Tuned, Chrony & GRUB (6)
  - **Módulo 3:** Background, Cron, Flock & Timers (6)
  - **Módulo 4:** JBoss/JVM, SELinux, Firewall & Rede (6)
  - **Módulo 5:** Usuários, Sudo, Umask, ACL & Flatpak V10 (5)
  - **Módulo 6:** Red Hat (RHEL 10), RPM/DNF, FHS, `chattr` & Debug (6)
  - **Módulo 7:** Arquivos, Logs (`tail -f`/`grep -R`), `dos2unix`/`iconv`, `tar`/`zip`/`dd` & Admin (4)
  - **Módulo 8:** Rede (`ip`/`ss`/`dig`/`tcpdump`/`ethtool`/`wget`/`smbclient`), `ssh-copy-id`, `gpg` & Hardware/S.M.A.R.T. (4)
  - **Módulo 9:** Sala de Guerra & Boss Fights (5)
- **⚡ Sprint de Reflexo (50 Flash Drills):** cartas cronometradas (20s) com filtros por módulo, **Fever Mode (x3 XP)** e atalhos `1-4` + `Enter`.
- **🔍 Caça ao Bug (24 Desafios):** encontre a linha que derruba a produção ou zera a prova — inclui as **10 pegadinhas corrigidas dos PDFs RHCSA V10**, hábitos Debian no RHEL, `chattr +i`, `^M` CRLF, `dd` invertido, `rm -rf` com espaço e `netstat` legado.
- **📖 Cola de Guerra + Biblioteca Buscável de Comandos RHEL 10:** 8 cards de bolso + busca instantânea de comandos do Guia dos 500 Comandos + tabela de auditoria + **Radar de Prontidão RHCSA (0–300, corte 210)** + **18 conquistas**.

## Como Rodar Localmente
Zero dependência de Node ou build — funciona direto com Python ou abrindo o `index.html`:

```bash
python3 -m http.server 8092
# Acesse http://localhost:8092
```

## Deploy na Vercel (Via GitHub)
1. Suba este repositório para o GitHub (`git push -u origin main`).
2. Na Vercel, clique em **Add New → Project**, importe o repositório e mantenha Framework Preset **Other** (site estático puro, zero build).
