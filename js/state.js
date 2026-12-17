/* =====================================================================
   STATE v2 — SRS (1/3/7/21d), CADERNO DE ERROS, RADAR 4 ESTADOS,
   NÍVEIS POR ETAPAS DOMINADAS & TESTE DE NÍVEL (ETAPA 0)
   ===================================================================== */
window.PG2 = window.PG2 || {};

(function () {
  const STORAGE_KEY = 'penguin_gym_linux_2_state_v2';

  // Níveis guiados por ETAPAS DOMINADAS (e não apenas XP bruto!)
  const RANKS = [
    { level: 1, minStages: 0, minXp: 0, title: '🐧 Operador Iniciante', reqText: 'Domine Etapas 1–2' },
    { level: 2, minStages: 2, minXp: 500, title: '🐚 Base Blindada', reqText: 'Domine Etapas 3–4' },
    { level: 3, minStages: 4, minXp: 1200, title: '⚙️ Admin de Serviços', reqText: 'Domine Etapas 5–6' },
    { level: 4, minStages: 6, minXp: 2200, title: '💾 Domador de Storage & Boot', reqText: 'Domine Etapas 7–8' },
    { level: 5, minStages: 8, minXp: 3400, title: '🛡️ Candidato RHCSA', reqText: 'Domine Etapa 9' },
    { level: 6, minStages: 9, minXp: 4800, title: '🩺 SRE / Sysadmin Sênior', reqText: 'Vença a Etapa 10' },
    { level: 7, minStages: 10, minXp: 6500, title: '⚡ Lenda RHEL 10', reqText: 'Trilha Completa!' },
  ];

  const BADGES = [
    { id: 'first_blood', ico: '🩸', name: 'Primeiro Plantão', desc: 'Complete sua primeira missão digitando no Terminal Lab.' },
    { id: 'no_spotter_3', ico: '🏆', name: 'Sem Spotter x3', desc: 'Conclua 3 missões sem abrir Solução.' },
    { id: 'reboot_survivor', ico: '⚡', name: 'Sobrevivente do Reboot', desc: 'Valide persistência real sobrevivendo ao reboot.' },
    { id: 'stage1_master', ico: '🐚', name: 'Alicerce de Aço', desc: 'Conclua todas as missões da Etapa 1 (Shell, Arquivos & Texto).' },
    { id: 'stage2_master', ico: '👥', name: 'Guardião de Permissões', desc: 'Conclua a Etapa 2 (Usuários, Permissões, Sudo & ACL).' },
    { id: 'redhat_native', ico: '🎩', name: 'Nativo Red Hat', desc: 'Domine RPM, DNF e Flatpak --user na Etapa 3.' },
    { id: 'snapshot_guard', ico: '📸', name: 'Guardião do Snapshot', desc: 'Domine criação, risco de 100% Data% e limpeza de LVM Snapshots.' },
    { id: 'grub_master', ico: '🔑', name: 'Mestre do GRUB', desc: 'Resete senha root via rd.break com touch /.autorelabel.' },
    { id: 'selinux_enforcer', ico: '🛡️', name: 'Nunca setenforce 0', desc: 'Conclua as 3 etapas de HTTPD, Firewalld e SELinux Enforcing.' },
    { id: 'ghost_hunter', ico: '👻', name: 'Caçador de Fantasmas', desc: 'Resolva o disco 100% fantasma com lsof +L1 e truncate.' },
    { id: 'load_detective', ico: '📊', name: 'Detetive de Load', desc: 'Diferencie gargalo de CPU (R) vs I/O Wait (D) no Load Average.' },
    { id: 'jboss_zero_down', ico: '☕', name: 'Zero Downtime JBoss', desc: 'Colete Thread Dump + GC antes de reiniciar a JVM.' },
    { id: 'net_detective', ico: '🌐', name: 'Detetive de Rede & SSH', desc: 'Domine ss, dig, nmcli keyfile, tcpdump e SSH sem senha.' },
    { id: 'srs_fixer', ico: '🔁', name: 'Memória de Elefante', desc: 'Fixe 3 objetivos acertando revisões espaçadas.' },
    { id: 'bug_slayer', ico: '🔍', name: 'Olho de Sênior', desc: 'Resolva 5 desafios no modo Caça ao Bug.' },
    { id: 'sprint_fever', ico: '🔥', name: 'Sequência Implacável', desc: 'Atinja 5 acertos seguidos no Sprint de Reflexo.' },
    { id: 'boss_slayer', ico: '👑', name: 'Chefe da Sala de Guerra', desc: 'Derrote 2 Boss Fights integrados na Etapa 10.' },
    { id: 'rhcsa_ready', ico: '🎓', name: 'RHCSA 210+ Fixado!', desc: 'Ultrapasse 210/300 no Radar de Prontidão RHCSA V10.' },
  ];

  // Intervalos SRS em dias (Princípio 8: 1 → 3 → 7 → 21 dias)
  const SRS_INTERVALS = [1, 3, 7, 21];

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
      dailyReviewedToday: false, // 5 min de revisão mantém a ofensiva!
      soundEnabled: true,
      placementDone: false,
      placementStage: 1,
      /**
       * completedLessons[id] = {
       *   status: 'assisted' | 'clean' | 'fixed',
       *   mastered: bool,
       *   openedSolution: bool,
       *   reviewCount: number,
       *   srsStage: number, // index in SRS_INTERVALS
       *   nextReviewAt: number (epoch ms),
       *   ts: number
       * }
       */
      completedLessons: {},
      solvedBugs: {},       // { bugId: { ts, attempts } }
      bugTypeMisses: {},    // { errorType: count } -> prioriza tipos que o aluno mais erra
      errorNotebook: {},    // { key: { key, category, label, tip, count, lastTs } }
      drillStats: {},       // { drillIdx: { streak, nextReviewAt, misses } }
      sprintCorrect: 0,
      sprintTotal: 0,
      sprintBestCombo: 0,
      badges: {},
      rebootsSurvived: 0,
      currentLessonId: 'e1-identidade',
      currentCategory: 'stage1',
      unlockAllCheats: false,
      sprintOnlyDone: true,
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
      state.dailyReviewedToday = false;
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

  /* ---- Contagem de Etapas Dominadas (Core, excluindo opcionais) ---- */
  function getStageStats(stageId) {
    const lessons = (window.PG2.LESSONS || []).filter((l) => l.category === stageId);
    const core = lessons.filter((l) => !l.optional);
    const doneAll = lessons.filter((l) => !!state.completedLessons[l.id]).length;
    const doneCore = core.filter((l) => !!state.completedLessons[l.id]).length;
    const cleanCore = core.filter((l) => {
      const r = state.completedLessons[l.id];
      return r && (r.status === 'clean' || r.status === 'fixed');
    }).length;
    const fixedCore = core.filter((l) => state.completedLessons[l.id]?.status === 'fixed').length;
    const completed = core.length > 0 && doneCore === core.length;
    return { total: lessons.length, coreTotal: core.length, doneAll, doneCore, cleanCore, fixedCore, completed };
  }

  function getDominatedStagesCount() {
    const cats = window.PG2.CATEGORIES || [];
    return cats.filter((c) => getStageStats(c.id).completed).length;
  }

  function getRank() {
    const domStages = getDominatedStagesCount();
    let current = RANKS[0];
    let next = RANKS[1] || null;
    for (let i = 0; i < RANKS.length; i++) {
      if (domStages >= RANKS[i].minStages || state.xp >= RANKS[i].minXp) {
        if (domStages >= RANKS[i].minStages) {
          current = RANKS[i];
          next = RANKS[i + 1] || null;
        }
      }
    }
    const pct = next
      ? Math.min(100, Math.round((domStages / next.minStages) * 100))
      : 100;
    return { current, next, pct, domStages };
  }

  /* ---- Radar RHCSA (0 a 300) com 4 Estados Explicados ---- */
  function getLessonRadarState(lessonId) {
    const rec = state.completedLessons[lessonId];
    if (!rec) return 'unseen';
    if (rec.status === 'fixed' || (rec.reviewCount || 0) >= 3) return 'fixed';
    if (rec.status === 'clean' || rec.mastered) return 'clean';
    return 'assisted';
  }

  function estimateRhcsaScore() {
    const lessons = (window.PG2.LESSONS || []).filter((l) => (l.rhcsaWeight || 0) > 0);
    let totalWeight = 0;
    let earnedWeight = 0;
    const counts = { unseen: 0, assisted: 0, clean: 0, fixed: 0 };

    lessons.forEach((l) => {
      const w = l.rhcsaWeight || 0;
      totalWeight += w;
      const st = getLessonRadarState(l.id);
      counts[st] += 1;
      // Pesos pedagógicos: com ajuda = 45%, sem ajuda = 80%, fixado (3 revisões) = 100%
      if (st === 'fixed') earnedWeight += w * 1.0;
      else if (st === 'clean') earnedWeight += w * 0.8;
      else if (st === 'assisted') earnedWeight += w * 0.45;
    });

    const bugBonus = Math.min(18, Object.keys(state.solvedBugs).length * 1.2);
    const sprintBonus = Math.min(12, state.sprintCorrect * 0.4);
    const baseScore = totalWeight > 0 ? (earnedWeight / totalWeight) * 270 : 0;
    const score = Math.min(300, Math.round(baseScore + bugBonus + sprintBonus));
    return { score, counts, totalObjectives: lessons.length };
  }

  /* ---- Revisões Espaçadas (SRS) ---- */
  function getDueReviews() {
    const now = Date.now();
    const lessons = window.PG2.LESSONS || [];
    return lessons.filter((l) => {
      const r = state.completedLessons[l.id];
      return r && r.nextReviewAt && r.nextReviewAt <= now;
    });
  }

  function recordError(key, category, label, tip) {
    if (!key) return;
    if (!state.errorNotebook[key]) {
      state.errorNotebook[key] = { key, category, label, tip, count: 0, lastTs: 0 };
    }
    state.errorNotebook[key].count += 1;
    state.errorNotebook[key].lastTs = Date.now();
    save();
  }

  function getTopErrors(limit = 8) {
    return Object.values(state.errorNotebook)
      .sort((a, b) => b.count - a.count || b.lastTs - a.lastTs)
      .slice(0, limit);
  }

  function markDailyActivity() {
    state.dailyReviewedToday = true;
    state.lastActiveDate = todayStr();
    save();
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
    const cleanCount = doneIds.filter((id) => {
      const s = getLessonRadarState(id);
      return s === 'clean' || s === 'fixed';
    }).length;
    const fixedCount = doneIds.filter((id) => getLessonRadarState(id) === 'fixed').length;

    if (doneIds.length >= 1) unlockBadge('first_blood');
    if (cleanCount >= 3) unlockBadge('no_spotter_3');
    if (state.rebootsSurvived >= 1) unlockBadge('reboot_survivor');
    if (getStageStats('stage1').completed) unlockBadge('stage1_master');
    if (getStageStats('stage2').completed) unlockBadge('stage2_master');
    if (getStageStats('stage3').completed) unlockBadge('redhat_native');
    if (state.completedLessons['e5-lvm-snap']) unlockBadge('snapshot_guard');
    if (state.completedLessons['e6-grub-reset']) unlockBadge('grub_master');
    if (getStageStats('stage8').completed) unlockBadge('selinux_enforcer');
    if (state.completedLessons['e9-ghost-disk']) unlockBadge('ghost_hunter');
    if (state.completedLessons['e9-load-avg']) unlockBadge('load_detective');
    if (state.completedLessons['e9-jboss-dump']) unlockBadge('jboss_zero_down');
    if (state.completedLessons['e7-net-triage'] && state.completedLessons['e7-ssh-basic']) unlockBadge('net_detective');
    if (fixedCount >= 3) unlockBadge('srs_fixer');
    if (Object.keys(state.solvedBugs).length >= 5) unlockBadge('bug_slayer');
    if (state.sprintBestCombo >= 5 || state.maxCombo >= 5) unlockBadge('sprint_fever');

    const bossCount = doneIds.filter((id) => id.startsWith('boss-')).length;
    if (bossCount >= 2) unlockBadge('boss_slayer');

    if (estimateRhcsaScore().score >= 210) unlockBadge('rhcsa_ready');
  }

  function addXP(amount, label = null, isBonus = false) {
    if (amount <= 0) return 0;
    const prevLevel = getRank().current.level;
    const mult = state.combo >= 5 ? 2 : state.combo >= 3 ? 1.5 : state.combo >= 2 ? 1.25 : 1;
    const finalXp = Math.round(amount * mult);
    state.xp += finalXp;
    markDailyActivity();
    const nextRank = getRank().current;
    save();

    if (window.PG2.floatXP) {
      window.PG2.floatXP(label || `+${finalXp} XP${mult > 1 ? ` (x${mult})` : ''}`, isBonus || mult > 1);
    }

    if (nextRank.level > prevLevel) {
      if (window.PG2.SoundFX) window.PG2.SoundFX.levelUp();
      if (window.PG2.launchConfetti) window.PG2.launchConfetti(110);
      if (window.PG2.showToast) {
        window.PG2.showToast('🚀', `NOVO NÍVEL ${nextRank.level}!`, `Etapas dominadas: ${nextRank.title}`, 'badge');
      }
    }
    evaluateBadges();
    return finalXp;
  }

  function bumpDaily() {
    const wasBelow = state.dailyCount < state.dailyGoal;
    state.dailyCount += 1;
    markDailyActivity();
    save();
    if (wasBelow && state.dailyCount >= state.dailyGoal) {
      if (window.PG2.launchConfetti) window.PG2.launchConfetti(90);
      if (window.PG2.showToast) {
        window.PG2.showToast('🎯', 'Meta Diária Batida!', '5 treinos/revisões concluídos hoje!', 'badge');
      }
    }
  }

  function completeLesson(lessonId, baseXp, openedSolution, isDemoMode = false) {
    if (isDemoMode) {
      return { earned: 0, isFirst: false, upgraded: false, isReview: false, nextDays: 0, demo: true };
    }
    const already = state.completedLessons[lessonId];
    const cleanNow = !openedSolution;
    const now = Date.now();
    const DAY = 86400000;

    let reviewCount = already ? (already.reviewCount || 0) : 0;
    let srsStage = already ? (already.srsStage || 0) : 0;
    let status = already ? already.status : (cleanNow ? 'clean' : 'assisted');

    let earned = 0;
    let isReview = false;
    let upgraded = false;

    if (!already) {
      // Primeira conclusão
      srsStage = 0;
      const nextDays = openedSolution ? 1 : SRS_INTERVALS[0]; // Se abriu solução, volta em 24h!
      state.completedLessons[lessonId] = {
        status: cleanNow ? 'clean' : 'assisted',
        mastered: cleanNow,
        openedSolution,
        reviewCount: cleanNow ? 1 : 0,
        srsStage,
        nextReviewAt: now + nextDays * DAY,
        ts: now,
      };
      if (cleanNow) {
        state.combo = Math.min(10, state.combo + 1);
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      } else {
        state.combo = 1;
      }
      const xpToGrant = cleanNow ? Math.round(baseXp * 1.5) : baseXp;
      earned = addXP(xpToGrant, cleanNow ? `+${xpToGrant} XP 🏆 SEM SPOTTER` : `+${xpToGrant} XP`, cleanNow);
      bumpDaily();
      evaluateBadges();
      save();
      return { earned, isFirst: true, upgraded: false, isReview: false, nextDays };
    }

    // Re-execução / Revisão Espaçada (valor maior ao refazer sem ajuda!)
    isReview = true;
    if (cleanNow) {
      reviewCount += 1;
      srsStage = Math.min(SRS_INTERVALS.length - 1, srsStage + 1);
      status = reviewCount >= 3 ? 'fixed' : 'clean';
      upgraded = already.status === 'assisted' || (status === 'fixed' && already.status !== 'fixed');
      state.combo = Math.min(10, state.combo + 1);
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;
    } else {
      // Abriu solução na revisão -> reseta intervalo para 24h!
      srsStage = 0;
      state.combo = 1;
    }

    const nextDays = cleanNow ? SRS_INTERVALS[srsStage] : 1;
    state.completedLessons[lessonId] = {
      status,
      mastered: status === 'clean' || status === 'fixed',
      openedSolution,
      reviewCount,
      srsStage,
      nextReviewAt: now + nextDays * DAY,
      ts: now,
    };

    // Princípio de Fixação: refazer sem ajuda dá XP alto (recompensa a repetição real!)
    if (cleanNow) {
      const revXp = Math.round(baseXp * (status === 'fixed' ? 1.8 : 1.25));
      earned = addXP(revXp, status === 'fixed' ? `+${revXp} XP 🧠 OBJETIVO FIXADO!` : `+${revXp} XP 🔁 REVISÃO LIMPA`, true);
      bumpDaily();
    }

    evaluateBadges();
    save();
    return { earned, isFirst: false, upgraded, isReview, nextDays, status };
  }

  function applyPlacementResult(targetStageNum) {
    state.placementDone = true;
    state.placementStage = targetStageNum;
    const stageId = `stage${targetStageNum}`;
    const first = (window.PG2.LESSONS || []).find((l) => l.category === stageId);
    if (first) {
      state.currentLessonId = first.id;
      state.currentCategory = stageId;
    }
    save();
  }

  function resetAll() {
    state = defaultState();
    save();
  }

  window.PG2.State = {
    get: () => state,
    load,
    save,
    getStageStats,
    getDominatedStagesCount,
    getRank,
    getLessonRadarState,
    estimateRhcsaScore,
    getDueReviews,
    recordError,
    getTopErrors,
    markDailyActivity,
    addXP,
    bumpDaily,
    completeLesson,
    applyPlacementResult,
    evaluateBadges,
    unlockBadge,
    resetAll,
    RANKS,
    BADGES,
    SRS_INTERVALS,
  };
})();
