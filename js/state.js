/* =====================================================================
   STATE v3 — MIGRAÇÃO VERSIONADA & REVERSÍVEL (v2→v3), SRS ADAPTATIVO,
   RADAR DUPLO (EX200 vs COMPLEMENTAR + SRE ISOLADO), CADERNO DE ERROS
   DEDUPLICADO, DAILY PING NÃO-BLOQUEANTE & TELEMETRIA LOCAL
   ===================================================================== */
window.PG2 = window.PG2 || {};

(function () {
  const LEGACY_STORAGE_KEY = 'penguin_gym_linux_2_state_v2';
  const BACKUP_STORAGE_KEY = 'penguin_gym_linux_2_state_v2_backup';
  const STORAGE_KEY = 'penguin_gym_linux_2_state_v3';
  const SCHEMA_VERSION = 3;

  // Níveis guiados por ETAPAS PRINCIPAIS DOMINADAS (excluindo trilha opcional SRE!)
  const RANKS = [
    { level: 1, minStages: 0, minXp: 0, title: '🐧 Operador Iniciante', reqText: 'Domine Etapas 1–2' },
    { level: 2, minStages: 2, minXp: 600, title: '🐚 Base Blindada', reqText: 'Domine Etapas 3–4' },
    { level: 3, minStages: 4, minXp: 1500, title: '⚙️ Admin de Serviços', reqText: 'Domine Etapas 5–6' },
    { level: 4, minStages: 6, minXp: 2800, title: '💾 Domador de Storage & Rede', reqText: 'Domine Etapas 7–8' },
    { level: 5, minStages: 8, minXp: 4200, title: '🛡️ Especialista SELinux & Boot', reqText: 'Domine Etapa 9' },
    { level: 6, minStages: 9, minXp: 5600, title: '🩺 Sysadmin Sênior Linux', reqText: 'Vença a Etapa 10' },
    { level: 7, minStages: 10, minXp: 7500, title: '⚡ Lenda RHEL 10', reqText: 'Trilha Principal Completa!' },
  ];

  // Conquistas da Trilha Principal + Conquistas Isoladas SRE (track: 'sre')
  const BADGES = [
    { id: 'first_blood', ico: '🩸', name: 'Primeiro Plantão', desc: 'Conclua sua primeira missão no Terminal Lab.', track: 'core' },
    { id: 'no_spotter_3', ico: '🏆', name: 'Sem Ajuda x3', desc: 'Conclua 3 missões sem abrir Solução.', track: 'core' },
    { id: 'reboot_survivor', ico: '⚡', name: 'Sobrevivente do Reboot', desc: 'Prove persistência real sobrevivendo ao reboot.', track: 'core' },
    { id: 'stage1_master', ico: '🐚', name: 'Alicerce de Aço', desc: 'Conclua todas as 13 missões da Etapa 1 (Shell & Fluxo).', track: 'core' },
    { id: 'stage2_master', ico: '👥', name: 'Guardião de Identidades', desc: 'Conclua a Etapa 2 (Identidades, Permissões, Sudo & ACL).', track: 'core' },
    { id: 'redhat_native', ico: '🎩', name: 'Nativo Red Hat', desc: 'Conclua a Etapa 3 (DNF, RPM & Flatpak).', track: 'core' },
    { id: 'snapshot_guard', ico: '📸', name: 'Guardião do Snapshot', desc: 'Conclua M49 (Snapshot LVM COW vs Thin).', track: 'core' },
    { id: 'grub_master', ico: '🔑', name: 'Mestre do GRUB', desc: 'Conclua M68 (Reset root via rd.break + /.autorelabel).', track: 'core' },
    { id: 'selinux_enforcer', ico: '🛡️', name: 'Defesa em Camadas', desc: 'Conclua toda a Etapa 7 (SELinux Enforcing, Booleans & firewalld).', track: 'core' },
    { id: 'ghost_hunter', ico: '👻', name: 'Caçador de Fantasmas', desc: 'Conclua M69 (Disco 100% Fantasma com lsof +L1).', track: 'core' },
    { id: 'load_detective', ico: '📊', name: 'Detetive de Load', desc: 'Conclua M71 (CPU estado R vs I/O estado D).', track: 'core' },
    { id: 'net_detective', ico: '🌐', name: 'Engenheiro de Rede RHEL 10', desc: 'Conclua M51, M52 (IPv4+IPv6) e M53 (SSH por chave).', track: 'core' },
    { id: 'srs_fixer', ico: '🔁', name: 'Retenção Real', desc: 'Retenha 3 objetivos em revisões espaçadas sem ajuda.', track: 'core' },
    { id: 'bug_slayer', ico: '🔍', name: 'Olho de Sênior', desc: 'Resolva 6 desafios no modo Caça ao Bug.', track: 'core' },
    { id: 'sprint_fever', ico: '🔥', name: 'Sequência Implacável', desc: 'Atinja 5 acertos seguidos no Sprint Reflexo.', track: 'core' },
    { id: 'boss_slayer', ico: '👑', name: 'Chefe da Sala de Guerra', desc: 'Derrote 2 Boss Fights integrados na Etapa 10.', track: 'core' },
    { id: 'ex200_high', ico: '🎓', name: 'Cobertura EX200 Forte', desc: 'Alcance ≥70% de cobertura executada sem ajuda nos objetivos EX200.', track: 'core' },
    // Conquistas isoladas da Especialização Opcional SRE/Middleware
    { id: 'sre_hardware', ico: '🔧', name: '[SRE] Auditor Bare-Metal', desc: 'Conclua E01 (Auditoria Física de Hardware & SMART).', track: 'sre' },
    { id: 'sre_jboss', ico: '☕', name: '[SRE] Evidência Antes do Restart', desc: 'Conclua E02 e E03 (JBoss + Thread Dumps + GC).', track: 'sre' },
    { id: 'sre_boss', ico: '🚨', name: '[SRE] Veterano do Plantão 03h', desc: 'Conclua E05 (Boss SRE Plantão 03h).', track: 'sre' },
  ];

  // Intervalos SRS iniciais em dias (adaptativos por acerto/erro)
  const SRS_INTERVALS = [1, 3, 7, 21];

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function defaultState() {
    return {
      schemaVersion: SCHEMA_VERSION,
      xp: 0,
      sreXp: 0,
      combo: 1,
      maxCombo: 1,
      streakDays: 1,
      lastActiveDate: todayStr(),
      dailyCount: 0,
      dailyGoal: 5,
      dailyReviewedToday: false,
      soundEnabled: true,
      placementDone: false,
      placementStage: 1,
      placementGaps: [], // Competências recomendadas para revisão
      /**
       * completedLessons[id] = {
       *   status: 'validate_prior' | 'assisted' | 'clean' | 'reviewing' | 'fixed',
       *   mastered: bool,
       *   openedSolution: bool,
       *   reviewCount: number,
       *   srsStage: number,
       *   nextReviewAt: number (epoch ms),
       *   ts: number,
       *   attempts: number,
       *   migratedFrom?: string,
       * }
       */
      completedLessons: {},
      legacyHistory: {}, // Preserva histórico bruto de IDs antigos sem duplicar XP
      migrationReport: null,
      solvedBugs: {},
      bugTypeMisses: {},
      errorNotebook: {}, // Deduplicado por key
      drillStats: {},
      sprintCorrect: 0,
      sprintTotal: 0,
      sprintBestCombo: 0,
      sprintTimerMode: 'normal', // 'off' | 'normal' | 'fast' (acessibilidade + fluência!)
      sprintOnlyDone: true,
      badges: {},
      rebootsSurvived: 0,
      currentLessonId: 'M01',
      currentCategory: 'stage1',
      unlockAllCheats: false,
      dailyPing: {
        date: '',
        dismissed: false,
        completedIds: [],
      },
      telemetry: {
        cleanCompletions: 0,
        assistedCompletions: 0,
        solutionReopens: 0,
        reviewSuccesses: 0,
        reviewFailures: 0,
        bossVariantWins: 0,
        missionDurationsSec: [],
        errorByCompetency: {},
      },
      exam04: {
        checkedItems: {},
        solvedBugs: {},
        masteredDrills: {},
        theoryScores: {},
        practicalScores: {},
        variant: 'A',
        manOnlyMode: false,
        dailyNotes: [],
      },
    };
  }

  let state = defaultState();

  /* ---- Migração Versionada, Idempotente e Reversível (v2 → v3) ---- */
  function migrateFromLegacy(legacyObj) {
    const next = defaultState();
    const map = window.PG2.LEGACY_TO_NEW_MAP || {};
    let migratedCount = 0;
    let splitPendingCount = 0;
    let skippedCount = 0;

    // Preserva XP total, datas, ofensiva, bugs, erros, badges compatíveis e histórico bruto
    next.xp = legacyObj.xp || 0;
    next.maxCombo = legacyObj.maxCombo || 1;
    next.streakDays = legacyObj.streakDays || 1;
    next.lastActiveDate = legacyObj.lastActiveDate || todayStr();
    next.soundEnabled = legacyObj.soundEnabled !== undefined ? legacyObj.soundEnabled : true;
    next.placementDone = Boolean(legacyObj.placementDone);
    next.rebootsSurvived = legacyObj.rebootsSurvived || 0;
    next.sprintCorrect = legacyObj.sprintCorrect || 0;
    next.sprintTotal = legacyObj.sprintTotal || 0;
    next.sprintBestCombo = legacyObj.sprintBestCombo || 0;
    next.errorNotebook = legacyObj.errorNotebook || {};
    next.bugTypeMisses = legacyObj.bugTypeMisses || {};
    next.solvedBugs = legacyObj.solvedBugs || {};
    next.legacyHistory = legacyObj.completedLessons || {};

    const oldCompleted = legacyObj.completedLessons || {};
    Object.entries(oldCompleted).forEach(([oldId, rec]) => {
      const entry = map[oldId];
      if (!entry) {
        skippedCount += 1;
        return;
      }
      if (entry.split) {
        // Regra 13.2: missões divididas NÃO promovem automaticamente os filhos a Retido!
        entry.targets.forEach((newId) => {
          if (!next.completedLessons[newId]) {
            next.completedLessons[newId] = {
              status: 'validate_prior',
              mastered: false,
              openedSolution: Boolean(rec.openedSolution),
              reviewCount: 0,
              srsStage: 0,
              nextReviewAt: Date.now(),
              ts: rec.ts || Date.now(),
              attempts: 1,
              migratedFrom: oldId,
            };
            splitPendingCount += 1;
          }
        });
      } else {
        const newId = entry.targets[0];
        if (!next.completedLessons[newId]) {
          // Regra 13.3: conclusão antiga NÃO é promovida automaticamente a 'fixed' (Retido)
          const migratedStatus = rec.openedSolution ? 'assisted' : 'clean';
          next.completedLessons[newId] = {
            status: migratedStatus,
            mastered: migratedStatus === 'clean',
            openedSolution: Boolean(rec.openedSolution),
            reviewCount: migratedStatus === 'clean' ? 1 : 0,
            srsStage: 0,
            nextReviewAt: rec.nextReviewAt || (Date.now() + 86400000),
            ts: rec.ts || Date.now(),
            attempts: 1,
            migratedFrom: oldId,
          };
          migratedCount += 1;
        }
      }
    });

    next.migrationReport = {
      fromVersion: 2,
      toVersion: SCHEMA_VERSION,
      migratedAt: new Date().toISOString(),
      migratedCount,
      splitPendingCount,
      skippedCount,
      canRollback: true,
    };
    return next;
  }

  function load() {
    try {
      const rawV3 = localStorage.getItem(STORAGE_KEY);
      if (rawV3) {
        const parsed = JSON.parse(rawV3);
        state = Object.assign(defaultState(), parsed);
        state.telemetry = Object.assign(defaultState().telemetry, parsed.telemetry || {});
        state.dailyPing = Object.assign(defaultState().dailyPing, parsed.dailyPing || {});
        state.exam04 = Object.assign(defaultState().exam04, parsed.exam04 || {});
        state.exam04.checkedItems = Object.assign({}, state.exam04.checkedItems || {});
        state.exam04.solvedBugs = Object.assign({}, state.exam04.solvedBugs || {});
        state.exam04.masteredDrills = Object.assign({}, state.exam04.masteredDrills || {});
        state.exam04.theoryScores = Object.assign({}, state.exam04.theoryScores || {});
        state.exam04.practicalScores = Object.assign({}, state.exam04.practicalScores || {});
        state.exam04.dailyNotes = Array.isArray(state.exam04.dailyNotes) ? state.exam04.dailyNotes : [];
      } else {
        const rawV2 = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (rawV2) {
          // Backup reversível antes de migrar
          localStorage.setItem(BACKUP_STORAGE_KEY, rawV2);
          state = migrateFromLegacy(JSON.parse(rawV2));
          save();
        } else {
          state = defaultState();
        }
      }
    } catch (_) {
      state = defaultState();
    }

    // Garante currentLessonId válido na trilha atual
    const allLessons = window.PG2.LESSONS || [];
    if (allLessons.length && !allLessons.some((l) => l.id === state.currentLessonId)) {
      state.currentLessonId = allLessons[0].id;
      state.currentCategory = allLessons[0].category;
    }

    // Atualiza data ativa sem punir ou zerar progresso (Regra 12.5)
    const today = todayStr();
    if (state.lastActiveDate !== today) {
      const prev = new Date(state.lastActiveDate + 'T00:00:00');
      const now = new Date(today + 'T00:00:00');
      const diffDays = Math.round((now - prev) / 86400000);
      if (diffDays === 1) state.streakDays = (state.streakDays || 1) + 1;
      else if (diffDays > 1) state.streakDays = 1;
      state.dailyCount = 0;
      state.dailyReviewedToday = false;
      state.lastActiveDate = today;
      save();
    }

    if (window.PG2.SoundFX) window.PG2.SoundFX.setEnabled(state.soundEnabled);
  }

  function rollbackMigration() {
    try {
      const backup = localStorage.getItem(BACKUP_STORAGE_KEY);
      if (!backup) return false;
      localStorage.setItem(LEGACY_STORAGE_KEY, backup);
      localStorage.removeItem(STORAGE_KEY);
      state = defaultState();
      return true;
    } catch (_) {
      return false;
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  /* ---- Contagem por Etapa e Trilha SRE Isolada ---- */
  function getStageStats(stageId) {
    const lessons = (window.PG2.LESSONS || []).filter((l) => l.category === stageId);
    const done = lessons.filter((l) => {
      const st = getLessonRadarState(l.id);
      return st === 'assisted' || st === 'clean' || st === 'reviewing' || st === 'fixed';
    }).length;
    const clean = lessons.filter((l) => {
      const st = getLessonRadarState(l.id);
      return st === 'clean' || st === 'reviewing' || st === 'fixed';
    }).length;
    const fixed = lessons.filter((l) => getLessonRadarState(l.id) === 'fixed').length;
    const pendingValidation = lessons.filter((l) => getLessonRadarState(l.id) === 'validate_prior').length;
    const completed = lessons.length > 0 && done === lessons.length;
    return { total: lessons.length, coreTotal: lessons.length, doneAll: done, doneCore: done, cleanCore: clean, fixedCore: fixed, pendingValidation, completed };
  }

  function getDominatedStagesCount() {
    return (window.PG2.CATEGORIES || []).filter((c) => getStageStats(c.id).completed).length;
  }

  function getRank() {
    const domStages = getDominatedStagesCount();
    let current = RANKS[0];
    let next = RANKS[1] || null;
    for (let i = 0; i < RANKS.length; i++) {
      if (domStages >= RANKS[i].minStages) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const pct = next ? Math.min(100, Math.round((domStages / next.minStages) * 100)) : 100;
    return { current, next, pct, domStages };
  }

  /* ---- Estados de Aprendizagem (Seção 11.1) ---- */
  function getLessonRadarState(lessonId) {
    const rec = state.completedLessons[lessonId];
    if (!rec) return 'unseen';
    if (rec.status === 'validate_prior') return 'validate_prior';
    if (rec.status === 'fixed' || (rec.reviewCount || 0) >= 3) return 'fixed';
    if (rec.status === 'clean' || rec.mastered) {
      if (rec.nextReviewAt && rec.nextReviewAt <= Date.now()) return 'reviewing';
      return 'clean';
    }
    return 'assisted';
  }

  /* ---- Radar A: Cobertura Oficial EX200 (Separado!) ---- */
  function getEx200Radar() {
    const exLessons = (window.PG2.CORE_LESSONS || []).filter((l) => l.isEx200);
    let totalWeight = 0;
    let earnedWeight = 0;
    const counts = { unseen: 0, validate_prior: 0, assisted: 0, clean: 0, reviewing: 0, fixed: 0 };

    exLessons.forEach((l) => {
      const w = l.rhcsaWeight || 10;
      totalWeight += w;
      const st = getLessonRadarState(l.id);
      counts[st] = (counts[st] || 0) + 1;
      if (st === 'fixed') earnedWeight += w * 1.0;
      else if (st === 'clean' || st === 'reviewing') earnedWeight += w * 0.8;
      else if (st === 'assisted') earnedWeight += w * 0.4;
      else if (st === 'validate_prior') earnedWeight += w * 0.25;
    });

    const internalIndex = totalWeight > 0 ? Math.min(300, Math.round((earnedWeight / totalWeight) * 300)) : 0;
    const cleanOrFixed = counts.clean + counts.reviewing + counts.fixed;
    const cleanPct = exLessons.length ? Math.round((cleanOrFixed / exLessons.length) * 100) : 0;

    // Por objetivo EX200 oficial (Seção 3)
    const byObjective = (window.PG2.EX200_OBJECTIVES || []).map((obj) => {
      const linked = exLessons.filter((l) => (l.objectiveIds || []).includes(obj.id));
      const doneClean = linked.filter((l) => ['clean', 'reviewing', 'fixed'].includes(getLessonRadarState(l.id))).length;
      const retained = linked.filter((l) => getLessonRadarState(l.id) === 'fixed').length;
      return { ...obj, total: linked.length, doneClean, retained, missions: linked.map((l) => l.id) };
    });

    return {
      score: internalIndex, // índice interno 0–300 (NÃO é nota oficial Red Hat!)
      cleanPct,
      counts,
      totalObjectives: exLessons.length,
      byObjective,
    };
  }

  /* ---- Radar B: Administração Linux Complementar (Separado!) ---- */
  function getComplementaryRadar() {
    const compLessons = (window.PG2.CORE_LESSONS || []).filter((l) => !l.isEx200);
    const counts = { unseen: 0, validate_prior: 0, assisted: 0, clean: 0, reviewing: 0, fixed: 0 };
    compLessons.forEach((l) => {
      const st = getLessonRadarState(l.id);
      counts[st] = (counts[st] || 0) + 1;
    });
    const done = counts.assisted + counts.clean + counts.reviewing + counts.fixed;
    return { total: compLessons.length, done, counts };
  }

  /* ---- Trilha C: Especialização Opcional SRE/Middleware (Isolada!) ---- */
  function getSreTrackStats() {
    const sre = window.PG2.SRE_LESSONS || [];
    const done = sre.filter((l) => ['assisted', 'clean', 'reviewing', 'fixed'].includes(getLessonRadarState(l.id))).length;
    const clean = sre.filter((l) => ['clean', 'reviewing', 'fixed'].includes(getLessonRadarState(l.id))).length;
    return { total: sre.length, done, clean, sreXp: state.sreXp || 0 };
  }

  // Alias compatível com código que chama estimateRhcsaScore()
  function estimateRhcsaScore() {
    return getEx200Radar();
  }

  /* ---- Revisões Espaçadas (SRS Adaptativo) ---- */
  function getDueReviews() {
    const now = Date.now();
    return (window.PG2.LESSONS || []).filter((l) => {
      const r = state.completedLessons[l.id];
      return r && (r.status === 'validate_prior' || (r.nextReviewAt && r.nextReviewAt <= now));
    });
  }

  function recordReviewFailure(lessonId) {
    const rec = state.completedLessons[lessonId];
    if (!rec) return;
    rec.srsStage = Math.max(0, (rec.srsStage || 0) - 1);
    rec.nextReviewAt = Date.now() + 12 * 3600 * 1000; // reagenda em 12h sem apagar histórico
    if (rec.status === 'fixed') rec.status = 'reviewing';
    state.telemetry.reviewFailures = (state.telemetry.reviewFailures || 0) + 1;
    save();
  }

  function recordSolutionOpen(lessonId) {
    state.telemetry.solutionReopens = (state.telemetry.solutionReopens || 0) + 1;
    const rec = state.completedLessons[lessonId];
    if (rec) {
      rec.nextReviewAt = Date.now() + 86400000; // volta em ~24h para tentativa independente
    }
    save();
  }

  /* ---- Caderno de Erros Deduplicado (Seção 11.4) ---- */
  function recordError(key, category, label, tip, extra = {}) {
    if (!key) return;
    if (!state.errorNotebook[key]) {
      state.errorNotebook[key] = {
        key,
        category: category || 'Geral',
        label,
        tip,
        impact: extra.impact || 'Impacto simulado registrado no laboratório.',
        relatedMissionId: extra.relatedMissionId || state.currentLessonId || 'M01',
        count: 0,
        lastTs: 0,
      };
    }
    state.errorNotebook[key].count += 1;
    state.errorNotebook[key].lastTs = Date.now();
    if (extra.relatedMissionId) state.errorNotebook[key].relatedMissionId = extra.relatedMissionId;
    state.telemetry.errorByCompetency[category || 'Geral'] = (state.telemetry.errorByCompetency[category || 'Geral'] || 0) + 1;
    save();
  }

  function getTopErrors(limit = 10) {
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
    const coreIds = (window.PG2.CORE_LESSONS || []).map((l) => l.id);
    const doneCore = coreIds.filter((id) => ['assisted', 'clean', 'reviewing', 'fixed'].includes(getLessonRadarState(id)));
    const cleanCore = coreIds.filter((id) => ['clean', 'reviewing', 'fixed'].includes(getLessonRadarState(id)));
    const fixedCore = coreIds.filter((id) => getLessonRadarState(id) === 'fixed');

    if (doneCore.length >= 1) unlockBadge('first_blood');
    if (cleanCore.length >= 3) unlockBadge('no_spotter_3');
    if (state.rebootsSurvived >= 1) unlockBadge('reboot_survivor');
    if (getStageStats('stage1').completed) unlockBadge('stage1_master');
    if (getStageStats('stage2').completed) unlockBadge('stage2_master');
    if (getStageStats('stage3').completed) unlockBadge('redhat_native');
    if (doneCore.includes('M49')) unlockBadge('snapshot_guard');
    if (doneCore.includes('M68')) unlockBadge('grub_master');
    if (getStageStats('stage7').completed) unlockBadge('selinux_enforcer');
    if (doneCore.includes('M69')) unlockBadge('ghost_hunter');
    if (doneCore.includes('M71')) unlockBadge('load_detective');
    if (doneCore.includes('M51') && doneCore.includes('M52') && doneCore.includes('M53')) unlockBadge('net_detective');
    if (fixedCore.length >= 3) unlockBadge('srs_fixer');
    if (Object.keys(state.solvedBugs).length >= 6) unlockBadge('bug_slayer');
    if (state.sprintBestCombo >= 5) unlockBadge('sprint_fever');
    if (['M75', 'M76', 'M77', 'M78', 'M79'].filter((id) => doneCore.includes(id)).length >= 2) unlockBadge('boss_slayer');
    if (getEx200Radar().cleanPct >= 70) unlockBadge('ex200_high');

    // Conquistas isoladas da trilha opcional SRE
    const isSreDone = (id) => ['assisted', 'clean', 'reviewing', 'fixed'].includes(getLessonRadarState(id));
    if (isSreDone('E01')) unlockBadge('sre_hardware');
    if (isSreDone('E02') && isSreDone('E03')) unlockBadge('sre_jboss');
    if (isSreDone('E05')) unlockBadge('sre_boss');
  }

  function addXP(amount, label = null, isBonus = false, trackOrIsSre = false) {
    if (amount <= 0) return 0;
    const track = trackOrIsSre === true ? 'sre' : (typeof trackOrIsSre === 'string' ? trackOrIsSre : 'core');
    if (track === 'sre') {
      state.sreXp = (state.sreXp || 0) + amount;
      markDailyActivity();
      save();
      if (window.PG2.floatXP) window.PG2.floatXP(label || `+${amount} SRE XP`, true);
      evaluateBadges();
      return amount;
    }
    if (track === 'exam04') {
      const ex = ensureExam04();
      ex.xp = (ex.xp || 0) + amount;
      markDailyActivity();
      save();
      if (window.PG2.floatXP) window.PG2.floatXP(label || `+${amount} S1 XP`, true);
      return amount;
    }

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
      if (window.PG2.launchConfetti) window.PG2.launchConfetti(100);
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
      if (window.PG2.launchConfetti) window.PG2.launchConfetti(80);
      if (window.PG2.showToast) {
        window.PG2.showToast('🎯', 'Meta Diária Batida!', '5 treinos/revisões concluídos hoje!', 'badge');
      }
    }
  }

  function completeLesson(lessonId, baseXp, openedSolution, isDemoMode = false, elapsedSec = 0) {
    if (isDemoMode) {
      return { earned: 0, isFirst: false, upgraded: false, isReview: false, nextDays: 0, demo: true };
    }
    const lesson = (window.PG2.LESSONS || []).find((l) => l.id === lessonId);
    const isSre = Boolean(lesson && lesson.track === 'sre');
    const isExam04 = Boolean(lesson && lesson.track === 'exam04');
    const isOptionalTrack = isSre || isExam04;
    const xpTrack = isExam04 ? 'exam04' : isSre ? 'sre' : 'core';
    const xpTag = isExam04 ? 'S1 ' : isSre ? 'SRE ' : '';
    const already = state.completedLessons[lessonId];
    const wasRealDone = already && already.status !== 'validate_prior';
    const cleanNow = !openedSolution;
    const now = Date.now();
    const DAY = 86400000;

    if (elapsedSec > 5 && elapsedSec < 7200) {
      state.telemetry.missionDurationsSec.push(Math.round(elapsedSec));
      if (state.telemetry.missionDurationsSec.length > 200) state.telemetry.missionDurationsSec.shift();
    }
    if (cleanNow) state.telemetry.cleanCompletions += 1;
    else state.telemetry.assistedCompletions += 1;
    if (lesson && lesson.hasVariants && cleanNow) state.telemetry.bossVariantWins += 1;

    // Auto-sincroniza progresso da trilha Avaliação 04/01 (S1-01..S1-14)
    if (lessonId && lessonId.startsWith('S1-')) {
      const ex = ensureExam04();
      ex.checkedItems[`mission:${lessonId}`] = true;
      if (lessonId === 'S1-13' && cleanNow) {
        ex.checkedItems['crit:2'] = true;
      }
      if (lessonId === 'S1-14') {
        const v = ex.variant || 'A';
        recordExam04PracticalScore(v, 60);
      }
      if (ex.manOnlyMode && lesson && lesson.supportsManOnly && cleanNow) {
        baseXp = Math.round(baseXp * 1.25);
      }
    }

    if (!wasRealDone) {
      const nextDays = openedSolution ? 1 : SRS_INTERVALS[0];
      state.completedLessons[lessonId] = {
        status: cleanNow ? 'clean' : 'assisted',
        mastered: cleanNow,
        openedSolution,
        reviewCount: cleanNow ? 1 : 0,
        srsStage: 0,
        nextReviewAt: now + nextDays * DAY,
        ts: now,
        attempts: (already?.attempts || 0) + 1,
        migratedFrom: already?.migratedFrom,
      };
      if (!isOptionalTrack) {
        if (cleanNow) {
          state.combo = Math.min(10, state.combo + 1);
          if (state.combo > state.maxCombo) state.maxCombo = state.combo;
        } else {
          state.combo = 1;
        }
      }
      // Regra 12.1–12.2: Vitória Assistida dá progresso parcial; sucesso independente dá bônus maior
      const xpToGrant = cleanNow ? Math.round(baseXp * 1.5) : Math.round(baseXp * 0.65);
      const earned = addXP(
        xpToGrant,
        cleanNow ? `+${xpToGrant} ${xpTag}XP 🏆 SEM AJUDA` : `+${xpToGrant} ${xpTag}XP (Assistido)`,
        cleanNow,
        xpTrack
      );
      bumpDaily();
      evaluateBadges();
      save();
      return { earned, isFirst: true, upgraded: false, isReview: false, nextDays, status: state.completedLessons[lessonId].status };
    }

    // Re-execução / Revisão Espaçada
    let reviewCount = already.reviewCount || 0;
    let srsStage = already.srsStage || 0;
    let status = already.status;
    let upgraded = false;

    if (cleanNow) {
      reviewCount += 1;
      srsStage = Math.min(SRS_INTERVALS.length - 1, srsStage + 1);
      status = reviewCount >= 3 ? 'fixed' : 'clean';
      upgraded = already.status === 'assisted' || (status === 'fixed' && already.status !== 'fixed');
      state.telemetry.reviewSuccesses += 1;
      if (!isOptionalTrack) {
        state.combo = Math.min(10, state.combo + 1);
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;
      }
    } else {
      srsStage = 0;
      if (!isOptionalTrack) state.combo = 1;
    }

    const nextDays = cleanNow ? SRS_INTERVALS[srsStage] : 1;
    state.completedLessons[lessonId] = {
      ...already,
      status,
      mastered: status === 'clean' || status === 'fixed',
      openedSolution,
      reviewCount,
      srsStage,
      nextReviewAt: now + nextDays * DAY,
      ts: now,
      attempts: (already.attempts || 1) + 1,
    };

    let earned = 0;
    if (cleanNow) {
      const revXp = Math.round(baseXp * (status === 'fixed' ? 1.8 : 1.25));
      earned = addXP(
        revXp,
        status === 'fixed' ? `+${revXp} ${xpTag}XP 🧠 RETIDO!` : `+${revXp} ${xpTag}XP 🔁 REVISÃO SEM AJUDA`,
        true,
        xpTrack
      );
      bumpDaily();
    }

    evaluateBadges();
    save();
    return { earned, isFirst: false, upgraded, isReview: true, nextDays, status };
  }

  /* ---- Diagnóstico Etapa 0 (Sem pular etapas só por nota!) ---- */
  function applyPlacementResult(targetStageNum, gaps = []) {
    state.placementDone = true;
    state.placementStage = targetStageNum;
    state.placementGaps = gaps;
    const stageId = `stage${targetStageNum}`;
    const first = (window.PG2.CORE_LESSONS || []).find((l) => l.category === stageId);
    if (first) {
      state.currentLessonId = first.id;
      state.currentCategory = stageId;
    }
    save();
  }

  /* ---- Daily Ping (3 perguntas curtas, nunca bloqueante) ---- */
  function isDailyPingAvailable() {
    const today = todayStr();
    if (state.dailyPing.date !== today) return true;
    return !state.dailyPing.dismissed && (state.dailyPing.completedIds || []).length < 3;
  }

  function dismissDailyPingToday() {
    state.dailyPing = { date: todayStr(), dismissed: true, completedIds: state.dailyPing.completedIds || [] };
    save();
  }

  function markDailyPingDone(itemId) {
    const today = todayStr();
    if (state.dailyPing.date !== today) {
      state.dailyPing = { date: today, dismissed: false, completedIds: [] };
    }
    if (!state.dailyPing.completedIds.includes(itemId)) {
      state.dailyPing.completedIds.push(itemId);
    }
    markDailyActivity();
    save();
  }

  function getTelemetrySummary() {
    const t = state.telemetry || {};
    const totalDone = (t.cleanCompletions || 0) + (t.assistedCompletions || 0);
    const durs = [...(t.missionDurationsSec || [])].sort((a, b) => a - b);
    const medianSec = durs.length ? durs[Math.floor(durs.length / 2)] : 0;
    return {
      cleanCount: t.cleanCompletions || 0,
      assistedCount: t.assistedCompletions || 0,
      cleanRate: totalDone ? Math.round(((t.cleanCompletions || 0) / totalDone) * 100) : 0,
      solutionReopens: t.solutionReopens || 0,
      reviewSuccesses: t.reviewSuccesses || 0,
      reviewFailures: t.reviewFailures || 0,
      bossVariantWins: t.bossVariantWins || 0,
      medianSec,
      errorByCompetency: t.errorByCompetency || {},
    };
  }

  /* ---- Preparação Avaliação 04/01 (Semana 01 Linux) ---- */
  function ensureExam04() {
    if (!state.exam04) state.exam04 = defaultState().exam04;
    if (!state.exam04.checkedItems) state.exam04.checkedItems = {};
    if (!state.exam04.solvedBugs) state.exam04.solvedBugs = {};
    if (!state.exam04.masteredDrills) state.exam04.masteredDrills = {};
    if (!state.exam04.theoryScores) state.exam04.theoryScores = {};
    if (!state.exam04.practicalScores) state.exam04.practicalScores = {};
    if (!Array.isArray(state.exam04.dailyNotes)) state.exam04.dailyNotes = [];
    return state.exam04;
  }

  function toggleExam04Check(itemId, forceVal = null) {
    const ex = ensureExam04();
    const next = forceVal === null ? !ex.checkedItems[itemId] : Boolean(forceVal);
    if (next) ex.checkedItems[itemId] = true;
    else delete ex.checkedItems[itemId];
    markDailyActivity();
    save();
    return next;
  }

  function checkExam04AutoCriteria(ex) {
    const data = window.PG2.EXAM04_DATA;
    if (!data) return;
    // crit:1 — Passou nas variantes A e B com >= 70% nas duas partes (>=28/40 e >=42/60)
    const passA = (ex.theoryScores.A || 0) >= 28 && (ex.practicalScores.A || 0) >= 42;
    const passB = (ex.theoryScores.B || 0) >= 28 && (ex.practicalScores.B || 0) >= 42;
    if (passA && passB) ex.checkedItems['crit:1'] = true;
    // crit:3 — Respondeu todos os 12 casos de Caça ao Bug S1
    if (data.bugs.every((b) => Boolean(ex.solvedBugs[b.id] || ex.checkedItems[`bug:${b.id}`]))) {
      ex.checkedItems['crit:3'] = true;
    }
  }

  function markExam04BugSolved(bugId) {
    const ex = ensureExam04();
    ex.solvedBugs[bugId] = { ts: Date.now() };
    ex.checkedItems[`bug:${bugId}`] = true;
    checkExam04AutoCriteria(ex);
    markDailyActivity();
    save();
  }

  function markExam04DrillMastered(drillId) {
    const ex = ensureExam04();
    ex.masteredDrills[drillId] = true;
    markDailyActivity();
    save();
  }

  function recordExam04TheoryScore(variant, score) {
    const ex = ensureExam04();
    const prev = ex.theoryScores[variant] || 0;
    if (score > prev) ex.theoryScores[variant] = score;
    checkExam04AutoCriteria(ex);
    markDailyActivity();
    save();
  }

  function recordExam04PracticalScore(variant, score) {
    const ex = ensureExam04();
    const prev = ex.practicalScores[variant] || 0;
    if (score > prev) ex.practicalScores[variant] = score;
    checkExam04AutoCriteria(ex);
    markDailyActivity();
    save();
  }

  function addExam04Note(text) {
    const clean = String(text || '').trim();
    if (!clean) return;
    const ex = ensureExam04();
    ex.dailyNotes.unshift({ id: 'n-' + Date.now(), date: todayStr(), text: clean });
    save();
  }

  function removeExam04Note(noteId) {
    const ex = ensureExam04();
    ex.dailyNotes = ex.dailyNotes.filter((n) => n.id !== noteId);
    save();
  }

  function getExam04Readiness() {
    const ex = ensureExam04();
    const data = window.PG2.EXAM04_DATA;
    if (!data) {
      return {
        pct: 0, done: 0, total: 0,
        pillars: { blocks: { done: 0, total: 8 }, missions: { done: 0, total: 14 }, schedule: { done: 0, total: 14 }, bugs: { done: 0, total: 12 }, criteria: { done: 0, total: 5 } },
        drillsDone: 0, drillsTotal: 40, bestTheory: 0, bestPractical: 0,
      };
    }
    const isMissionDone = (mid) => {
      if (ex.checkedItems[`mission:${mid}`]) return true;
      const st = getLessonRadarState(mid);
      return st === 'assisted' || st === 'clean' || st === 'reviewing' || st === 'fixed';
    };
    const isBugDone = (bid) => Boolean(ex.checkedItems[`bug:${bid}`] || ex.solvedBugs[bid]);

    const blocksDone = data.blocks.filter((b) => Boolean(ex.checkedItems[`block:${b.id}`])).length;
    const missionsDone = data.missions.filter((m) => isMissionDone(m.id)).length;
    const scheduleDone = data.schedule.filter((d) => Boolean(ex.checkedItems[`day:${d.id}`])).length;
    const bugsDone = data.bugs.filter((b) => isBugDone(b.id)).length;
    const criteriaDone = data.criteria.filter((c) => Boolean(ex.checkedItems[`crit:${c.id}`])).length;

    const total = data.blocks.length + data.missions.length + data.schedule.length + data.bugs.length + data.criteria.length;
    const done = blocksDone + missionsDone + scheduleDone + bugsDone + criteriaDone;
    const pct = total ? Math.round((done / total) * 100) : 0;

    const drillsDone = data.drills.filter((d) => Boolean(ex.masteredDrills[d.id])).length;
    const bestTheory = Math.max(0, ...Object.values(ex.theoryScores || {}));
    const bestPractical = Math.max(0, ...Object.values(ex.practicalScores || {}));

    return {
      pct, done, total,
      pillars: {
        blocks: { done: blocksDone, total: data.blocks.length },
        missions: { done: missionsDone, total: data.missions.length },
        schedule: { done: scheduleDone, total: data.schedule.length },
        bugs: { done: bugsDone, total: data.bugs.length },
        criteria: { done: criteriaDone, total: data.criteria.length },
      },
      drillsDone,
      drillsTotal: data.drills.length,
      bestTheory,
      bestPractical,
    };
  }

  function resetAll() {
    state = defaultState();
    save();
  }

  window.PG2.State = {
    get: () => state,
    load,
    save,
    rollbackMigration,
    getStageStats,
    getDominatedStagesCount,
    getRank,
    getLessonRadarState,
    getEx200Radar,
    getComplementaryRadar,
    getSreTrackStats,
    estimateRhcsaScore,
    getDueReviews,
    recordReviewFailure,
    recordSolutionOpen,
    recordError,
    getTopErrors,
    markDailyActivity,
    addXP,
    bumpDaily,
    completeLesson,
    applyPlacementResult,
    isDailyPingAvailable,
    dismissDailyPingToday,
    markDailyPingDone,
    getTelemetrySummary,
    evaluateBadges,
    unlockBadge,
    ensureExam04,
    toggleExam04Check,
    markExam04BugSolved,
    markExam04DrillMastered,
    recordExam04TheoryScore,
    recordExam04PracticalScore,
    addExam04Note,
    removeExam04Note,
    getExam04Readiness,
    resetAll,
    RANKS,
    BADGES,
    SRS_INTERVALS,
  };
})();
