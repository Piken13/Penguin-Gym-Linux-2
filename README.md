# 🐧 Penguin Gym Linux 2 — Terminal Lab RHEL 10 (Roteiro Mestre v2.0)

Ambiente de formação prática em administração Linux focado em **Red Hat Enterprise Linux 10 (RHEL 10)**, objetivos publicados do exame **RHCSA V10 (EX200)** e diagnóstico forense de produção — 100% estático (HTML/CSS/JS puro, zero build step).

## Arquitetura Pedagógica (v2.0)

| Componente | Quantidade | Regra |
|---|---:|---|
| **Etapa 0 — Diagnóstico Inicial** | 12 perguntas | Recomendação por competência (sem salto cego por nota total) |
| **Terminal Lab Principal** | **79 missões (`M01`–`M79`)** | 10 etapas com ritual **O-A-P-P** (*Observar → Agir → Persistir → Provar*) |
| **Especialização Opcional SRE/Middleware** | **5 missões (`E01`–`E05`)** | Hardware/SMART, JBoss/WildFly, JVM Thread Dumps, TLS/Keystore e Plantão 03h — totalmente isolada do EX200 |
| **Sprint Reflexo** | **80 drills Core + 5 SRE** | 4 formatos (`cmd`, `blank`, `output`, `order`), cronômetro configurável/opt-in e opções randomizadas |
| **Caça ao Bug** | **30 desafios** | Sem spoilers, 6 categorias (`Persistência`, `Destrutivo`, `Segurança`, `Sintaxe`, `Ordem`, `RHEL/Distro`) |
| **Colas de Guerra** | **10 colas** | 1 por etapa principal (8 seções padronizadas) + Checklist Pós-Reboot na Etapa 10 |
| **Radar Duplo + SRS Adaptativo** | EX200 × Complementar × SRE | Índice interno 0–300 claramente identificado (não é pontuação oficial Red Hat) + migração versionada v2→v3 reversível |

## Destaques Técnicos & Segurança do Simulador

- **RHEL 10 nativo**: bloqueia comandos Debian/Ubuntu (`apt`, `dpkg`, `ufw`) com feedback educativo.
- **Proteção contra alvos destrutivos**: `dd`, `mkfs`, `fdisk`, `parted`, `wipefs` e `rm -rf` bloqueiam discos do SO (`/dev/sda`, `/dev/vda`, `/`) e operam apenas em dispositivos descartáveis de laboratório.
- **Cobertura prática explícita**: IPv4 + IPv6 via `nmcli`, particionamento GPT (`parted`), `VFAT`, `NFS` manual + `AutoFS` drop-in, scripts Bash defensivos, journal persistente (`/var/log/journal`), SELinux `Enforcing`/`Permissive` + booleans (`setsebool -P`), recuperação de `/etc/fstab` em Emergency Mode e reset de root no menu GRUB interativo (`rd.break` + `/.autorelabel`).
- **Migração segura de progresso (`v2 → v3`)**: preserva XP e histórico sem duplicação, gera backup reversível (*Rollback Migração*) e marca missões divididas como *Validar conhecimento anterior* sem promover automaticamente a *Retido*.

## Executar Localmente

```bash
python3 -m http.server 8092
# Acesse http://localhost:8092
```
