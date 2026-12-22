/* =====================================================================
   CATALOG-META v2.0 — CATÁLOGO CENTRAL DE ETAPAS, OBJETIVOS EX200,
   TABELA DE MIGRAÇÃO LEGADO → M01–M79 / E01–E05 & NORMALIZADOR DE CONTRATO
   ===================================================================== */
window.PG2 = window.PG2 || {};

// 10 Etapas Principais (79 missões M01–M79)
window.PG2.CATEGORIES = [
  { id: 'stage1',  num: 1,  icon: '🐚', label: '1 · Shell & Fluxo',      fullTitle: '🐚 Etapa 1 · Sobrevivência, leitura e fluxo no Shell' },
  { id: 'stage2',  num: 2,  icon: '👥', label: '2 · Identidades & ACL',  fullTitle: '👥 Etapa 2 · Identidades, permissões, sudo e ACLs' },
  { id: 'stage3',  num: 3,  icon: '📦', label: '3 · DNF, RPM & Flatpak', fullTitle: '📦 Etapa 3 · Software, DNF, RPM e Flatpak' },
  { id: 'stage4',  num: 4,  icon: '⚙️', label: '4 · Systemd & Autom.',   fullTitle: '⚙️ Etapa 4 · Processos, systemd e automação' },
  { id: 'stage5',  num: 5,  icon: '💾', label: '5 · GPT, LVM & Snaps',   fullTitle: '💾 Etapa 5 · Discos, GPT, filesystems, LVM e snapshots' },
  { id: 'stage6',  num: 6,  icon: '🌐', label: '6 · Rede, SSH & NFS',    fullTitle: '🌐 Etapa 6 · Rede, DNS, SSH, transferência e NFS' },
  { id: 'stage7',  num: 7,  icon: '🛡️', label: '7 · SELinux & Firewall', fullTitle: '🛡️ Etapa 7 · Defesa em camadas: SELinux e firewalld' },
  { id: 'stage8',  num: 8,  icon: '🚀', label: '8 · Boot, Tuned & GRUB', fullTitle: '🚀 Etapa 8 · Boot, tuning, Chrony e recuperação' },
  { id: 'stage9',  num: 9,  icon: '🩺', label: '9 · Forense Produção',   fullTitle: '🩺 Etapa 9 · Diagnóstico forense de produção Linux' },
  { id: 'stage10', num: 10, icon: '🚨', label: '10 · Sala de Guerra',    fullTitle: '🚨 Etapa 10 · Sala de Guerra e simulados integrados', isBoss: true },
];

// Trilhas Opcionais Isoladas — fora do EX200 e da progressão principal
window.PG2.OPTIONAL_TRACKS = [
  {
    id: 'exam04',
    num: 11,
    icon: '🎯',
    label: 'Avaliação 04/01 (S1)',
    fullTitle: '🎯 Preparação Avaliação 04/01 · Semana 01 Linux (S1-01–S1-14)',
    isOptionalTrack: true,
  },
  {
    id: 'sre',
    num: 12,
    icon: '☕',
    label: 'Trilha SRE / JBoss',
    fullTitle: '☕ Especialização Opcional · SRE, Hardware, JVM, JBoss & TLS (E01–E05)',
    isOptionalTrack: true,
  },
];

// Catálogo central dos objetivos oficiais EX200 (RHEL 10) — Seção 3
window.PG2.EX200_OBJECTIVES = [
  { id: 'ex200-essential-tools', title: 'Ferramentas essenciais, shell, grep, links, tar e documentação', lastVerified: '2026-12-17' },
  { id: 'ex200-shell-scripts',   title: 'Scripts Bash: condicionais, laços, argumentos e saída de comandos', lastVerified: '2026-12-17' },
  { id: 'ex200-operate-systems', title: 'Operar sistemas: boot, targets, GRUB, processos, tuned, journal persistente e transferência segura', lastVerified: '2026-12-17' },
  { id: 'ex200-local-storage',   title: 'Storage local: GPT, partições, PV/VG/LV, swap e UUID/label', lastVerified: '2026-12-17' },
  { id: 'ex200-filesystems',     title: 'Filesystems: VFAT, ext4, XFS, NFS, AutoFS, expansão de LV e permissões', lastVerified: '2026-12-17' },
  { id: 'ex200-deploy-maintain', title: 'Deploy e manutenção: cron, timers systemd, serviços no boot, Chrony, RPM/DNF e Flatpak', lastVerified: '2026-12-17' },
  { id: 'ex200-networking',      title: 'Redes: IPv4, IPv6, resolução de nomes, serviços no boot e firewalld', lastVerified: '2026-12-17' },
  { id: 'ex200-users-groups',    title: 'Usuários, grupos, senhas, expiração e acesso privilegiado (sudo)', lastVerified: '2026-12-17' },
  { id: 'ex200-security',        title: 'Segurança: firewalld, permissões, SSH por chave e SELinux (modos, contextos, portas, booleans)', lastVerified: '2026-12-17' },
];

// Tabela explícita de migração Legado (v2) → Novo (v3: M01–M79 + E01–E05)
// Missões com mais de 1 alvo recebem status 'validate_prior' nos filhos (nunca auto-Retido!).
window.PG2.LEGACY_TO_NEW_MAP = {
  'e1-navegacao':      { targets: ['M01'], split: false },
  'e1-ajuda':          { targets: ['M02'], split: false },
  'e1-logs-leitura':   { targets: ['M03'], split: false },
  'e1-identidade':     { targets: ['M04'], split: false },
  'e1-vim':            { targets: ['M05'], split: false },
  'e1-pipes-redir':    { targets: ['M06'], split: false },
  'e1-grep':           { targets: ['M07'], split: false },
  'e1-sed-encoding':   { targets: ['M08', 'M09'], split: true },
  'e1-find':           { targets: ['M10'], split: false },
  'e1-links':          { targets: ['M11'], split: false },
  'e1-tar-compact':    { targets: ['M12', 'M13'], split: true },

  'e2-users-groups':   { targets: ['M14'], split: false },
  'e2-users-admin':    { targets: ['M15'], split: false },
  'e2-chage':          { targets: ['M16'], split: true },
  'e2-pwck':           { targets: ['M16'], split: true },
  'e2-sudo':           { targets: ['M17'], split: false },
  'e2-perms-rwx':      { targets: ['M18'], split: false },
  'e2-umask':          { targets: ['M19'], split: false },
  'e2-sgid':           { targets: ['M20'], split: false },
  'e2-acl':            { targets: ['M21'], split: false },
  'e2-chattr-suid':    { targets: ['M22', 'M23'], split: true },

  'e3-dnf-repos':      { targets: ['M24'], split: false },
  'e3-dnf-basic':      { targets: ['M25'], split: false },
  'e3-rpm-provides':   { targets: ['M26', 'M27'], split: true },
  'e3-rpm-pro':        { targets: ['M28'], split: false },
  'e3-flatpak':        { targets: ['M29'], split: false },

  'e4-systemctl':      { targets: ['M30'], split: false },
  'e4-journalctl':     { targets: ['M31'], split: false },
  'e4-targets':        { targets: ['M32'], split: false },
  'e4-ps-kill':        { targets: ['M33'], split: false },
  'e4-bg-tmux':        { targets: ['M35'], split: false },
  'e4-at':             { targets: ['M36'], split: false },
  'e4-cron-basic':     { targets: ['M37'], split: false },
  'e4-cron-flock':     { targets: ['M38'], split: false },
  'e4-bash-script':    { targets: ['M39'], split: false },
  'e4-systemd-timer':  { targets: ['M40'], split: false },

  'e5-ver-disco':      { targets: ['M41'], split: false },
  'e5-part-fstab':     { targets: ['M42'], split: false },
  'e5-swap':           { targets: ['M43'], split: false },
  'e5-lvm-base':       { targets: ['M44'], split: false },
  'e5-lvm-pe':         { targets: ['M45'], split: false },
  'e5-lvm-grow':       { targets: ['M46'], split: false },
  'e5-lvm-shrink':     { targets: ['M48'], split: false },
  'e5-lvm-snap':       { targets: ['M49'], split: false },
  'e5-iso-fuser':      { targets: ['M50'], split: false },

  'e7-net-triage':     { targets: ['M51'], split: false },
  'e7-nmcli-static':   { targets: ['M52'], split: false },
  'e7-ssh-basic':      { targets: ['M53'], split: false },
  'e7-rsync':          { targets: ['M54'], split: false },
  'e7-gpg':            { targets: ['M55'], split: false },
  'e7-autofs':         { targets: ['M56'], split: false },
  'e7-net-adv':        { targets: ['M57', 'M58'], split: true },
  'e7-wget-smb':       { targets: ['M59'], split: false },

  'e8-httpd-port':     { targets: ['M60'], split: false },
  'e8-selinux-port':   { targets: ['M61', 'M63'], split: true },
  'e8-firewalld':      { targets: ['M62'], split: false },

  'e6-tuned':          { targets: ['M65'], split: false },
  'e6-chrony':         { targets: ['M66'], split: false },
  'e6-grub-reset':     { targets: ['M68'], split: false },

  'e9-ghost-disk':     { targets: ['M69'], split: false },
  'e9-inodes':         { targets: ['M70'], split: false },
  'e9-load-avg':       { targets: ['M71'], split: false },
  'e9-oom':            { targets: ['M72'], split: false },
  'e9-strace':         { targets: ['M73'], split: false },

  'boss-1-jboss-ghost': { targets: ['M75', 'E05'], split: true },
  'boss-2-load-snap':   { targets: ['M76'], split: false },
  'boss-3-cron-oom':    { targets: ['M77'], split: false },
  'boss-5-rhcsa-node1': { targets: ['M78'], split: false },
  'boss-4-rhcsa-node2': { targets: ['M79'], split: false },

  'e9-hw-smart':       { targets: ['E01'], split: false },
  'e9-jboss-deploy':   { targets: ['E02'], split: false },
  'e9-jboss-dump':     { targets: ['E03'], split: false },
  'e9-jboss-ssl':      { targets: ['E04'], split: false },
};

// Normaliza qualquer missão para cumprir integralmente o contrato da Seção 7
window.PG2.normalizeMission = function (m) {
  const diffMap = { 1: 'beginner', 2: 'intermediate', 3: 'advanced' };
  const isSre = m.category === 'sre' || m.id.startsWith('E');
  const isExam04 = m.category === 'exam04' || m.id.startsWith('S1-');
  const isOpt = isSre || isExam04;
  const classification = Array.isArray(m.classification)
    ? m.classification
    : isExam04
      ? ['Avaliação 04/01']
      : isSre
        ? ['Especialização SRE']
        : ['EX200'];

  const isEx200 = !isOpt && classification.some((c) => c === 'EX200' || c === 'Simulado EX200');
  const isReadOnly = Boolean(m.isReadOnly);

  return Object.assign({}, m, {
    stageId: m.stageId || m.category,
    track: m.track || (isExam04 ? 'exam04' : isSre ? 'sre' : 'core'),
    classification,
    isEx200,
    optional: isOpt,
    objectiveIds: m.objectiveIds || [],
    prereqs: m.prereqs || [],
    prerequisites: m.prereqs || [],
    sourceMissionIds: m.sourceMissionIds || [],
    difficulty: m.difficulty || diffMap[m.diffLevel] || 'intermediate',
    estimatedMinutes: m.estimatedMinutes || m.estMin || 5,
    validatorVersion: m.validatorVersion || 2,
    riskLevel: m.riskLevel || (m.destructive ? 'high' : m.diffLevel >= 3 ? 'medium' : 'low'),
    resetStrategy: m.resetStrategy || 'Restaura estado inicial idempotente da VM simulada descartável sem afetar o host.',
    references: m.references || (m.manCmds || []).map((c) => `man ${c}`),
    isReadOnly,
    successEvidence: m.successEvidence || (m.steps || []).filter((s) => s.phase === 'verify' || s.phase === 'persist').map((s) => s.label),
    origin: m.origin || classification.join(' + '),
    rhcsaWeight: isOpt ? 0 : (isEx200 ? (m.rhcsaWeight || 10) : 0),
  });
};
