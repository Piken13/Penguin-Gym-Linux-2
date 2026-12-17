# 🐧 Penguin Gym Linux 2 (Avançado · RHEL 10)

Simulador interativo gamificado focado **100% em Red Hat Enterprise Linux 10 (RHEL 10)** — unindo **Linux de Produção para Analista de Sistemas** (JBoss/WildFly, Snapshots LVM, Load Average `R`+`D`, OOM Killer, Scripts em Segundo Plano com `tmux`/`nohup`/`flock`) + **Simulado Completo RHCSA V10 (EX200)** + **Fundamentos Avançados Red Hat** (`rpm`/`dnf`, `/proc` & kernel, `chattr +i`, hard/soft links & inodes, ISO loopback + `fuser`, `strace`, `SIGHUP`, `sed`+`tee`, `rsync`, `at`, `pwck`).

## Modos de Treino
- **🏋️ Terminal Lab (42 Missões em 7 Módulos):** emulador RHEL 10 + JBoss com checklist de sub-etapas ao vivo, guarda anti-Debian (alerta educativo se digitar `apt`/`dpkg`/`ufw` no Red Hat), painel gráfico em tempo real (`Monitor`, `Storage`, `Serviços`, `Sistema`), editor `vim`/`nano` integrado, simulador de **GRUB (Q15)** e botão **`⚡ Reboot VM`** que testa persistência real (`/etc/fstab` UUID, `systemctl enable`, `timers`, SELinux `Enforcing`).
- **⚡ Sprint de Reflexo (42 Flash Drills):** cartas cronometradas (20s) com filtros por módulo, **Fever Mode (x3 XP)** e atalhos `1-4` + `Enter`.
- **🔍 Caça ao Bug (20 Desafios):** encontre a linha que derruba a produção ou zera a prova — inclui as **10 pegadinhas corrigidas dos PDFs RHCSA V10** e armadilhas Red Hat (`apt-get` no RHEL, `chattr +i`, `umount` busy, `kill -9` vs `SIGHUP`, `2>&1 >` invertido).
- **📖 Cola de Guerra (8 Cards + Auditoria + Radar RHCSA):** referência rápida de plantão/RHEL 10 + **Radar de Prontidão RHCSA (0–300, corte 210)** + **16 conquistas**.

## Como Rodar Localmente
Zero dependência de Node ou build — funciona direto com Python ou abrindo o `index.html`:

```bash
python3 -m http.server 8092
# Acesse http://localhost:8092
```

## Deploy na Vercel (Via GitHub)
1. Suba este repositório para o GitHub (`git push -u origin main`).
2. Na Vercel, clique em **Add New → Project**, importe o repositório e mantenha Framework Preset **Other** (site estático puro, zero build).
