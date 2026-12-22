/* =====================================================================
   APP ORCHESTRATOR v2.0 — PENGUIN GYM TERMINAL LAB (RHEL 10)
   79 Missões Core (M01–M79) + 5 SRE (E01–E05) · Ritual O-A-P-P ·
   Etapa 0 (12 Competências) · Sprint 4 Formatos (80+5) · Caça ao Bug (30) ·
   Radar Duplo (EX200 vs Complementar) · 10 Colas · Daily Ping · Telemetria
   ===================================================================== */
window.PG2 = window.PG2 || {};

document.addEventListener('DOMContentLoaded', () => {
  const {
    State, SoundFX, launchConfetti, floatXP, showToast,
    CATEGORIES, OPTIONAL_TRACKS, CORE_LESSONS, SRE_LESSONS,
    SPRINT_DRILLS, SRE_DRILLS, BUG_HUNTS, CHEATSHEET_CARDS,
    COMMAND_LIBRARY, PLACEMENT_QUESTIONS,
    SystemSim, InspectorUI, TerminalUI, Exam04UI, EXAM04_DATA,
  } = window.PG2;

  const getAllLessons = () => window.PG2.LESSONS || [];
  const getExam04Lessons = () => window.PG2.EXAM04_LESSONS || [];

  State.load();
  if (EXAM04_DATA && EXAM04_DATA.rebuildForVariant) {
    EXAM04_DATA.rebuildForVariant(State.ensureExam04().variant || 'A');
  }
  const sim = new SystemSim();

  let activeMode = 'lab';
  let currentLesson = getAllLessons().find((l) => l.id === State.get().currentLessonId) || getAllLessons()[0];
  let activeCategory = currentLesson.category;
  let searchQuery = '';
  let openedSolution = false;
  let isDemoRun = false;
  let prevCompletedSteps = new Set();
  let missionAlreadyWonThisLoad = false;
  let missionStartedAt = Date.now();
  let autoExecTimer = null;

  // Sprint state
  let sprintFilter = 'all';
  let sprintPool = [];
  let sprintIdx = 0;
  let sprintCombo = 0;
  let sprintSessionScore = 0;
  let sprintAnswered = false;
  let sprintTimeLeft = 20;
  let sprintCardMaxTime = 20;
  let sprintTimerIv = null;
  let sprintOrderPick = [];
  let sprintShuffledOpts = [];

  // Bug Hunt state
  let bugTypeFilter = 'all';
  let activeBugId = BUG_HUNTS[0]?.id;
  let bugAnswered = false;
  let bugHintStep = 0;

  // Placement state
  let placementIdx = 0;
  let placementScore = 0;
  let placementWrong = [];

  function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function diffStars(n) {
    const v = Math.max(1, Math.min(3, n || 1));
    return '★'.repeat(v) + '☆'.repeat(3 - v);
  }

  function shuffleWithIndex(arr) {
    return arr.map((item, origIdx) => ({ item, origIdx })).sort(() => Math.random() - 0.5);
  }

  /* =================================================================
     HUD RENDERING (COMPACT TOPBAR + PROFILE POPOVER)
     ================================================================= */
  function renderHUD() {
    const st = State.get();
    const { current, pct, domStages } = State.getRank();
    const exRadar = State.getEx200Radar();
    const dueList = State.getDueReviews();

    const coreTotal = CORE_LESSONS.length;
    const doneCore = CORE_LESSONS.filter((l) => {
      const s = State.getLessonRadarState(l.id);
      return s === 'assisted' || s === 'clean' || s === 'reviewing' || s === 'fixed';
    }).length;
    const cleanCore = CORE_LESSONS.filter((l) => {
      const s = State.getLessonRadarState(l.id);
      return s === 'clean' || s === 'reviewing' || s === 'fixed';
    }).length;
    const fixedCore = CORE_LESSONS.filter((l) => State.getLessonRadarState(l.id) === 'fixed').length;
    const donePct = coreTotal ? Math.round((doneCore / coreTotal) * 100) : 0;

    // Compact topbar trigger
    const cmpProg = document.getElementById('hud-compact-progress');
    if (cmpProg) cmpProg.textContent = `${doneCore}/${coreTotal}`;
    const cmpLvl = document.getElementById('hud-compact-lvl');
    if (cmpLvl) cmpLvl.textContent = `Lv ${current.level}`;

    // Popover details
    const rankEl = document.getElementById('hud-rank-label');
    if (rankEl) rankEl.textContent = `Lv ${current.level} · ${current.title.replace(/^[^\w]+/, '')}`;
    const xpEl = document.getElementById('hud-xp-text');
    if (xpEl) xpEl.textContent = `${domStages}/10 etapas · ${st.xp} XP`;
    const fillEl = document.getElementById('hud-xp-fill');
    if (fillEl) fillEl.style.width = `${pct}%`;

    const comboVal = document.getElementById('hud-combo-val');
    if (comboVal) comboVal.textContent = `x${st.combo}`;
    const dailyVal = document.getElementById('hud-daily-val');
    if (dailyVal) dailyVal.textContent = `${st.dailyCount}/${st.dailyGoal}`;
    const rhVal = document.getElementById('hud-rhcsa-val');
    if (rhVal) rhVal.textContent = `${exRadar.score}/300`;
    const bdgCnt = document.getElementById('hud-badges-count');
    if (bdgCnt) bdgCnt.textContent = Object.keys(st.badges).length;

    const dpDot = document.getElementById('daily-ping-dot');
    if (dpDot) dpDot.classList.toggle('active', State.isDailyPingAvailable());

    const sndLbl = document.getElementById('sound-state-lbl');
    if (sndLbl) sndLbl.textContent = st.soundEnabled ? 'Ligado' : 'Mudo';

    // Trails Drawer progress
    const lpText = document.getElementById('lab-progress-text');
    if (lpText) lpText.textContent = `${doneCore}/${coreTotal} concluídas (${donePct}%)`;
    const lpFill = document.getElementById('lab-progress-fill');
    if (lpFill) lpFill.style.width = `${donePct}%`;
    const lmText = document.getElementById('lab-mastery-text');
    if (lmText) lmText.textContent = `${cleanCore} sem ajuda · ${fixedCore} retidas`;
    const lsText = document.getElementById('lab-streak-text');
    if (lsText) lsText.textContent = `${st.streakDays} dia${st.streakDays > 1 ? 's' : ''}`;

    const dueBtn = document.getElementById('btn-due-reviews');
    if (dueBtn) {
      document.getElementById('due-reviews-count').textContent = dueList.length;
      dueBtn.classList.toggle('hidden', dueList.length === 0);
    }
  }

  /* =================================================================
     SLIDE-OVER TRAILS DRAWER (STAGE DROPDOWN + CLEAN MISSION LIST)
     ================================================================= */
  function openTrailsDrawer() {
    document.getElementById('trails-drawer')?.classList.remove('hidden');
    document.getElementById('trails-backdrop')?.classList.remove('hidden');
    renderSidebar();
  }
  function closeTrailsDrawer() {
    document.getElementById('trails-drawer')?.classList.add('hidden');
    document.getElementById('trails-backdrop')?.classList.add('hidden');
  }
  function closeHudPopover() {
    document.getElementById('hud-popover')?.classList.add('hidden');
    document.getElementById('btn-hud-popover')?.setAttribute('aria-expanded', 'false');
  }

  function renderSidebar() {
    const sel = document.getElementById('stage-select');
    if (sel) {
      const allCats = [...CATEGORIES, ...(OPTIONAL_TRACKS || [])];
      sel.innerHTML = allCats.map((c) => {
        const stats = c.id === 'sre' ? State.getSreTrackStats() : State.getStageStats(c.id);
        const done = c.id === 'sre' ? stats.done : stats.doneCore;
        const label = c.id === 'sre'
          ? `Opcional · SRE / Middleware (${done}/${stats.total})`
          : c.id === 'exam04'
          ? `Avaliação 04/01 · Semana 01 (${done}/${stats.total})`
          : `Etapa ${c.num} · ${c.label.replace(/^\d+\s*·\s*/, '')} (${done}/${stats.total})`;
        return `<option value="${c.id}" ${activeCategory === c.id ? 'selected' : ''}>${esc(label)}</option>`;
      }).join('');
    }

    const allLessons = getAllLessons();
    let visible = allLessons;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      visible = allLessons.filter((l) =>
        l.id.toLowerCase().includes(q) ||
        l.title.toLowerCase().includes(q) ||
        l.desc.toLowerCase().includes(q) ||
        (l.newCmds || []).join(' ').toLowerCase().includes(q) ||
        (l.classification || []).join(' ').toLowerCase().includes(q)
      );
      document.getElementById('active-cat-title').textContent = `Busca: "${searchQuery}"`;
      document.getElementById('active-cat-count').textContent = `${visible.length} encontradas`;
    } else {
      const allCats = [...CATEGORIES, ...(OPTIONAL_TRACKS || [])];
      const catObj = allCats.find((c) => c.id === activeCategory);
      visible = allLessons.filter((l) => l.category === activeCategory);
      const done = visible.filter((l) => ['assisted', 'clean', 'reviewing', 'fixed'].includes(State.getLessonRadarState(l.id))).length;
      document.getElementById('active-cat-title').textContent = catObj ? catObj.fullTitle.replace(/^[^\w]+/, '') : '';
      document.getElementById('active-cat-count').textContent = `${done}/${visible.length}`;
    }

    const listEl = document.getElementById('lesson-list');
    listEl.innerHTML = visible.map((l) => {
      const radarState = State.getLessonRadarState(l.id);
      const isActive = l.id === currentLesson.id;
      const dot = radarState === 'fixed' ? '●'
        : radarState === 'reviewing' ? '↻'
        : radarState === 'clean' ? '✓'
        : radarState === 'assisted' ? '✓'
        : radarState === 'validate_prior' ? '?'
        : '○';
      const primaryClass = (l.classification || ['EX200'])[0];
      const shortTag = primaryClass.includes('EX200') ? 'EX200'
        : primaryClass.includes('Avaliação') ? '04/01'
        : primaryClass.includes('SRE') ? 'SRE'
        : primaryClass.includes('Integração') ? 'Boss'
        : 'Comp.';
      return `
        <button class="lesson-item ${isActive ? 'active' : ''} ${['clean', 'reviewing', 'fixed'].includes(radarState) ? 'done mastered' : radarState === 'assisted' ? 'done' : ''}" data-lesson="${l.id}">
          <span class="lesson-status-dot" title="Estado: ${radarState}">${dot}</span>
          <div class="lesson-item-text">
            <div class="lesson-item-title"><span class="lesson-item-id">${l.id}</span>${esc(l.title)}</div>
          </div>
          <span class="lesson-item-tag">${shortTag}</span>
        </button>`;
    }).join('');

    listEl.querySelectorAll('.lesson-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        loadLesson(btn.dataset.lesson);
        closeTrailsDrawer();
      });
    });
  }

  /* =================================================================
     MISSION LOADING (SOLUÇÃO 6 — CALM GUIDE + ZERO DUPLICATE TERMINAL)
     ================================================================= */
  function loadLesson(lessonId) {
    if (autoExecTimer) { clearInterval(autoExecTimer); autoExecTimer = null; }
    const allLessons = getAllLessons();
    const lesson = allLessons.find((l) => l.id === lessonId) || allLessons[0];

    currentLesson = lesson;
    activeCategory = lesson.category;
    openedSolution = false;
    isDemoRun = false;
    prevCompletedSteps = new Set();
    missionAlreadyWonThisLoad = false;
    missionStartedAt = Date.now();

    const st = State.get();
    st.currentLessonId = lesson.id;
    st.currentCategory = lesson.category;
    State.save();

    sim.resetForLesson(lesson);
    if (TerminalUI.resetInteractiveState) TerminalUI.resetInteractiveState();
    InspectorUI.setTab(lesson.defaultTab || 'system', sim);

    const isExam04 = lesson.track === 'exam04';
    const trackList = isExam04 ? getExam04Lessons() : lesson.optional ? SRE_LESSONS : CORE_LESSONS;
    const trackIdx = trackList.findIndex((l) => l.id === lesson.id);
    const stageShort = isExam04 ? `${lesson.id} · 04/01` : lesson.optional ? `${lesson.id} · SRE` : `${lesson.id} · Etapa ${lesson.stage}`;
    const tbTrail = document.getElementById('tb-current-trail');
    if (tbTrail) tbTrail.textContent = stageShort;

    const focusTxt = document.getElementById('focus-bar-text');
    if (focusTxt) focusTxt.textContent = `${lesson.id} · ${lesson.title} — ${lesson.objective || ''}`;

    const stageLabel = isExam04
      ? `Avaliação 04/01 · ${lesson.id} (${trackIdx + 1}/${trackList.length})`
      : lesson.optional
      ? `SRE Opcional · ${lesson.id} (${trackIdx + 1}/${trackList.length})`
      : `Etapa ${lesson.stage} · ${lesson.id} (${trackIdx + 1}/${trackList.length})`;
    const manOnlyActive = Boolean(lesson.supportsManOnly && State.ensureExam04().manOnlyMode);
    document.getElementById('mission-num').textContent = stageLabel;
    document.getElementById('mission-origin').textContent = manOnlyActive
      ? 'Modo Só man/--help (+25% XP)'
      : (lesson.classification || []).join(' + ');
    const riskTxt = lesson.riskLevel === 'high' ? 'Risco alto' : lesson.riskLevel === 'medium' ? 'Risco médio' : 'Seguro';
    document.getElementById('mission-diff').textContent = `~${lesson.estimatedMinutes || 6} min · ${riskTxt}`;
    document.getElementById('mission-xp').textContent = `+${manOnlyActive ? Math.round(lesson.xp * 1.25) : lesson.xp}${isExam04 ? ' S1' : lesson.optional ? ' SRE' : ''} XP`;
    document.getElementById('mission-title').textContent = lesson.title;
    document.getElementById('mission-desc').innerHTML = lesson.desc;

    // Back to Avaliação 04/01 & Boss Variant buttons
    document.getElementById('btn-back-exam04')?.classList.toggle('hidden', !isExam04);
    const varBtn = document.getElementById('btn-boss-variant');
    if (varBtn) varBtn.classList.toggle('hidden', !lesson.hasVariants);

    // Prerequisites bar
    const prereqEl = document.getElementById('mission-prereqs');
    const prereqs = lesson.prereqs || [];
    const priorState = State.getLessonRadarState(lesson.id);
    if (prereqs.length > 0 || priorState === 'validate_prior') {
      prereqEl.classList.remove('hidden');
      const priorBadge = priorState === 'validate_prior'
        ? '<span class="prereq-link pending">Validar conhecimento anterior</span>'
        : '';
      prereqEl.innerHTML = priorBadge + (prereqs.length > 0 ? '<span>Pré-requisitos:</span>' + prereqs.map((pid) => {
        const pl = getAllLessons().find((x) => x.id === pid);
        const done = ['assisted', 'clean', 'reviewing', 'fixed'].includes(State.getLessonRadarState(pid));
        return `<button class="prereq-link ${done ? 'done' : 'pending'}" data-goto="${pid}">${done ? '✓' : '○'} ${esc(pl ? pl.id : pid)}</button>`;
      }).join('') : '');
      prereqEl.querySelectorAll('.prereq-link').forEach((b) => {
        b.addEventListener('click', () => loadLesson(b.dataset.goto));
      });
    } else {
      prereqEl.classList.add('hidden');
    }

    // Collapsible Mental Model (closed by default so O-A-P-P steps stay cleanly above the fold!)
    const mentalBox = document.getElementById('mission-mental-box');
    if (mentalBox) mentalBox.open = false;
    document.getElementById('mission-new-cmds').innerHTML = (lesson.newCmds || []).slice(0, 4)
      .map((c) => `<span class="cmd-tag">${esc(c)}</span>`)
      .join('');
    document.getElementById('mission-mental-text').innerHTML = lesson.mentalModel || '';
    const diagEl = document.getElementById('mission-diagram');
    if (lesson.diagram) {
      diagEl.textContent = lesson.diagram;
      diagEl.classList.remove('hidden');
    } else {
      diagEl.classList.add('hidden');
    }
    document.getElementById('mission-objective').innerHTML = `<strong>Objetivo:</strong> ${esc(lesson.objective || '')}`;

    const execBtn = document.getElementById('btn-exec-solution');
    const alreadyDone = ['assisted', 'clean', 'reviewing', 'fixed'].includes(State.getLessonRadarState(lesson.id));
    execBtn.textContent = alreadyDone ? 'Rever (Auto)' : 'Demo (0 XP)';

    // Modo "Só man e --help" em S1-05 a S1-14: oculta Dica 1, Dica 2, Solução e Demo
    ['btn-hint-concept', 'btn-hint-cmds', 'btn-solution', 'btn-exec-solution'].forEach((id) => {
      const b = document.getElementById(id);
      if (b) {
        b.disabled = manOnlyActive;
        b.classList.toggle('hidden', manOnlyActive);
      }
    });

    document.getElementById('btn-prev-lesson').disabled = trackIdx <= 0;
    document.getElementById('btn-next-lesson').disabled = trackIdx >= trackList.length - 1;

    // Reset drawers & completion banner
    ['drawer-hint-concept', 'drawer-hint-cmds', 'drawer-solution', 'drawer-why'].forEach((id) => document.getElementById(id).classList.add('hidden'));
    ['btn-hint-concept', 'btn-hint-cmds', 'btn-solution', 'btn-why'].forEach((id) => document.getElementById(id).classList.remove('open'));
    document.getElementById('complete-banner').classList.add('hidden');

    document.getElementById('drawer-hint-concept').innerHTML = `<strong>Dica 1 — Conceito:</strong> ${esc(lesson.hintConcept || '')}`;
    document.getElementById('drawer-hint-cmds').innerHTML = `<strong>Dica 2 — Sintaxe Parcial:</strong> ${esc(lesson.hintCmds || '')}`;
    document.getElementById('drawer-solution').innerHTML = `
      <strong>Solução Comentada (marca tentativa como Assistida e agenda revisão em ~24h):</strong>
      <pre>${esc(lesson.solution.join('\n'))}</pre>
      <div style="font-size:11.5px;color:var(--text-muted);margin-top:6px;">Reset seguro: ${esc(lesson.resetStrategy)}</div>`;
    document.getElementById('drawer-why').innerHTML = `
      <strong>Armadilha típica:</strong> ${esc(lesson.trap || '')}<br/>
      <strong>Por que isso importa:</strong> ${esc(lesson.why || '')}<br/>
      <strong>Referências:</strong> ${esc((lesson.references || []).join(' · ') || 'man / --help / /usr/share/doc')}`;

    // Accurate man chips
    const manBox = document.getElementById('man-chips');
    manBox.innerHTML = (lesson.manCmds || []).map((m) => `<button class="man-chip" data-man="${m}">man ${m}</button>`).join('');
    manBox.querySelectorAll('.man-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        setRightPane('terminal');
        TerminalUI.executeCommand(`man ${btn.dataset.man}`);
      });
    });

    // CLEAN TERMINAL: Zero duplicate blue callout! Just 1 quiet dimmed line.
    TerminalUI.clear();
    TerminalUI.appendOutput(`# ${lesson.id} · ${lesson.title} — digite "help" ou comece pela etapa Observar.`, 'muted');
    TerminalUI.updatePrompt();

    renderSteps(false);
    renderSidebar();
    renderHUD();
    InspectorUI.render(sim);
    document.getElementById('term-input')?.focus();
  }

  /* ---- Clean Vertical O-A-P-P Steps List ---- */
  function renderSteps(grantStepFx = true) {
    const box = document.getElementById('steps-checklist');
    let totalDone = 0;

    const phaseMeta = {
      observe: { cls: 'phase-observe', txt: 'Observar' },
      act:     { cls: 'phase-act',     txt: 'Agir' },
      persist: { cls: 'phase-persist', txt: 'Persistir' },
      verify:  { cls: 'phase-verify',  txt: 'Provar' },
    };

    let html = currentLesson.steps.map((st, idx) => {
      let ok = false;
      try { ok = !!st.check(sim); } catch (_) { ok = false; }
      if (ok) {
        totalDone += 1;
        if (!prevCompletedSteps.has(st.id)) {
          prevCompletedSteps.add(st.id);
          if (grantStepFx && !isDemoRun) {
            SoundFX.stepComplete(idx);
            floatXP('+15 XP ✓', false);
          }
        }
      }
      const pm = phaseMeta[st.phase] || phaseMeta.act;
      const hintAttr = !ok && st.failHint ? ` title="Pendente: ${esc(st.failHint)}"` : '';
      return `
        <div class="step-row ${ok ? 'done' : ''}"${hintAttr}>
          <span class="step-check">${ok ? '✓' : idx + 1}</span>
          <span class="phase-lbl ${pm.cls}">${pm.txt}</span>
          <span>${esc(st.label)}</span>
        </div>`;
    }).join('');

    if (currentLesson.isReadOnly) {
      html += `
        <div class="step-row na">
          <span class="step-check">—</span>
          <span class="phase-lbl phase-persist">Persistir</span>
          <span>Não se aplica — missão somente de leitura</span>
        </div>`;
    }

    const firstPending = currentLesson.steps.find((st) => {
      try { return !st.check(sim); } catch (_) { return true; }
    });
    if (grantStepFx && totalDone > 0 && totalDone < currentLesson.steps.length && firstPending && firstPending.failHint) {
      html += `<div class="step-pending-hint"><strong>Pendente:</strong> ${esc(firstPending.failHint)}</div>`;
    }

    box.innerHTML = html;

    // Full mission completion!
    if (totalDone === currentLesson.steps.length && !missionAlreadyWonThisLoad) {
      missionAlreadyWonThisLoad = true;
      const banner = document.getElementById('complete-banner');
      const bugBtn = document.getElementById('btn-banner-bug');

      if (isDemoRun) {
        document.getElementById('complete-ico').textContent = '👁️';
        document.getElementById('complete-headline').textContent = `Modo Demo concluído (0 XP) — Agora execute você mesmo!`;
        document.getElementById('complete-sub').textContent = 'Assistir marca o conceito, mas não conta como domínio independente. Clique em 🔄 Reset e digite sem abrir Solução!';
        document.getElementById('complete-golden').innerHTML = currentLesson.goldenRule ? `⭐ <strong>Regra de Ouro:</strong> ${esc(currentLesson.goldenRule)}` : '';
        bugBtn.classList.add('hidden');
        banner.classList.remove('hidden');
        return;
      }

      const elapsedSec = Math.round((Date.now() - missionStartedAt) / 1000);
      const res = State.completeLesson(currentLesson.id, currentLesson.xp, openedSolution, false, elapsedSec);
      const cleanNow = !openedSolution;
      SoundFX.missionWin(cleanNow);
      launchConfetti(cleanNow ? 95 : 55);

      document.getElementById('complete-ico').textContent = res.status === 'fixed' ? '🧠' : cleanNow ? '🏆' : '🎉';
      document.getElementById('complete-headline').textContent = res.status === 'fixed'
        ? `RETIDO EM REVISÃO! "${currentLesson.id} · ${currentLesson.title}"`
        : cleanNow
        ? `EXECUTADO SEM AJUDA! "${currentLesson.id} · ${currentLesson.title}"`
        : `Concluída (Assistida): "${currentLesson.id} · ${currentLesson.title}"`;
      const xpTag = currentLesson.track === 'exam04' ? ' S1' : currentLesson.optional ? ' SRE' : '';
      document.getElementById('complete-sub').textContent = res.isFirst
        ? `+${res.earned}${xpTag} XP • ${cleanNow ? `Próxima revisão SRS em ${res.nextDays} dia(s).` : 'Vitória Assistida: volta para nova tentativa independente em ~24h!'}`
        : `+${res.earned}${xpTag} XP • Revisão concluída! Próxima revisão em ${res.nextDays} dia(s).`;
      document.getElementById('complete-golden').innerHTML =
        currentLesson.goldenRule ? `⭐ <strong>Regra de Ouro:</strong> ${esc(currentLesson.goldenRule)}` : '';

      if (currentLesson.bugId) {
        bugBtn.classList.remove('hidden');
        bugBtn.dataset.bugId = currentLesson.bugId;
      } else {
        bugBtn.classList.add('hidden');
      }

      banner.classList.remove('hidden');
      if (TerminalUI.triggerSuccessPulse) TerminalUI.triggerSuccessPulse();
      document.getElementById('term-input')?.blur();
      renderHUD();
      renderSidebar();
    }
  }

  function runAutoSolution() {
    if (autoExecTimer) { clearInterval(autoExecTimer); autoExecTimer = null; }
    const alreadyDone = ['assisted', 'clean', 'reviewing', 'fixed'].includes(State.getLessonRadarState(currentLesson.id));
    isDemoRun = !alreadyDone;
    openedSolution = true;
    State.recordSolutionOpen(currentLesson.id);

    showToast(
      isDemoRun ? '👁️' : '🤖',
      isDemoRun ? 'Modo Demo (0 XP)' : 'Revisão Automática',
      isDemoRun
        ? 'Executando demonstração (0 XP). Depois clique em 🔄 Reset para tentar de forma independente!'
        : 'Reexecutando solução comentada da missão já concluída.',
      isDemoRun ? 'warn' : 'ok'
    );

    const cmds = currentLesson.solution
      .map((line) => line.split('  #')[0].trim())
      .filter((c) => c && !c.startsWith('#'));
    let i = 0;
    autoExecTimer = setInterval(() => {
      if (i >= cmds.length) { clearInterval(autoExecTimer); autoExecTimer = null; return; }
      const c = cmds[i++];
      if (c === 'reboot' && !sim.grubChallenge) {
        clearInterval(autoExecTimer); autoExecTimer = null;
        TerminalUI.runRebootAnimation(() => { InspectorUI.render(sim); renderSteps(true); });
      } else {
        TerminalUI.executeCommand(c, { nonInteractive: true });
      }
    }, 450);
  }

  /* =================================================================
     VIEW 2: SPRINT REFLEXO (4 FORMATOS REAIS + TIMER OPT-IN + 80+5 DRILLS)
     ================================================================= */
  function startSprint(filter = sprintFilter) {
    sprintFilter = filter;
    if (sprintTimerIv) clearInterval(sprintTimerIv);
    const st = State.get();

    document.getElementById('btn-sprint-only-done')?.classList.toggle('active', !!st.sprintOnlyDone);
    document.getElementById('btn-sprint-all-open')?.classList.toggle('active', !st.sprintOnlyDone);
    ['off', 'normal', 'fast'].forEach((tm) => {
      document.getElementById(`btn-timer-${tm}`)?.classList.toggle('active', (st.sprintTimerMode || 'normal') === tm);
    });

    const source = filter === 'sre' ? (SRE_DRILLS || []) : (SPRINT_DRILLS || []);
    let list = (filter === 'all' || filter === 'sre') ? source : source.filter((d) => d.stage === filter);
    if (st.sprintOnlyDone && filter !== 'sre') {
      list = list.filter((d) => {
        const rs = State.getLessonRadarState(d.lessonId);
        return rs === 'assisted' || rs === 'clean' || rs === 'reviewing' || rs === 'fixed';
      });
    }

    sprintPool = [...list].sort(() => Math.random() - 0.5);
    sprintIdx = 0;
    sprintCombo = 0;
    sprintSessionScore = 0;
    renderSprintCard();
  }

  function renderSprintCard() {
    if (sprintTimerIv) clearInterval(sprintTimerIv);
    const stage = document.getElementById('sprint-stage');
    const st = State.get();
    const timerMode = st.sprintTimerMode || 'normal';

    if (sprintPool.length === 0) {
      stage.innerHTML = `
        <div style="text-align:center;padding:28px 14px;">
          <div style="font-size:42px;margin-bottom:8px;">🎯</div>
          <h3 style="font-size:18px;margin-bottom:6px;">Nenhuma carta liberada neste filtro ainda!</h3>
          <p style="color:var(--text-secondary);max-width:520px;margin:0 auto 16px;">
            No modo <strong>Só missões concluídas</strong>, o Sprint reforça apenas competências já praticadas no Terminal Lab. Conclua uma missão desta etapa ou ative o <strong>Modo Livre</strong> acima.
          </p>
          <button class="btn-primary-big" id="btn-sprint-unlock-free">🔓 Liberar Modo Livre (${SPRINT_DRILLS.length} Drills Core)</button>
        </div>`;
      document.getElementById('btn-sprint-unlock-free')?.addEventListener('click', () => {
        State.get().sprintOnlyDone = false;
        State.save();
        startSprint(sprintFilter);
      });
      return;
    }

    if (sprintIdx >= sprintPool.length) {
      launchConfetti(85);
      SoundFX.levelUp();
      State.markDailyActivity();
      stage.innerHTML = `
        <div style="text-align:center;padding:24px 10px;">
          <div style="font-size:46px;margin-bottom:8px;">🏁</div>
          <h3 style="font-size:21px;margin-bottom:6px;">Sessão de Revisão Concluída!</h3>
          <p style="color:var(--text-secondary);margin-bottom:16px;">Você acertou <strong style="color:var(--green)">${sprintSessionScore} de ${sprintPool.length}</strong> cartas · Melhor sequência: <strong style="color:var(--orange)">x${Math.max(1, sprintCombo)}</strong></p>
          <button class="btn-primary-big" id="btn-sprint-restart">⚡ Nova Rodada</button>
        </div>`;
      document.getElementById('btn-sprint-restart')?.addEventListener('click', () => startSprint(sprintFilter));
      return;
    }

    const card = sprintPool[sprintIdx];
    sprintAnswered = false;
    sprintOrderPick = [];

    const baseSec = (card.format === 'output' || card.format === 'order') ? 45 : 20;
    sprintCardMaxTime = timerMode === 'fast' ? Math.round(baseSec * 0.6) : baseSec;
    sprintTimeLeft = sprintCardMaxTime;

    const fmtLabels = {
      cmd: '⚡ Comando Relâmpago',
      blank: '✏️ Complete a Lacuna',
      output: '📊 Interpretar Saída',
      order: '🔢 Ordenar Passos',
    };

    let bodyHtml = '';
    if (card.format === 'cmd' || card.format === 'output') {
      sprintShuffledOpts = shuffleWithIndex(card.options || []);
      bodyHtml = `
        ${card.snippet ? `<pre style="background:#080d17;border:1px solid var(--border);border-radius:8px;padding:10px 12px;font-family:var(--font-mono);font-size:12px;color:#93c5fd;margin-bottom:12px;overflow-x:auto;">${esc(card.snippet)}</pre>` : ''}
        <div class="sprint-options">
          ${sprintShuffledOpts.map((entry, i) => `
            <button class="sprint-opt" data-pos="${i}" data-orig="${entry.origIdx}">
              <span class="opt-key">${i + 1}</span>
              <span>${esc(entry.item)}</span>
            </button>`).join('')}
        </div>`;
    } else if (card.format === 'blank') {
      bodyHtml = `
        <div style="background:#080d17;border:1px solid var(--border);border-radius:8px;padding:12px 14px;font-family:var(--font-mono);font-size:14px;color:#e2e8f0;margin-bottom:12px;">
          <code>${esc(card.prompt)}</code>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <input type="text" id="sprint-blank-input" class="cmd-lib-search" style="flex:1;min-width:220px;font-family:var(--font-mono);" placeholder="Digite a flag, comando ou parâmetro..." autocomplete="off" />
          <button class="btn-primary-big" id="btn-sprint-blank-check">Validar ↵</button>
        </div>`;
    } else if (card.format === 'order') {
      const shuffledSteps = shuffleWithIndex(card.steps || []);
      bodyHtml = `
        <p style="font-size:12px;color:var(--text-secondary);margin-bottom:8px;">Clique nos blocos na <strong>ordem segura correta</strong> (1 → ${card.steps.length}):</p>
        <div id="sprint-order-picked" style="min-height:32px;display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;"></div>
        <div class="sprint-options" id="sprint-order-choices">
          ${shuffledSteps.map((entry, i) => `
            <button class="sprint-opt sprint-order-btn" data-orig="${entry.origIdx}" data-label="${esc(entry.item)}">
              <span class="opt-key">${i + 1}</span>
              <span>${esc(entry.item)}</span>
            </button>`).join('')}
        </div>`;
    }

    const clockText = timerMode === 'off' ? '🧘 Sem cronômetro' : `⏱️ ${sprintTimeLeft.toFixed(1)}s`;
    stage.innerHTML = `
      <div class="sprint-top">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="mission-num-pill">${esc(card.id)} · ${sprintIdx + 1}/${sprintPool.length}</span>
          <span class="mission-tag-pill">${esc(card.lessonId)}</span>
          <span class="pill-mini pill-rhcsa">${fmtLabels[card.format] || '⚡ Drill'}</span>
          ${sprintCombo >= 3 ? `<span class="status-tag warn">🔥 x${sprintCombo}</span>` : ''}
        </div>
        <span class="stat-pill" id="sprint-clock">${clockText}</span>
      </div>
      ${timerMode !== 'off' ? '<div class="sprint-timer-track"><div class="sprint-timer-fill" id="sprint-timer-fill" style="width:100%"></div></div>' : ''}
      <div class="sprint-question">${esc(card.q)}</div>
      ${bodyHtml}
      <div id="sprint-feedback-slot"></div>
    `;

    // Bindings by format
    if (card.format === 'cmd' || card.format === 'output') {
      stage.querySelectorAll('.sprint-opt').forEach((btn) => {
        btn.addEventListener('click', () => answerSprint(parseInt(btn.dataset.orig, 10) === card.ans, parseInt(btn.dataset.pos, 10)));
      });
    } else if (card.format === 'blank') {
      const inp = document.getElementById('sprint-blank-input');
      const validateBlank = () => {
        const val = (inp?.value || '').trim().replace(/\s+/g, ' ').toLowerCase();
        const ok = (card.accept || []).some((a) => a.toLowerCase() === val);
        answerSprint(ok, -2, (card.accept || [])[0]);
      };
      document.getElementById('btn-sprint-blank-check')?.addEventListener('click', validateBlank);
      inp?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !sprintAnswered) validateBlank(); });
      inp?.focus();
    } else if (card.format === 'order') {
      stage.querySelectorAll('.sprint-order-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (sprintAnswered || btn.disabled) return;
          btn.disabled = true;
          btn.style.opacity = '0.45';
          const orig = parseInt(btn.dataset.orig, 10);
          sprintOrderPick.push(orig);
          const pickedBox = document.getElementById('sprint-order-picked');
          pickedBox.innerHTML += `<span class="pill-mini pill-rhcsa">${sprintOrderPick.length}. ${esc(btn.dataset.label)}</span>`;
          if (sprintOrderPick.length === card.steps.length) {
            const ok = sprintOrderPick.every((v, idx) => v === idx);
            answerSprint(ok, -3, card.steps.join(' → '));
          }
        });
      });
    }

    if (timerMode !== 'off') {
      sprintTimerIv = setInterval(() => {
        if (sprintAnswered || activeMode !== 'sprint') { clearInterval(sprintTimerIv); return; }
        sprintTimeLeft = Math.max(0, +(sprintTimeLeft - 0.1).toFixed(1));
        const fill = document.getElementById('sprint-timer-fill');
        const clk = document.getElementById('sprint-clock');
        if (fill) {
          fill.style.width = `${(sprintTimeLeft / sprintCardMaxTime) * 100}%`;
          fill.classList.toggle('danger', sprintTimeLeft <= 5);
        }
        if (clk) clk.textContent = `⏱️ ${sprintTimeLeft.toFixed(1)}s`;
        if (sprintTimeLeft <= 0) {
          clearInterval(sprintTimerIv);
          answerSprint(false, -1);
        }
      }, 100);
    }
  }

  function answerSprint(ok, chosenPos = -1, expectedHint = '') {
    if (sprintAnswered) return;
    sprintAnswered = true;
    if (sprintTimerIv) clearInterval(sprintTimerIv);

    const card = sprintPool[sprintIdx];
    const st = State.get();
    st.sprintTotal += 1;
    State.markDailyActivity();

    if (card.format === 'cmd' || card.format === 'output') {
      document.querySelectorAll('.sprint-opt').forEach((btn) => {
        btn.disabled = true;
        const orig = parseInt(btn.dataset.orig, 10);
        const pos = parseInt(btn.dataset.pos, 10);
        if (orig === card.ans) btn.classList.add('correct');
        else if (pos === chosenPos) btn.classList.add('wrong');
      });
    }

    if (ok) {
      sprintCombo += 1;
      sprintSessionScore += 1;
      st.sprintCorrect += 1;
      if (sprintCombo > st.sprintBestCombo) st.sprintBestCombo = sprintCombo;
      const bonus = sprintCombo >= 5 ? 50 : sprintCombo >= 3 ? 35 : 20;
      SoundFX.sprintCorrect(sprintCombo);
      State.addXP(bonus, `+${bonus} XP`, sprintCombo >= 3, card.stage === 'sre');
      if (sprintCombo === 5) launchConfetti(60);
    } else {
      sprintCombo = 0;
      SoundFX.error();
      // Re-insere mais adiante (nunca imediatamente na próxima carta!)
      if (!card._requeued && sprintPool.length - sprintIdx > 1) {
        const insertAt = Math.min(sprintPool.length, sprintIdx + 3);
        sprintPool.splice(insertAt, 0, Object.assign({}, card, { _requeued: true }));
      }
    }
    State.save();
    renderHUD();

    const slot = document.getElementById('sprint-feedback-slot');
    slot.innerHTML = `
      <div class="sprint-feedback ${ok ? 'ok' : 'bad'}">
        <div style="flex:1">
          <div style="font-weight:800;margin-bottom:3px;color:${ok ? 'var(--green)' : 'var(--red)'}">
            ${ok ? '✅ CORRETO!' : chosenPos === -1 ? '⏱️ Tempo esgotado!' : '❌ Atenção ao conceito:'}
          </div>
          ${!ok && expectedHint ? `<div style="font-size:12px;color:#fde68a;margin-bottom:3px;"><strong>Esperado:</strong> <code>${esc(expectedHint)}</code></div>` : ''}
          <div style="font-size:12.5px;color:var(--text-secondary)">${esc(card.explain)}</div>
        </div>
        <button class="btn-primary-big" id="btn-sprint-next">Próxima [Enter] ➔</button>
      </div>`;
    document.getElementById('btn-sprint-next')?.addEventListener('click', () => {
      sprintIdx += 1;
      renderSprintCard();
    });
  }

  /* =================================================================
     VIEW 3: CAÇA AO BUG (30 DESAFIOS SEM SPOILERS + DICAS PROGRESSIVAS)
     ================================================================= */
  function renderBugHunt() {
    const st = State.get();
    const solvedCount = Object.keys(st.solvedBugs).length;
    document.getElementById('bughunt-progress').textContent = `${solvedCount} / ${BUG_HUNTS.length} resolvidos`;

    const filtered = bugTypeFilter === 'all' ? BUG_HUNTS : BUG_HUNTS.filter((b) => b.errorType === bugTypeFilter || b.category === bugTypeFilter);
    if (!filtered.some((b) => b.id === activeBugId) && filtered.length) {
      activeBugId = filtered[0].id;
    }

    const listEl = document.getElementById('bughunt-list');
    listEl.innerHTML = filtered.map((b) => {
      const done = !!st.solvedBugs[b.id];
      return `
        <button class="bug-list-item ${b.id === activeBugId ? 'active' : ''} ${done ? 'solved' : ''}" data-bug-id="${b.id}">
          <span>${done ? '✅' : '🔍'}</span>
          <span><code style="font-size:10px;opacity:0.7;">${b.id}</code> ${esc(b.title)}</span>
        </button>`;
    }).join('');

    listEl.querySelectorAll('.bug-list-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeBugId = btn.dataset.bugId;
        bugAnswered = false;
        bugHintStep = 0;
        renderBugHunt();
      });
    });

    const bug = filtered.find((b) => b.id === activeBugId) || filtered[0];
    if (!bug) return;
    const bIdx = filtered.indexOf(bug);
    const linkedIds = bug.relatedMissionIds || [bug.lessonId];

    const stage = document.getElementById('bughunt-stage');
    stage.innerHTML = `
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
        <span class="mission-num-pill">${esc(bug.id)} · #${bIdx + 1}/${filtered.length}</span>
        <span class="mission-tag-pill">${esc(bug.category)}</span>
        <span class="pill-mini ${bug.riskLevel === 'high' ? 'pill-crit' : 'pill-rhcsa'}">Risco: ${esc(bug.riskLevel)}</span>
        <span class="mission-xp-pill">+45 XP</span>
        ${linkedIds.map((mid) => `<button class="prereq-link done" data-goto-mission="${mid}">🏋️ ${esc(mid)}</button>`).join('')}
      </div>
      <h3 style="font-size:17px;margin-bottom:6px;">${esc(bug.title)}</h3>
      <p style="color:var(--text-secondary);font-size:13px;margin-bottom:10px;">${esc(bug.scenario)}</p>
      <div class="bug-code-block">
        ${bug.lines.map((line, i) => `
          <button class="bug-code-line" data-line="${i}">
            <span class="line-num">${i + 1}</span>
            <span>${esc(line)}</span>
          </button>`).join('')}
      </div>
      <div style="display:flex;gap:8px;margin:10px 0;flex-wrap:wrap;">
        <button class="btn-scaffold btn-hint" id="btn-bug-hint1">💡 Dica 1</button>
        <button class="btn-scaffold btn-hint2" id="btn-bug-hint2">🧭 Dica 2</button>
      </div>
      <div id="bug-hint-slot" style="font-size:12.5px;color:#fcd34d;margin-bottom:8px;"></div>
      <div id="bug-result-slot" style="font-size:12.5px;color:var(--text-muted);">👆 Clique na linha que introduz o erro/pegadinha principal.</div>
    `;

    stage.querySelectorAll('[data-goto-mission]').forEach((b) => {
      b.addEventListener('click', () => { switchMode('lab'); loadLesson(b.dataset.gotoMission); });
    });

    document.getElementById('btn-bug-hint1')?.addEventListener('click', () => {
      bugHintStep = Math.max(bugHintStep, 1);
      document.getElementById('bug-hint-slot').innerHTML = `💡 <strong>Dica 1:</strong> ${esc(bug.hint1)}`;
    });
    document.getElementById('btn-bug-hint2')?.addEventListener('click', () => {
      bugHintStep = 2;
      document.getElementById('bug-hint-slot').innerHTML = `🧭 <strong>Dica 2:</strong> ${esc(bug.hint2)}`;
    });

    stage.querySelectorAll('.bug-code-line').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (bugAnswered) return;
        const idx = parseInt(btn.dataset.line, 10);
        if (idx === bug.bugLine) {
          bugAnswered = true;
          btn.classList.add('bug-found');
          const firstTime = !st.solvedBugs[bug.id];
          st.solvedBugs[bug.id] = { ts: Date.now() };
          State.save();
          SoundFX.missionWin(true);
          if (firstTime) {
            State.addXP(45, '+45 XP 🔍 BUG ENCONTRADO!', true);
            State.bumpDaily();
            launchConfetti(40);
          }
          renderHUD();
          document.getElementById('bughunt-progress').textContent = `${Object.keys(st.solvedBugs).length} / ${BUG_HUNTS.length} resolvidos`;
          document.getElementById('bug-result-slot').innerHTML = `
            <div class="sprint-feedback ok">
              <div style="flex:1">
                <div style="font-weight:800;color:var(--green);margin-bottom:5px;">✅ BUG IDENTIFICADO! (${esc(bug.bugLocation)})</div>
                <div style="font-size:12.3px;color:#fca5a5;margin-bottom:4px;"><strong>💥 Impacto:</strong> ${esc(bug.impact)}</div>
                <div style="font-size:12.3px;color:var(--text-primary);margin-bottom:4px;"><strong>🛠️ Correção segura:</strong> <code>${esc(bug.correctedSnippet)}</code></div>
                <div style="font-size:12.2px;color:var(--text-secondary);margin-bottom:4px;"><strong>📘 Por quê:</strong> ${esc(bug.explanation)}</div>
                <div style="font-size:12.2px;color:#fde68a;"><strong>⭐ Regra de ouro:</strong> ${esc(bug.goldenRule)}</div>
              </div>
              ${bIdx < filtered.length - 1 ? '<button class="btn-primary-big" id="btn-next-bug">Próximo Bug ➔</button>' : ''}
            </div>`;
          document.getElementById('btn-next-bug')?.addEventListener('click', () => {
            activeBugId = filtered[bIdx + 1].id;
            bugAnswered = false;
            bugHintStep = 0;
            renderBugHunt();
          });
        } else {
          btn.classList.add('bug-miss');
          st.bugTypeMisses[bug.category] = (st.bugTypeMisses[bug.category] || 0) + 1;
          State.save();
          SoundFX.error();
          document.getElementById('bug-result-slot').innerHTML = '<span style="color:#fca5a5;">❌ Essa linha não é a causa principal. Use Dica 1 se precisar!</span>';
        }
      });
    });
  }

  /* =================================================================
     VIEW 4: RADAR DUPLO (EX200 vs COMPLEMENTAR + SRE) · 10 COLAS · LIB
     ================================================================= */
  function renderCheatsheet() {
    const st = State.get();
    const ex = State.getEx200Radar();
    const comp = State.getComplementaryRadar();
    const sre = State.getSreTrackStats();
    const grid = document.getElementById('cheatsheet-content');
    const topErrors = State.getTopErrors(8);

    // A. Cobertura EX200 (Separada + Disclaimer Claro)
    const radarEx200 = `
      <div class="cheat-card full highlight-green">
        <h3>🎓 A. Cobertura Oficial EX200 (RHEL 10) — ${ex.totalObjectives} Missões Mapeadas</h3>
        <p style="font-size:12px;color:#fde68a;margin-bottom:8px;">
          ℹ️ <strong>Índice interno de progresso do Penguin Gym (${ex.score}/300)</strong> — não é a pontuação oficial do exame Red Hat. Separa objetivos EX200 de conteúdo complementar.
        </p>
        <div class="rhcsa-meter-track">
          <div class="rhcsa-meter-fill" style="width:${Math.round((ex.score / 300) * 100)}%"></div>
        </div>
        <div class="radar-4states">
          <div class="r4-box"><div class="r4-num" style="color:var(--text-muted)">${ex.counts.unseen + (ex.counts.validate_prior || 0)}</div><div class="r4-lbl">○ Não iniciado</div></div>
          <div class="r4-box"><div class="r4-num" style="color:var(--amber)">${ex.counts.assisted}</div><div class="r4-lbl">✓ Assistido</div></div>
          <div class="r4-box"><div class="r4-num" style="color:var(--sky)">${ex.counts.clean + (ex.counts.reviewing || 0)}</div><div class="r4-lbl">★ Executado sem ajuda</div></div>
          <div class="r4-box"><div class="r4-num" style="color:var(--green)">${ex.counts.fixed}</div><div class="r4-lbl">🧠 Retido em revisão</div></div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:8px;margin-top:10px;">
          ${ex.byObjective.map((o) => `
            <div style="background:rgba(15,23,42,0.55);border:1px solid var(--border);border-radius:8px;padding:8px 10px;font-size:11.8px;">
              <div style="font-weight:700;color:var(--text-primary);margin-bottom:3px;">${esc(o.title)}</div>
              <div style="display:flex;justify-content:space-between;color:var(--text-secondary);">
                <span>Sem ajuda: <strong>${o.doneClean}/${o.total}</strong> · Retidos: <strong>${o.retained}</strong></span>
                <span style="opacity:0.7;">${o.missions.slice(0, 4).join(', ')}</span>
              </div>
            </div>`).join('')}
        </div>
      </div>`;

    // B. Administração Linux Complementar + C. Especialização SRE (Separadas!)
    const radarCompAndSre = `
      <div class="cheat-card">
        <h3>🐧 B. Administração Linux Complementar (${comp.done}/${comp.total})</h3>
        <p style="font-size:12px;color:var(--text-secondary);margin-bottom:8px;">
          ACLs, chattr, dd, flock, tcpdump, sysctl, snapshots, strace, readelf, logrotate e bosses de produção (não distorce a cobertura EX200!).
        </p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:12px;">
          <span>○ Não iniciadas: <strong>${comp.counts.unseen}</strong></span>
          <span>✓ Assistidas: <strong>${comp.counts.assisted}</strong></span>
          <span>★ Sem ajuda: <strong>${comp.counts.clean + (comp.counts.reviewing || 0)}</strong></span>
          <span>🧠 Retidas: <strong>${comp.counts.fixed}</strong></span>
        </div>
      </div>
      <div class="cheat-card">
        <h3>☕ C. Especialização Opcional SRE/Middleware (${sre.done}/${sre.total})</h3>
        <p style="font-size:12px;color:var(--text-secondary);margin-bottom:8px;">
          Hardware/SMART, JBoss/WildFly, JVM Thread Dumps, TLS/Keystore e Plantão 03h (E01–E05) — <strong>trilha totalmente isolada</strong>.
        </p>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;">
          <span>Sem ajuda: <strong>${sre.clean}/${sre.total}</strong> · SRE XP: <strong>${sre.sreXp}</strong></span>
          <button class="btn-nav" id="btn-open-sre-track">Abrir Trilha SRE ➔</button>
        </div>
      </div>`;

    // Caderno de Erros Deduplicado
    const errorCard = `
      <div class="cheat-card full">
        <h3>📓 Caderno de Erros Deduplicado (${topErrors.length} padrões)</h3>
        ${topErrors.length === 0
          ? '<p style="color:var(--text-muted);font-size:12.5px;">Nenhum padrão de erro registrado ainda. Conforme ocorrerem erros técnicos no terminal (ex: <code>echo | crontab -</code>, <code>setsebool</code> sem <code>-P</code>, <code>apt</code> no RHEL), eles aparecem aqui deduplicados com missão relacionada!</p>'
          : topErrors.map((e) => `
              <div class="error-notebook-row">
                <div>
                  <div style="font-weight:700;font-size:12.5px;color:#fca5a5;">[${esc(e.category)}] ${esc(e.label)}</div>
                  <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">💡 <strong>Correção:</strong> ${esc(e.tip)}</div>
                </div>
                <div style="display:flex;gap:6px;align-items:center;">
                  <button class="prereq-link done" data-err-goto="${esc(e.relatedMissionId || 'M01')}">${esc(e.relatedMissionId || 'M01')}</button>
                  <span class="status-tag crit">${e.count}x</span>
                </div>
              </div>`).join('')}
      </div>`;

    // 10 Colas de Guerra (Desbloqueio por etapa + Consulta livre sem apagar estado)
    const unlockBanner = `
      <div class="cheat-card full" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 14px;">
        <span style="font-size:12.5px;color:var(--text-secondary);">🔐 <strong>10 Colas de Guerra:</strong> desbloqueiam ao concluir a etapa — ou ative a consulta livre (não apaga o estado de desbloqueio!).</span>
        <button class="btn-nav" id="btn-toggle-unlock-cheats">${st.unlockAllCheats ? '🔒 Voltar ao Modo Progressivo' : '🔓 Consulta Livre (Todas as 10 Colas)'}</button>
      </div>`;

    const cardsHtml = CHEATSHEET_CARDS.map((c) => {
      const stageStats = State.getStageStats(c.stage);
      const unlocked = st.unlockAllCheats || stageStats.completed || stageStats.doneCore > 0;
      if (!unlocked) {
        return `
          <div class="cheat-card cheat-locked">
            <h3>🔒 ${esc(c.title)}</h3>
            <p style="font-size:12.5px;color:var(--text-muted);margin-top:6px;">Avance na etapa correspondente para desbloquear (ou ative Consulta Livre acima).</p>
          </div>`;
      }
      return `
        <div class="cheat-card">
          <h3>${esc(c.title)}</h3>
          <div style="font-size:12px;line-height:1.5;display:grid;gap:5px;margin-top:6px;">
            <div><strong>🎯 Quando usar:</strong> ${esc(c.whenToUse)}</div>
            <div><strong>👁️ Diagnóstico inicial:</strong> <code>${esc(c.initialDiagnosis)}</code></div>
            <div><strong>🛠️ Comandos &amp; arquivos:</strong> <pre style="margin:3px 0;white-space:pre-wrap;">${esc(c.commandsAndFiles)}</pre></div>
            <div><strong>🛡️ Sequência segura:</strong> ${esc(c.safeSequence)}</div>
            <div><strong>✅ Como provar:</strong> ${esc(c.howToProve)}</div>
            <div style="color:#fca5a5;"><strong>⚠️ Pegadinhas:</strong> ${esc(c.commonTraps)}</div>
            <div style="color:#93c5fd;"><strong>↩️ Como desfazer:</strong> ${esc(c.howToUndo)}</div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:3px;">
              ${(c.manLinks || []).map((m) => `<span class="cmd-tag">man ${esc(m)}</span>`).join('')}
            </div>
          </div>
        </div>`;
    }).join('');

    // Biblioteca Buscável Organizada por Objetivo (Seção 10.3)
    const cmdLibHtml = `
      <div class="cheat-card full">
        <h3>📚 Biblioteca Buscável por Objetivo (RHEL 10)</h3>
        <div class="cmd-lib-controls">
          <input type="text" id="cmd-lib-search" class="cmd-lib-search" placeholder="🔍 Filtrar por objetivo, comando, exemplo, erro comum ou missão (ex: M61, selinux, vfat, flock)..." autocomplete="off" />
          <span class="cmd-lib-count" id="cmd-lib-count">${(COMMAND_LIBRARY || []).length} registros</span>
        </div>
        <div class="cmd-lib-scroll">
          <table class="cheat-table">
            <thead><tr><th>Objetivo</th><th>Comando</th><th>Quando usar &amp; Exemplo</th><th>Saída esperada</th><th>⚠️ Erro comum &amp; Risco</th><th>Missão / Doc</th></tr></thead>
            <tbody id="cmd-lib-tbody"></tbody>
          </table>
        </div>
      </div>`;

    grid.innerHTML = radarEx200 + radarCompAndSre + errorCard + unlockBanner + cardsHtml + cmdLibHtml;

    document.getElementById('btn-open-sre-track')?.addEventListener('click', () => {
      switchMode('lab');
      loadLesson('E01');
    });
    document.getElementById('btn-toggle-unlock-cheats')?.addEventListener('click', () => {
      st.unlockAllCheats = !st.unlockAllCheats;
      State.save();
      renderCheatsheet();
    });
    grid.querySelectorAll('[data-err-goto]').forEach((b) => {
      b.addEventListener('click', () => { switchMode('lab'); loadLesson(b.dataset.errGoto); });
    });

    const renderCmdRows = (q = '') => {
      const needle = q.trim().toLowerCase();
      const rows = (COMMAND_LIBRARY || []).filter((r) =>
        !needle ||
        r.objective.toLowerCase().includes(needle) ||
        r.cmd.toLowerCase().includes(needle) ||
        r.when.toLowerCase().includes(needle) ||
        r.commonError.toLowerCase().includes(needle) ||
        r.relatedMissionId.toLowerCase().includes(needle)
      );
      const tbody = document.getElementById('cmd-lib-tbody');
      const cnt = document.getElementById('cmd-lib-count');
      if (cnt) cnt.textContent = `${rows.length} de ${(COMMAND_LIBRARY || []).length} registros`;
      if (tbody) {
        tbody.innerHTML = rows.map((r) => `
          <tr>
            <td><span class="pill-mini pill-rhel">${esc(r.objective)}</span></td>
            <td><code>${esc(r.cmd)}</code></td>
            <td>${esc(r.when)}<br/><code style="font-size:11px;opacity:0.85;">${esc(r.example)}</code></td>
            <td style="font-size:11.5px;color:#86efac;">${esc(r.expectedOutput)}</td>
            <td style="color:#fca5a5;">${esc(r.commonError)} <span class="pill-mini pill-crit">${esc(r.risk)}</span></td>
            <td><button class="prereq-link done" data-lib-goto="${esc(r.relatedMissionId)}">${esc(r.relatedMissionId)}</button><br/><small style="opacity:0.75;">${esc(r.docRef)}</small></td>
          </tr>`).join('') || '<tr><td colspan="6" style="color:var(--text-muted)">Nenhum comando encontrado.</td></tr>';
        tbody.querySelectorAll('[data-lib-goto]').forEach((b) => {
          b.addEventListener('click', () => { switchMode('lab'); loadLesson(b.dataset.libGoto); });
        });
      }
    };
    renderCmdRows('');
    document.getElementById('cmd-lib-search')?.addEventListener('input', (e) => renderCmdRows(e.target.value));
  }

  /* =================================================================
     MODAL: ETAPA 0 — DIAGNÓSTICO POR COMPETÊNCIAS (12 PERGUNTAS · SEÇÃO 4)
     ================================================================= */
  function openPlacementModal() {
    placementIdx = 0;
    placementScore = 0;
    placementWrong = [];
    renderPlacementStep();
    document.getElementById('placement-modal').classList.remove('hidden');
  }

  function renderPlacementStep() {
    const box = document.getElementById('placement-content');
    const qs = PLACEMENT_QUESTIONS || [];
    if (placementIdx >= qs.length) {
      // Regra Seção 4: NÃO liberar salto cego só por nota; recomendar revisão por competência errada!
      const earliestGapStage = placementWrong.length ? Math.min(...placementWrong.map((w) => w.stage)) : 1;
      const msg = placementWrong.length === 0
        ? 'Excelente base nos 12 fundamentos! Você pode iniciar na Etapa 1 em ritmo acelerado ou praticar diretamente nos cenários intermediários e simulados EX200.'
        : `Você acertou ${placementScore}/${qs.length} — boa base geral, mas vale revisar <strong>${placementWrong.map((w) => esc(w.competency)).slice(0, 3).join(', ')}</strong> antes de avançar para etapas dependentes!`;

      box.innerHTML = `
        <div style="padding:12px 6px;">
          <div style="text-align:center;margin-bottom:14px;">
            <div style="font-size:40px;margin-bottom:6px;">🧭</div>
            <h3>Diagnóstico Concluído: ${placementScore} / ${qs.length}</h3>
            <p style="color:var(--text-secondary);font-size:13px;max-width:560px;margin:6px auto 0;">${msg}</p>
          </div>
          ${placementWrong.length > 0 ? `
            <div style="background:rgba(245,158,11,0.08);border:1px solid rgba(245,158,11,0.3);border-radius:10px;padding:10px 12px;margin-bottom:14px;">
              <div style="font-weight:700;font-size:12.5px;color:#fcd34d;margin-bottom:6px;">🎯 Competências recomendadas para revisão (clique para ir direto):</div>
              <div style="display:grid;gap:6px;">
                ${placementWrong.map((w) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;">
                    <div><strong>${esc(w.competency)}</strong> (Etapa ${w.stage}): ${esc(w.correctReason)}</div>
                    <button class="prereq-link pending" data-place-goto="${esc(w.relatedMissionId)}">Ir p/ ${esc(w.relatedMissionId)}</button>
                  </div>`).join('')}
              </div>
            </div>` : ''}
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button class="btn-primary-big" id="btn-placement-go">🚀 Começar na Etapa ${earliestGapStage}</button>
            <button class="btn-nav" id="btn-placement-free">Modo Revisão Livre (M01)</button>
          </div>
        </div>`;

      box.querySelectorAll('[data-place-goto]').forEach((b) => {
        b.addEventListener('click', () => {
          State.applyPlacementResult(earliestGapStage, placementWrong.map((w) => w.competency));
          document.getElementById('placement-modal').classList.add('hidden');
          loadLesson(b.dataset.placeGoto);
        });
      });
      document.getElementById('btn-placement-go')?.addEventListener('click', () => {
        State.applyPlacementResult(earliestGapStage, placementWrong.map((w) => w.competency));
        document.getElementById('placement-modal').classList.add('hidden');
        loadLesson(State.get().currentLessonId);
      });
      document.getElementById('btn-placement-free')?.addEventListener('click', () => {
        State.applyPlacementResult(1, placementWrong.map((w) => w.competency));
        document.getElementById('placement-modal').classList.add('hidden');
        loadLesson('M01');
      });
      return;
    }

    const q = qs[placementIdx];
    const shuffled = shuffleWithIndex(q.options || []);
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span class="mission-num-pill">Pergunta ${placementIdx + 1} de ${qs.length}</span>
        <span class="pill-mini pill-rhcsa">${esc(q.competency)} · Etapa ${q.stage}</span>
      </div>
      <div class="sprint-question" style="font-size:14.5px;margin-bottom:12px;">${esc(q.q)}</div>
      <div class="sprint-options">
        ${shuffled.map((entry, i) => `
          <button class="sprint-opt placement-opt" data-orig="${entry.origIdx}">
            <span class="opt-key">${i + 1}</span>
            <span>${esc(entry.item)}</span>
          </button>`).join('')}
      </div>
      <div id="placement-explain-slot" style="margin-top:10px;"></div>`;

    box.querySelectorAll('.placement-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const orig = parseInt(btn.dataset.orig, 10);
        const ok = orig === q.ans;
        if (ok) placementScore += 1;
        else placementWrong.push(q);
        box.querySelectorAll('.placement-opt').forEach((b) => {
          b.disabled = true;
          if (parseInt(b.dataset.orig, 10) === q.ans) b.classList.add('correct');
          else if (b === btn) b.classList.add('wrong');
        });
        document.getElementById('placement-explain-slot').innerHTML = `
          <div class="sprint-feedback ${ok ? 'ok' : 'bad'}">
            <div style="flex:1;font-size:12.2px;">
              <strong>${ok ? '✅ Correto!' : '💡 Revisão recomendada:'}</strong> ${esc(q.correctReason)}<br/>
              <span style="opacity:0.85;"><strong>Distratores:</strong> ${esc(q.distractorReasons)}</span>
            </div>
            <button class="btn-primary-big" id="btn-place-next">Próxima ➔</button>
          </div>`;
        document.getElementById('btn-place-next')?.addEventListener('click', () => {
          placementIdx += 1;
          renderPlacementStep();
        });
      });
    });
  }

  /* =================================================================
     MODAL: DAILY PING (3 PERGUNTAS CURTAS · NÃO-BLOQUEANTE · SEÇÃO 11.3)
     ================================================================= */
  function openDailyPingModal() {
    const cmdCard = SPRINT_DRILLS.filter((d) => d.format === 'cmd')[Math.floor(Math.random() * 15)] || SPRINT_DRILLS[0];
    const outCards = SPRINT_DRILLS.filter((d) => d.format === 'output');
    const outCard = outCards[Math.floor(Math.random() * outCards.length)] || SPRINT_DRILLS[5];
    const bugCard = BUG_HUNTS[Math.floor(Math.random() * BUG_HUNTS.length)];
    const items = [
      { kind: '⚡ 1/3 · Comando', id: cmdCard.id, q: cmdCard.q, options: cmdCard.options, ans: cmdCard.ans, explain: cmdCard.explain },
      { kind: '📊 2/3 · Interpretar Saída', id: outCard.id, q: outCard.q, snippet: outCard.snippet, options: outCard.options, ans: outCard.ans, explain: outCard.explain },
      { kind: '🔍 3/3 · Identificar Bug', id: bugCard.id, q: `${bugCard.title}: ${bugCard.scenario}`, options: bugCard.lines, ans: bugCard.bugLine, explain: `${bugCard.explanation} (${bugCard.goldenRule})` },
    ];
    let idx = 0;

    const renderItem = () => {
      const box = document.getElementById('daily-ping-content');
      if (idx >= items.length) {
        box.innerHTML = `
          <div style="text-align:center;padding:20px;">
            <div style="font-size:42px;margin-bottom:8px;">🔔✅</div>
            <h3>Daily Ping Concluído!</h3>
            <p style="color:var(--text-secondary);margin:8px 0 14px;">Retenção reforçada em 2 minutos. Bom treino no Terminal Lab!</p>
            <button class="btn-primary-big" id="btn-dp-close">Voltar ao Terminal Lab</button>
          </div>`;
        document.getElementById('btn-dp-close')?.addEventListener('click', () => {
          document.getElementById('daily-ping-modal').classList.add('hidden');
          renderHUD();
        });
        return;
      }
      const it = items[idx];
      const opts = it.kind.includes('Bug') ? it.options.map((item, origIdx) => ({ item: `Linha ${origIdx + 1}: ${item}`, origIdx })) : shuffleWithIndex(it.options);
      box.innerHTML = `
        <div style="margin-bottom:8px;"><span class="mission-num-pill">${it.kind}</span></div>
        <div class="sprint-question" style="font-size:14px;margin-bottom:10px;">${esc(it.q)}</div>
        ${it.snippet ? `<pre style="background:#080d17;border:1px solid var(--border);border-radius:8px;padding:8px 10px;font-size:11.5px;color:#93c5fd;margin-bottom:10px;">${esc(it.snippet)}</pre>` : ''}
        <div class="sprint-options">
          ${opts.map((e, i) => `<button class="sprint-opt dp-opt" data-orig="${e.origIdx}"><span class="opt-key">${i + 1}</span><span>${esc(e.item)}</span></button>`).join('')}
        </div>
        <div id="dp-fb" style="margin-top:10px;"></div>`;
      box.querySelectorAll('.dp-opt').forEach((btn) => {
        btn.addEventListener('click', () => {
          const ok = parseInt(btn.dataset.orig, 10) === it.ans;
          State.markDailyPingDone(it.id);
          if (ok) State.addXP(20, '+20 XP 🔔 Daily Ping', false);
          box.querySelectorAll('.dp-opt').forEach((b) => {
            b.disabled = true;
            if (parseInt(b.dataset.orig, 10) === it.ans) b.classList.add('correct');
            else if (b === btn) b.classList.add('wrong');
          });
          document.getElementById('dp-fb').innerHTML = `
            <div class="sprint-feedback ${ok ? 'ok' : 'bad'}">
              <div style="flex:1;font-size:12.2px;"><strong>${ok ? '✅ Certo!' : '💡 Explicação:'}</strong> ${esc(it.explain)}</div>
              <button class="btn-primary-big" id="btn-dp-next">Continuar ➔</button>
            </div>`;
          document.getElementById('btn-dp-next')?.addEventListener('click', () => { idx += 1; renderItem(); });
        });
      });
    };

    renderItem();
    document.getElementById('daily-ping-modal').classList.remove('hidden');
  }

  /* =================================================================
     BADGES, TELEMETRIA LOCAL & RELATÓRIO DE MIGRAÇÃO (SEÇÕES 13 & 16)
     ================================================================= */
  function openBadgesModal() {
    const st = State.get();
    const ex = State.getEx200Radar();
    const tel = State.getTelemetrySummary();
    const due = State.getDueReviews();
    const mig = st.migrationReport;

    document.getElementById('badges-summary').textContent =
      `${Object.keys(st.badges).length}/${State.BADGES.length} conquistas · ${State.getDominatedStagesCount()}/10 etapas · Taxa sem ajuda: ${tel.cleanRate}%`;

    const content = document.getElementById('badges-content');
    content.innerHTML = `
      <div class="rhcsa-meter-box">
        <div style="display:flex;justify-content:space-between;font-weight:700;flex-wrap:wrap;gap:6px;">
          <span>🎓 Índice Interno EX200 (não é nota oficial Red Hat)</span>
          <span style="color:var(--sky)">${ex.score} / 300 (${ex.cleanPct}% sem ajuda)</span>
        </div>
        <div class="rhcsa-meter-track"><div class="rhcsa-meter-fill" style="width:${Math.round((ex.score / 300) * 100)}%"></div></div>
      </div>

      <div class="rhcsa-meter-box" style="margin-top:10px;">
        <div style="font-weight:700;margin-bottom:6px;color:var(--sky);">📊 Telemetria Local de Aprendizagem (100% privada no navegador)</div>
        <div class="radar-4states">
          <div class="r4-box"><div class="r4-num" style="color:var(--green)">${tel.cleanRate}%</div><div class="r4-lbl">Sucesso sem ajuda (${tel.cleanCount})</div></div>
          <div class="r4-box"><div class="r4-num" style="color:var(--amber)">${tel.assistedCount}</div><div class="r4-lbl">Vitórias assistidas</div></div>
          <div class="r4-box"><div class="r4-num">${tel.solutionReopens}</div><div class="r4-lbl">Aberturas de solução</div></div>
          <div class="r4-box"><div class="r4-num">${tel.medianSec ? `${Math.round(tel.medianSec / 60)}m` : '—'}</div><div class="r4-lbl">Tempo mediano/missão</div></div>
        </div>
      </div>

      ${mig ? `
        <div class="rhcsa-meter-box" style="margin-top:10px;border-color:rgba(56,189,248,0.4);">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
            <div style="font-size:12px;">
              <strong>🔄 Migração v${mig.fromVersion} → v${mig.toVersion} concluída:</strong>
              ${mig.migratedCount} missões preservadas · ${mig.splitPendingCount} divididas aguardando validação (🔎) · ${mig.skippedCount} ignoradas · XP preservado sem duplicação.
            </div>
            ${mig.canRollback ? '<button class="btn-nav" id="btn-rollback-mig">↩️ Rollback Migração</button>' : ''}
          </div>
        </div>` : ''}

      ${due.length > 0 ? `
        <div class="rhcsa-meter-box" style="margin-top:10px;">
          <div style="font-weight:700;margin-bottom:6px;color:var(--amber);">🔁 Revisões Pendentes (${due.length})</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${due.slice(0, 6).map((l) => `<button class="prereq-link pending" data-rev-id="${l.id}">🔁 ${l.id} · ${esc(l.title.slice(0, 30))}</button>`).join('')}
          </div>
        </div>` : ''}

      <div style="font-weight:700;margin-top:12px;font-size:13px;">🏆 Conquistas — Trilha Principal</div>
      <div class="badges-grid" style="margin-top:6px;">
        ${State.BADGES.filter((b) => b.track === 'core').map((b) => `
          <div class="badge-card ${st.badges[b.id] ? 'unlocked' : ''}">
            <div class="badge-ico">${b.ico}</div>
            <div><div class="badge-name">${esc(b.name)}</div><div class="badge-desc">${esc(b.desc)}</div></div>
          </div>`).join('')}
      </div>

      <div style="font-weight:700;margin-top:12px;font-size:13px;">☕ Conquistas — Especialização Opcional SRE/Middleware</div>
      <div class="badges-grid" style="margin-top:6px;">
        ${State.BADGES.filter((b) => b.track === 'sre').map((b) => `
          <div class="badge-card ${st.badges[b.id] ? 'unlocked' : ''}">
            <div class="badge-ico">${b.ico}</div>
            <div><div class="badge-name">${esc(b.name)}</div><div class="badge-desc">${esc(b.desc)}</div></div>
          </div>`).join('')}
      </div>`;

    content.querySelectorAll('[data-rev-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('badges-modal').classList.add('hidden');
        switchMode('lab');
        loadLesson(btn.dataset.revId);
      });
    });
    document.getElementById('btn-rollback-mig')?.addEventListener('click', () => {
      if (confirm('Deseja reverter a migração para o backup v2?')) {
        State.rollbackMigration();
        location.reload();
      }
    });

    document.getElementById('badges-modal').classList.remove('hidden');
  }

  /* =================================================================
     MODE SWITCHING & EVENT LISTENERS
     ================================================================= */
  function switchMode(mode) {
    activeMode = mode;
    if (sprintTimerIv && mode !== 'sprint') clearInterval(sprintTimerIv);
    if (Exam04UI && mode !== 'exam04') Exam04UI.stopTheoryTimer();
    document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    document.querySelectorAll('.view-container').forEach((v) => v.classList.remove('active'));
    document.getElementById(`view-${mode}`).classList.add('active');

    if (mode === 'sprint') startSprint(sprintFilter);
    if (mode === 'bughunt') renderBugHunt();
    if (mode === 'cheatsheet') renderCheatsheet();
    if (mode === 'exam04' && Exam04UI) Exam04UI.render();
    if (mode === 'lab') document.getElementById('term-input')?.focus();
  }

  document.querySelectorAll('.mode-btn').forEach((btn) => btn.addEventListener('click', () => switchMode(btn.dataset.mode)));
  document.getElementById('hud-rhcsa')?.addEventListener('click', () => { closeHudPopover(); switchMode('cheatsheet'); });

  // Sprint mode, timer & filter listeners
  document.getElementById('btn-sprint-only-done')?.addEventListener('click', () => { State.get().sprintOnlyDone = true; State.save(); startSprint(sprintFilter); });
  document.getElementById('btn-sprint-all-open')?.addEventListener('click', () => { State.get().sprintOnlyDone = false; State.save(); startSprint(sprintFilter); });
  ['off', 'normal', 'fast'].forEach((tm) => {
    document.getElementById(`btn-timer-${tm}`)?.addEventListener('click', () => {
      State.get().sprintTimerMode = tm;
      State.save();
      startSprint(sprintFilter);
    });
  });
  document.querySelectorAll('#sprint-filters .filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#sprint-filters .filter-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      startSprint(btn.dataset.filter);
    });
  });

  // Bug Hunt filters
  document.querySelectorAll('#bug-type-filters .filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#bug-type-filters .filter-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      bugTypeFilter = btn.dataset.btype;
      bugAnswered = false;
      bugHintStep = 0;
      renderBugHunt();
    });
  });

  // Inspector & search
  document.querySelectorAll('.insp-tab').forEach((btn) => btn.addEventListener('click', () => InspectorUI.setTab(btn.dataset.tab, sim)));
  document.getElementById('lesson-search')?.addEventListener('input', (e) => { searchQuery = e.target.value.trim(); renderSidebar(); });

  // Drawers
  function toggleDrawer(drawerId, btnId, marksSolution = false) {
    const el = document.getElementById(drawerId);
    const btn = document.getElementById(btnId);
    const opening = el.classList.contains('hidden');
    ['drawer-hint-concept', 'drawer-hint-cmds', 'drawer-solution', 'drawer-why'].forEach((id) => document.getElementById(id).classList.add('hidden'));
    ['btn-hint-concept', 'btn-hint-cmds', 'btn-solution', 'btn-why'].forEach((id) => document.getElementById(id).classList.remove('open'));
    if (opening) {
      el.classList.remove('hidden');
      btn.classList.add('open');
      if (marksSolution) {
        openedSolution = true;
        State.recordSolutionOpen(currentLesson.id);
      }
    }
  }
  document.getElementById('btn-hint-concept')?.addEventListener('click', () => toggleDrawer('drawer-hint-concept', 'btn-hint-concept', false));
  document.getElementById('btn-hint-cmds')?.addEventListener('click', () => toggleDrawer('drawer-hint-cmds', 'btn-hint-cmds', false));
  document.getElementById('btn-solution')?.addEventListener('click', () => toggleDrawer('drawer-solution', 'btn-solution', true));
  document.getElementById('btn-why')?.addEventListener('click', () => toggleDrawer('drawer-why', 'btn-why', false));
  document.getElementById('btn-exec-solution')?.addEventListener('click', runAutoSolution);

  // Boss Variant & Back to Avaliação 04/01 buttons
  document.getElementById('btn-back-exam04')?.addEventListener('click', () => switchMode('exam04'));
  document.getElementById('btn-boss-variant')?.addEventListener('click', () => {
    const gen = window.PG2.generateBossVariant;
    if (currentLesson && currentLesson.hasVariants && gen) {
      const summary = gen(currentLesson.id);
      loadLesson(currentLesson.id);
      showToast('🎲', 'Nova Variante Sorteada!', summary || 'Novos parâmetros gerados sem decoreba!', 'badge');
    }
  });

  // Navigation (scoped cleanly to active track: Core / SRE / Avaliação 04/01)
  function goRelative(delta) {
    const list = currentLesson.track === 'exam04'
      ? getExam04Lessons()
      : currentLesson.track === 'sre'
      ? SRE_LESSONS
      : CORE_LESSONS;
    const idx = list.findIndex((l) => l.id === currentLesson.id);
    const next = list[idx + delta];
    if (next) loadLesson(next.id);
  }
  document.getElementById('btn-prev-lesson')?.addEventListener('click', () => goRelative(-1));
  document.getElementById('btn-next-lesson')?.addEventListener('click', () => goRelative(1));
  document.getElementById('btn-banner-next')?.addEventListener('click', () => goRelative(1));
  document.getElementById('btn-term-reset')?.addEventListener('click', () => loadLesson(currentLesson.id));

  document.getElementById('btn-banner-bug')?.addEventListener('click', (e) => {
    const bid = e.currentTarget.dataset.bugId;
    if (bid) { bugTypeFilter = 'all'; activeBugId = bid; bugAnswered = false; bugHintStep = 0; switchMode('bughunt'); }
  });

  document.getElementById('btn-due-reviews')?.addEventListener('click', () => {
    closeHudPopover();
    const due = State.getDueReviews();
    if (due.length) {
      switchMode('lab');
      loadLesson(due[0].id);
      showToast('🔁', 'Revisão Espaçada!', `Refaça "${due[0].id} · ${due[0].title}" sem ajuda para reter!`, 'badge');
    }
  });

  // Right Pane Tab Switcher (Terminal | Inspetor VM)
  function setRightPane(pane) {
    document.querySelectorAll('.ws-tab').forEach((b) => b.classList.toggle('active', b.dataset.pane === pane));
    document.getElementById('pane-terminal')?.classList.toggle('hidden', pane !== 'terminal');
    document.getElementById('pane-inspector')?.classList.toggle('hidden', pane !== 'inspector');
    if (pane === 'inspector') InspectorUI.render(sim);
    else document.getElementById('term-input')?.focus();
  }
  document.querySelectorAll('.ws-tab').forEach((btn) => btn.addEventListener('click', () => setRightPane(btn.dataset.pane)));

  // Trails Drawer & Stage Dropdown
  document.getElementById('btn-open-trails')?.addEventListener('click', openTrailsDrawer);
  document.getElementById('btn-open-trails-footer')?.addEventListener('click', openTrailsDrawer);
  document.getElementById('btn-close-trails')?.addEventListener('click', closeTrailsDrawer);
  document.getElementById('trails-backdrop')?.addEventListener('click', closeTrailsDrawer);
  document.getElementById('stage-select')?.addEventListener('change', (e) => {
    searchQuery = '';
    const sInp = document.getElementById('lesson-search');
    if (sInp) sInp.value = '';
    activeCategory = e.target.value;
    renderSidebar();
  });

  // Profile / HUD Popover
  document.getElementById('btn-hud-popover')?.addEventListener('click', (e) => {
    e.stopPropagation();
    const pop = document.getElementById('hud-popover');
    const opening = pop.classList.contains('hidden');
    pop.classList.toggle('hidden', !opening);
    e.currentTarget.setAttribute('aria-expanded', String(opening));
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.hud-popover-wrap')) closeHudPopover();
  });

  // Focus Mode
  function toggleFocusMode(forceState = null) {
    const lab = document.getElementById('view-lab');
    const bar = document.getElementById('focus-bar');
    const btn = document.getElementById('btn-focus-mode');
    const next = forceState !== null ? forceState : !lab.classList.contains('focus-active');
    lab.classList.toggle('focus-active', next);
    bar?.classList.toggle('hidden', !next);
    btn?.classList.toggle('active', next);
    if (next) document.getElementById('term-input')?.focus();
  }
  document.getElementById('btn-focus-mode')?.addEventListener('click', () => {
    if (activeMode !== 'lab') switchMode('lab');
    toggleFocusMode();
  });
  document.getElementById('btn-exit-focus')?.addEventListener('click', () => toggleFocusMode(false));

  // Modals: Daily Ping, Placement, Badges
  document.getElementById('btn-daily-ping')?.addEventListener('click', () => { closeHudPopover(); openDailyPingModal(); });
  document.getElementById('btn-dismiss-daily-ping')?.addEventListener('click', () => {
    State.dismissDailyPingToday();
    document.getElementById('daily-ping-modal').classList.add('hidden');
    renderHUD();
  });

  document.getElementById('btn-placement')?.addEventListener('click', () => { closeHudPopover(); openPlacementModal(); });
  document.getElementById('btn-skip-placement')?.addEventListener('click', () => {
    State.applyPlacementResult(1);
    document.getElementById('placement-modal').classList.add('hidden');
  });

  document.getElementById('btn-badges')?.addEventListener('click', () => { closeHudPopover(); openBadgesModal(); });
  document.getElementById('btn-close-badges')?.addEventListener('click', () => document.getElementById('badges-modal').classList.add('hidden'));
  document.getElementById('badges-modal')?.addEventListener('click', (e) => { if (e.target.id === 'badges-modal') e.target.classList.add('hidden'); });

  document.getElementById('btn-sound')?.addEventListener('click', () => {
    const st = State.get();
    st.soundEnabled = !st.soundEnabled;
    SoundFX.setEnabled(st.soundEnabled);
    State.save();
    renderHUD();
    if (st.soundEnabled) SoundFX.stepComplete(2);
  });

  function handleResetAll() {
    closeHudPopover();
    if (confirm('Deseja zerar todo o seu progresso, XP, Caderno de Erros, Telemetria e revisões SRS para começar do zero?')) {
      State.resetAll();
      if (activeMode !== 'lab') switchMode('lab');
      loadLesson(getAllLessons()[0].id);
      if (Exam04UI && activeMode === 'exam04') Exam04UI.render();
      showToast('↺', 'Começando do zero!', 'Progresso zerado — boa jornada a partir da M01.', 'ok');
    }
  }
  document.getElementById('btn-reset-all')?.addEventListener('click', handleResetAll);
  document.getElementById('btn-reset-top')?.addEventListener('click', handleResetAll);

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeTrailsDrawer();
      closeHudPopover();
    }
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    const anyModalOpen = ['placement-modal', 'daily-ping-modal', 'grub-modal', 'badges-modal']
      .some((id) => !document.getElementById(id)?.classList.contains('hidden')) ||
      !!document.getElementById('vimEditorOverlay') ||
      !!document.getElementById('nanoEditorOverlay') ||
      !!document.getElementById('lessPagerOverlay');
    if (activeMode === 'lab' && !anyModalOpen) {
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        goRelative(1);
      } else if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
        if (e.key === 'F' && e.shiftKey) {
          e.preventDefault();
          toggleFocusMode();
        } else if (!e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'n') {
          e.preventDefault();
          goRelative(1);
        }
      }
    } else if (activeMode === 'sprint' && tag !== 'input') {
      if (['1', '2', '3', '4'].includes(e.key) && !sprintAnswered) {
        const card = sprintPool[sprintIdx];
        if (card && (card.format === 'cmd' || card.format === 'output')) {
          const pos = parseInt(e.key, 10) - 1;
          const entry = sprintShuffledOpts[pos];
          if (entry) answerSprint(entry.origIdx === card.ans, pos);
        }
      } else if (e.key === 'Enter' && sprintAnswered) {
        sprintIdx += 1;
        renderSprintCard();
      }
    }
  });

  // Init Exam04 Tab + Terminal & Boot First Lesson
  if (Exam04UI) {
    Exam04UI.init((missionId) => {
      switchMode('lab');
      loadLesson(missionId);
    });
  }
  if (TerminalUI.setOnNextRequested) {
    TerminalUI.setOnNextRequested(() => {
      if (activeMode !== 'lab' || !missionAlreadyWonThisLoad) return false;
      goRelative(1);
      return true;
    });
  }
  TerminalUI.init(sim, () => {
    InspectorUI.render(sim);
    renderSteps(true);
    renderHUD();
  });

  loadLesson(currentLesson.id);

  // Etapa 0 Opcional na 1ª visita (1 clique para pular!)
  if (!State.get().placementDone && Object.keys(State.get().completedLessons).length === 0) {
    openPlacementModal();
  }
});
