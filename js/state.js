/* =====================================================================
   STATE, XP, COMBOS, STREAKS, RHCSA SCORE ESTIMATOR & BADGES
   ===================================================================== */
window.PG2 = window.PG2 || {};

(function () {
  const STORAGE_KEY = 'penguin_gym_linux_2_state_v1';

  const RANKS = [
    { level: 1, minXp: 0, title: '🐧 Operador de Plantão' },
    { level: 2, minXp: 400, title: '🏋️ Analista Blindado' },
    { level: 3, minXp: 1000, title: '💾 Domador de LVM' },
    { level: 4, minXp: 1850, title: '🔥 Caçador de Incidentes' },
    { level: 5, minXp: 2900, title: '🛡️ Candidato RHCSA' },
    { level: 6, minXp: 4300, title: '👑 SRE / Sysadmin Sênior' },
    { level: 7, minXp: 6000, title: '⚡ Lenda do Kernel' },
  ];

  const BADGES = [
    { id: 'first_blood', ico: '🩸', name: 'Primeiro Plantão', desc: 'Complete sua primeira missão no Terminal Lab.' },
    { id: 'no_spotter_3', ico: '🏆', name: 'Sem Spotter x3', desc: 'Conclua 3 missões sem abrir Solução nem Auto-Executar.' },
    { id: 'reboot_survivor', ico: '⚡', name: 'Sobrevivente do Reboot', desc: 'Sobreviva ao teste real de persistência pós-reboot.' },
    { id: 'ghost_hunter', ico: '👻', name: 'Caçador de Fantasmas', desc: 'Resolva o disco 100% fantasma com lsof +L1 e truncate.' },
    { id: 'snapshot_guard', ico: '📸', name: 'Guardião do Snapshot', desc: 'Domine criação, monitoramento e limpeza de LVM Snapshots.' },
    { id: 'load_detective', ico: '📊', name: 'Detetive de Load', desc: 'Diferencie gargalo de CPU (R) vs I/O Wait (D) no Load Average.' },
    { id: 'grub_master', ico: '🔑', name: 'Mestre do GRUB', desc: 'Resete senha root via GRUB com touch /.autorelabel.' },
    { id: 'jboss_zero_down', ico: '☕', name: 'Zero Downtime JBoss', desc: 'Colete Thread Dump + GC antes de reiniciar a JVM.' },
    { id: 'selinux_enforcer', ico: '🛡️', name: 'Nunca setenforce 0', desc: 'Libere porta não-padrão com semanage + restorecon + firewalld.' },
    { id: 'flatpak_user', ico: '📦', name: 'Especialista V10', desc: 'Instale Flatpak corretamente com --user como student.' },
    { id: 'redhat_native', ico: '🎩', name: 'Nativo Red Hat', desc: 'Domine auditoria RPM/DNF no RHEL 10 sem cair em hábitos Debian.' },
    { id: 'immutable_breaker', ico: '🔓', name: 'Quebrador de Imutável', desc: 'Desbloqueie arquivos chattr +i, ache SUIDs e domine links/ISO.' },
    { id: 'text_ninja', ico: '🧰', name: 'Ninja de Logs & Tar', desc: 'Domine tail -f, grep -R, dos2unix, iconv, tar/zip e dd.' },
    { id: 'net_detective', ico: '🌐', name: 'Detetive de Rede & HW', desc: 'Domine ss, dig, tcpdump, ethtool, gpg e smartctl no RHEL 10.' },
    { id: 'bug_slayer', ico: '🔍', name: 'Olho de Sênior', desc: 'Resolva 5 desafios no modo Caça ao Bug.' },
    { id: 'sprint_fever', ico: '🔥', name: 'Fever Mode!', desc: 'Atinja combo x5 no Sprint de Reflexo.' },
    { id: 'boss_slayer', ico: '👑', name: 'Chefe da Sala de Guerra', desc: 'Derrote 2 Boss Fights de produção/RHCSA.' },
    { id: 'rhcsa_ready', ico: '🎓', name: 'RHCSA 210+ Pronto!', desc: 'Ultrapasse 210/300 na nota estimada RHCSA V10.' },
  ];

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function defaultState() {
    return {
      xp: 0,
      combo: 1,
      maxCombo: 1,
      streakDays: 1,
      lastActiveDate: todayStr(),
      dailyCount: 0,
      dailyGoal: 5,
      soundEnabled: true,
      completedLessons: {}, // { lessonId: { mastered: bool, ts: number } }
      solvedBugs: {},       // { bugId: true }
      sprintCorrect: 0,
      sprintTotal: 0,
      sprintBestCombo: 0,
      badges: {},           // { badgeId: true }
      rebootsSurvived: 0,
      currentLessonId: 'm1-swap',
      currentCategory: 'storage',
    };
  }

  let state = defaultState();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        state = Object.assign(defaultState(), parsed);
      }
    } catch (_) {
      state = defaultState();
    }
    // Check streak/date rollover
    const today = todayStr();
    if (state.lastActiveDate !== today) {
      const prev = new Date(state.lastActiveDate + 'T00:00:00');
      const now = new Date(today + 'T00:00:00');
      const diffDays = Math.round((now - prev) / 86400000);
      if (diffDays === 1) {
        state.streakDays = (state.streakDays || 1) + 1;
      } else if (diffDays > 1) {
        state.streakDays = 1;
      }
      state.dailyCount = 0;
      state.lastActiveDate = today;
      save();
    }
    if (window.PG2.SoundFX) {
      window.PG2.SoundFX.setEnabled(state.soundEnabled);
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function getRank(xpVal = state.xp) {
    let current = RANKS[0];
    let next = RANKS[1] || null;
    for (let i = 0; i < RANKS.length; i++) {
      if (xpVal >= RANKS[i].minXp) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const pct = next
      ? Math.min(100, Math.round(((xpVal - current.minXp) / (next.minXp - current.minXp)) * 100))
      : 100;
    return { current, next, pct };
  }

  function estimateRhcsaScore() {
    const lessons = window.PG2.LESSONS || [];
    let totalWeight = 0;
    let earnedWeight = 0;
    lessons.forEach((l) => {
      const w = l.rhcsaWeight || 0;
      if (w > 0) {
        totalWeight += w;
        const done = state.completedLessons[l.id];
        if (done) {
          earnedWeight += done.mastered ? w : w * 0.82;
        }
      }
    });
    // Also add up to 24 pts bonus from Bug Hunt & Sprint mastery
    const bugBonus = Math.min(15, Object.keys(state.solvedBugs).length * 1.5);
    const sprintBonus = Math.min(15, state.sprintCorrect * 0.6);
    const baseScore = totalWeight > 0 ? (earnedWeight / totalWeight) * 270 : 0;
    return Math.min(300, Math.round(baseScore + bugBonus + sprintBonus));
  }

  function unlockBadge(id) {
    if (state.badges[id]) return false;
    const def = BADGES.find((b) => b.id === id);
    if (!def) return false;
    state.badges[id] = true;
    save();
    if (window.PG2.showToast) {
      window.PG2.showToast(def.ico, `Conquista Desbloqueada: ${def.name}`, def.desc, 'badge');
    }
    if (window.PG2.SoundFX) window.PG2.SoundFX.levelUp();
    return true;
  }

  function evaluateBadges() {
    const doneIds = Object.keys(state.completedLessons);
    const masteredCount = doneIds.filter((id) => state.completedLessons[id].mastered).length;

    if (doneIds.length >= 1) unlockBadge('first_blood');
    if (masteredCount >= 3) unlockBadge('no_spotter_3');
    if (state.rebootsSurvived >= 1) unlockBadge('reboot_survivor');
    if (state.completedLessons['m1-ghost-disk']) unlockBadge('ghost_hunter');
    if (state.completedLessons['m1-snapshot']) unlockBadge('snapshot_guard');
    if (state.completedLessons['m2-load-avg']) unlockBadge('load_detective');
    if (state.completedLessons['m2-grub']) unlockBadge('grub_master');
    if (state.completedLessons['m4-jboss-dump']) unlockBadge('jboss_zero_down');
    if (state.completedLessons['m4-selinux-http']) unlockBadge('selinux_enforcer');
    if (state.completedLessons['m5-flatpak']) unlockBadge('flatpak_user');
    if (state.completedLessons['m6-rpm-dnf']) unlockBadge('redhat_native');
    if (state.completedLessons['m6-chattr-bits'] && state.completedLessons['m6-links-iso']) unlockBadge('immutable_breaker');
    if (state.completedLessons['m7-logs-text-encoding'] && state.completedLessons['m7-compress-dd-backup']) unlockBadge('text_ninja');
    if (state.completedLessons['m8-net-ss-dns'] && state.completedLessons['m8-tcpdump-ethtool-wget']) unlockBadge('net_detective');
    if (Object.keys(state.solvedBugs).length >= 5) unlockBadge('bug_slayer');
    if (state.sprintBestCombo >= 5 || state.maxCombo >= 5) unlockBadge('sprint_fever');

    const bossCount = doneIds.filter((id) => id.startsWith('boss-')).length;
    if (bossCount >= 2) unlockBadge('boss_slayer');

    if (estimateRhcsaScore() >= 210) unlockBadge('rhcsa_ready');
  }

  function addXP(amount, label = null, isBonus = false) {
    const prevLevel = getRank(state.xp).current.level;
    const mult = state.combo >= 5 ? 2 : state.combo >= 3 ? 1.5 : state.combo >= 2 ? 1.25 : 1;
    const finalXp = Math.round(amount * mult);
    state.xp += finalXp;
    const nextRank = getRank(state.xp).current;
    save();

    if (window.PG2.floatXP) {
      window.PG2.floatXP(label || `+${finalXp} XP${mult > 1 ? ` (x${mult})` : ''}`, isBonus || mult > 1);
    }

    if (nextRank.level > prevLevel) {
      if (window.PG2.SoundFX) window.PG2.SoundFX.levelUp();
      if (window.PG2.launchConfetti) window.PG2.launchConfetti(110);
      if (window.PG2.showToast) {
        window.PG2.showToast('🚀', `LEVEL UP! Nível ${nextRank.level}`, `Novo título: ${nextRank.title}`, 'badge');
      }
    }
    evaluateBadges();
    return finalXp;
  }

  function bumpDaily() {
    const wasBelow = state.dailyCount < state.dailyGoal;
    state.dailyCount += 1;
    save();
    if (wasBelow && state.dailyCount >= state.dailyGoal) {
      if (window.PG2.launchConfetti) window.PG2.launchConfetti(90);
      if (window.PG2.showToast) {
        window.PG2.showToast('🎯', 'Meta Diária Batida!', '5 séries concluídas hoje — dopamina no talo!', 'badge');
      }
    }
  }

  function completeLesson(lessonId, baseXp, mastered) {
    const already = state.completedLessons[lessonId];
    const upgraded = already && !already.mastered && mastered;
    state.completedLessons[lessonId] = {
      mastered: mastered || (already ? already.mastered : false),
      ts: Date.now(),
    };

    if (mastered) {
      state.combo = Math.min(10, state.combo + 1);
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    } else {
      state.combo = 1;
    }

    let earned = 0;
    if (!already) {
      const xpToGrant = mastered ? Math.round(baseXp * 1.5) : baseXp;
      earned = addXP(xpToGrant, mastered ? `+${xpToGrant} XP 🏆 SEM SPOTTER` : `+${xpToGrant} XP`, mastered);
      bumpDaily();
    } else if (upgraded) {
      earned = addXP(Math.round(baseXp * 0.6), `+${Math.round(baseXp * 0.6)} XP ⭐ UPGRADE MAESTRIA`, true);
    }
    evaluateBadges();
    save();
    return { earned, isFirst: !already, upgraded };
  }

  function resetAll() {
    state = defaultState();
    save();
  }

  window.PG2.State = {
    get: () => state,
    load,
    save,
    getRank,
    estimateRhcsaScore,
    addXP,
    bumpDaily,
    completeLesson,
    evaluateBadges,
    unlockBadge,
    resetAll,
    RANKS,
    BADGES,
  };
})();
