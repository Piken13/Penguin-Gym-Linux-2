# 🐧 Penguin Gym Linux 2 (Avançado · RHEL 10 — Trilha Pedagógica v2)

Simulador interativo gamificado focado **100% em Red Hat Enterprise Linux 10 (RHEL 10)** — reestruturado com base nos **8 Princípios Pedagógicos de Fixação**, unindo **Dia a Dia de Analista de Sistemas** + **Produção** + **Simulado Completo RHCSA V10 (EX200)**.

## O que a Arquitetura Pedagógica v2 entrega
- **🧭 Etapa 0 (Opcional) — Teste Rápido de Nível:** 10 perguntas curtas que te posicionam na etapa ideal mantendo as anteriores abertas para revisão.
- **🏋️ Terminal Lab (73 Missões em 10 Etapas Ordenadas por Dependência):**
  1. `🐚 Etapa 1 · Shell, Arquivos & Texto` (11 missões — alicerce completo: `/proc`, `man`/`apropos`, `vim`, pipes/`2>&1`, `tail -f`, `dos2unix`/`iconv`, `find`, `grep`, links/inodes, `tar`/`dd`)
  2. `👥 Etapa 2 · Usuários, Permissões, Sudo & ACL` (10 missões — `rwx`/octal primeiro, `visudo -cf`, `umask` testado com `su -`, SGID, ACL, `chage`, `pwck`, `chattr +i`/SUID)
  3. `📦 Etapa 3 · Pacotes & Repositórios RHEL 10` (5 missões — DNF repos, `dnf install`, `rpm`/`dnf provides`, `--changelog` CVEs, Flatpak `--user` V10)
  4. `⚙️ Etapa 4 · Processos, Serviços & Agendamento` (10 missões — `systemctl`, `journalctl`, targets/`shutdown -c`, `pstree`/`SIGHUP`, `nohup`/`tmux`, `crond` + `cron.allow`/`deny`, `flock`+`nice`/`ionice`, `at`/`atd`, `systemd.timer` com `Persistent=true`, Bash `$1`)
  5. `💾 Etapa 5 · Armazenamento, LVM & Snapshots` (9 missões — `lsblk`/`findmnt` antes de mexer, ciclo manual partição→`fstab`, Swap, conceito PV→VG→LV, PE 16M, expandir online `-r`/`xfs_growfs`, reduzir ext4 com aviso XFS, Snapshot COW + aviso merge, ISO loopback + `fuser`)
  6. `🚀 Etapa 6 · Boot, Tempo & Desempenho Base` (3 missões — `tuned`, `chrony` + `restart` + `^*`, Reset Root GRUB oficial via `rd.break` + `remount,rw /sysroot` + `chroot /sysroot` + `touch /.autorelabel`)
  7. `🌐 Etapa 7 · Rede, SSH & Compartilhamento` (8 missões — `ip`/`ss`/`dig`, `nmcli` formato *keyfile*, `ssh-copy-id`, `gpg`, `rsync -n` antes de `--delete`, AutoFS NFS, `tcpdump`/`ethtool`, Bônus `wget`/`smbclient`)
  8. `🛡️ Etapa 8 · Segurança Isolada: HTTPD, Firewalld & SELinux` (3 missões isoladas vendo cada bloqueio separadamente — nunca `setenforce 0`!)
  9. `🩺 Etapa 9 · Diagnóstico de Produção` (6 missões core: Disco Fantasma, Inodes, Load `R`+`D`, OOM Killer, `strace`, `smartctl` + **3 missões da Trilha Opcional JBoss/JVM**)
  10. `🚨 Etapa 10 · Boss Fights & Simulados RHCSA` (5 bosses com **🎲 Gerador de Variantes Aleatórias** nos Simulados RHCSA!)
- **🧩 Molde Pedagógico de 10 Blocos em toda missão:** Cabeçalho com dificuldade/tempo, Pré-requisitos clicáveis, Cenário real, **Modelo Mental + Diagrama ASCII antes da tarefa**, Objetivo verificável, Checklist em 3 fases (`👁️ Observar` → `🛠️ Agir` → `✅ Provar`), Ajuda em 3 degraus (`Conceito` → `Comandos` → `Solução`), `👁️ Demo (0 XP)` que não substitui digitar, Armadilha + link direto para Caça ao Bug, e Regra de Ouro!
- **🔁 Revisão Espaçada (SRS 1 → 3 → 7 → 21 dias) & 📓 Caderno de Erros Automático:** erros cometidos no terminal são catalogados automaticamente para estudo dirigido, e abrir a Solução agenda revisão em 24h!
- **⚡ Sprint Reflexo (4 Formatos · 20s/45s):** ligado às missões concluídas (com Modo Livre opcional), Fever Mode por sequência de acertos e re-enfileiramento de cartas erradas.
- **🔍 Caça ao Bug (24 Desafios):** filtros por tipo de erro (`Persistência`, `Destrutivo`, `Segurança`, `Sintaxe`, `Ordem`, `Distro RHEL`), impacto em produção, forma correta e regra de ouro em 1 frase.
- **📖 Cola & Radar RHCSA (0–300 Explicado):** 4 estados por objetivo (`Não visto`, `Com ajuda`, `Sem ajuda`, `Fixado 3×`), colas com desbloqueio progressivo (+ modo plantão) e Biblioteca de Comandos RHEL 10 com colunas **"Quando usar"** e **"Pegadinha"**.

## Como Rodar Localmente
```bash
python3 -m http.server 8092
# Acesse http://localhost:8092
```

## Deploy na Vercel (Via GitHub)
Estático puro (zero build step) — já configurado com `vercel.json` e conectado via GitHub (`Piken13/Penguin-Gym-Linux-2`).
