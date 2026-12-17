/* =====================================================================
   APP ORCHESTRATOR v2 — TRILHA PEDAGÓGICA (10 ETAPAS · 73 MISSÕES)
   Teste de Nível · Modelo Mental · 3 Fases · Ajuda em Degraus · SRS ·
   Caderno de Erros · Sprint 4 Formatos · Caça ao Bug · Radar 4 Estados
   ===================================================================== */
window.PG2 = window.PG2 || {};

document.addEventListener('DOMContentLoaded', () => {
  const {
    State, SoundFX, launchConfetti, floatXP, showToast,
    CATEGORIES, LESSONS, SPRINT_DRILLS, BUG_HUNTS, CHEATSHEET_CARDS,
    COMMAND_LIBRARY, PLACEMENT_QUESTIONS, generateBossVariant,
    SystemSim, InspectorUI, TerminalUI,
  } = window.PG2;

  State.load();
  const sim = new SystemSim();

  let activeMode = 'lab';
  let currentLesson = LESSONS.find((l) => l.id === State.get().currentLessonId) || LESSONS[0];
  let activeCategory = currentLesson.category;
  let searchQuery = '';
  let openedSolution = false;
  let isDemoRun = false;
  let prevCompletedSteps = new Set();
  let missionAlreadyWonThisLoad = false;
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

  // Bug Hunt state
  let bugTypeFilter = 'all';
  let activeBugId = BUG_HUNTS[0]?.id;
  let bugAnswered = false;

  // Placement state
  let placementIdx = 0;
  let placementScore = 0;

  function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function diffStars(n) {
    const v = Math.max(1, Math.min(3, n || 1));
    return '★'.repeat(v) + '☆'.repeat(3 - v);
  }

  /* =================================================================
     HUD RENDERING (STAGE-DRIVEN LEVEL + EXPLAINED RHCSA 0/300 + SRS)
     ================================================================= */
  function renderHUD() {
    const st = State.get();
    const { current, next, pct, domStages } = State.getRank();
    const { score, counts } = State.estimateRhcsaScore();
    const dueList = State.getDueReviews();

    document.getElementById('hud-rank-label').textContent = `Lv ${current.level} · ${current.title}`;
    document.getElementById('hud-xp-text').textContent = `${domStages}/10 etapas · ${st.xp} XP`;
    document.getElementById('hud-xp-fill').style.width = `${pct}%`;

    const comboEl = document.getElementById('hud-combo');
    document.getElementById('hud-combo-val').textContent = `x${st.combo}`;
    comboEl.classList.toggle('on-fire', st.combo >= 3);

    const dailyEl = document.getElementById('hud-daily');
    document.getElementById('hud-daily-val').textContent = `${st.dailyCount}/${st.dailyGoal}`;
    dailyEl.classList.toggle('goal-done', st.dailyCount >= st.dailyGoal);

    const rhEl = document.getElementById('hud-rhcsa');
    document.getElementById('hud-rhcsa-val').textContent = `${score}/300`;
    rhEl.classList.toggle('passed', score >= 210);
    rhEl.classList.toggle('close', score >= 160 && score < 210);

    document.getElementById('hud-badges-count').textContent = Object.keys(st.badges).length;

    const soundBtn = document.getElementById('btn-sound');
    soundBtn.textContent = st.soundEnabled ? '🔊' : '🔇';
    soundBtn.classList.toggle('active', st.soundEnabled);

    // Sidebar progress
    const total = LESSONS.length;
    const doneCount = Object.keys(st.completedLessons).length;
    const cleanCount = Object.keys(st.completedLessons).filter((id) => {
      const s = State.getLessonRadarState(id);
      return s === 'clean' || s === 'fixed';
    }).length;
    const fixedCount = Object.keys(st.completedLessons).filter((id) => State.getLessonRadarState(id) === 'fixed').length;
    const donePct = Math.round((doneCount / total) * 100);

    document.getElementById('lab-progress-text').textContent = `${doneCount}/${total} (${donePct}%)`;
    document.getElementById('lab-progress-fill').style.width = `${donePct}%`;
    document.getElementById('lab-mastery-text').textContent = `⭐ ${cleanCount} Sem ajuda · 🧠 ${fixedCount} Fixados`;
    document.getElementById('lab-streak-text').textContent = `🔥 ${st.streakDays} dia${st.streakDays > 1 ? 's' : ''}`;

    const dueBtn = document.getElementById('btn-due-reviews');
    if (dueBtn) {
      document.getElementById('due-reviews-count').textContent = dueList.length;
      dueBtn.classList.toggle('hidden', dueList.length === 0);
    }

    const subTip = document.getElementById('subbar-srs-slot');
    if (subTip) {
      const errCount = State.getTopErrors(5).length;
      subTip.innerHTML = dueList.length > 0
        ? `<span>🔁 <strong>${dueList.length} revisão(ões) espaçada(s) vencida(s) hoje!</strong> Refaça sem ajuda para subir para 🧠 Fixado (+XP bônus!)</span>`
        : errCount > 0
        ? `<span>📓 <strong>${errCount} padrão(ões) no Caderno de Erros</strong> · Abra <strong>Cola &amp; Radar</strong> ou <strong>🏆</strong> para revisar seus pontos fracos</span>`
        : `<span>💡 Sem abrir Solução = <strong>+50% XP 🏆</strong> · Revisões espaçadas em <strong>1 → 3 → 7 → 21 dias</strong> fixam no Radar RHCSA</span>`;
    }
  }

  /* =================================================================
     LEFT SIDEBAR (10 STAGES IN SYMMETRIC 5x2 GRID + MISSION LIST)
     ================================================================= */
  function renderSidebar() {
    const st = State.get();
    const catGrid = document.getElementById('category-grid');
    catGrid.innerHTML = CATEGORIES.map((c) => {
      const catLessons = LESSONS.filter((l) => l.category === c.id);
      const done = catLessons.filter((l) => st.completedLessons[l.id]).length;
      const isAct = activeCategory === c.id && !searchQuery;
      return `
        <button class="cat-card ${c.isBoss ? 'boss-cat' : ''} ${isAct ? 'active' : ''}" data-cat="${c.id}">
          <span class="cat-name">${c.icon} ${c.label}</span>
          <span class="cat-frac">${done}/${catLessons.length}</span>
        </button>`;
    }).join('');

    catGrid.querySelectorAll('.cat-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        searchQuery = '';
        document.getElementById('lesson-search').value = '';
        activeCategory = btn.dataset.cat;
        const firstInCat = LESSONS.find((l) => l.category === activeCategory);
        if (firstInCat && currentLesson.category !== activeCategory) {
          loadLesson(firstInCat.id);
        } else {
          renderSidebar();
        }
      });
    });

    let visible = LESSONS;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      visible = LESSONS.filter((l) =>
        l.title.toLowerCase().includes(q) ||
        l.desc.toLowerCase().includes(q) ||
        (l.newCmds || []).join(' ').toLowerCase().includes(q) ||
        l.solution.join(' ').toLowerCase().includes(q)
      );
      document.getElementById('active-cat-title').textContent = `🔍 Resultados para "${searchQuery}"`;
      document.getElementById('active-cat-count').textContent = `${visible.length} encontradas`;
    } else {
      const catObj = CATEGORIES.find((c) => c.id === activeCategory);
      visible = LESSONS.filter((l) => l.category === activeCategory);
      const done = visible.filter((l) => st.completedLessons[l.id]).length;
      document.getElementById('active-cat-title').textContent = catObj ? catObj.fullTitle : '';
      document.getElementById('active-cat-count').textContent = `${done}/${visible.length}`;
    }

    const listEl = document.getElementById('lesson-list');
    listEl.innerHTML = visible.map((l) => {
      const radarState = State.getLessonRadarState(l.id);
      const isActive = l.id === currentLesson.id;
      const dot = radarState === 'fixed' ? '🧠' : radarState === 'clean' ? '★' : radarState === 'assisted' ? '✓' : '○';
      const pillCls = l.optional ? 'pill-optional'
        : l.origin.includes('RHEL 10') ? 'pill-rhel'
        : l.origin.includes('RHCSA') ? 'pill-rhcsa'
        : l.origin.includes('DIA A DIA') ? 'pill-daily'
        : 'pill-prod';
      const due = st.completedLessons[l.id]?.nextReviewAt && st.completedLessons[l.id].nextReviewAt <= Date.now();
      return `
        <button class="lesson-item ${isActive ? 'active' : ''} ${radarState !== 'unseen' ? (radarState === 'clean' || radarState === 'fixed' ? 'done mastered' : 'done') : ''}" data-lesson="${l.id}">
          <span class="lesson-status-dot">${dot}</span>
          <div class="lesson-item-text">
            <div class="lesson-item-title">${due ? '🔁 ' : ''}${esc(l.title)}</div>
            <div class="lesson-item-sub">
              <span class="pill-mini ${pillCls}">${esc(l.origin.split('·')[0].trim())}</span>
              <span class="pill-mini pill-crit">${diffStars(l.diffLevel)}</span>
              <span>${l.estMin || 6}m</span>
              <span>+${l.xp} XP</span>
            </div>
          </div>
        </button>`;
    }).join('');

    listEl.querySelectorAll('.lesson-item').forEach((btn) => {
      btn.addEventListener('click', () => loadLesson(btn.dataset.lesson));
    });
  }

  /* =================================================================
     MISSION LOADING (10-BLOCK PEDAGOGICAL MOLD)
     ================================================================= */
  function loadLesson(lessonId, customLessonObj = null) {
    if (autoExecTimer) { clearInterval(autoExecTimer); autoExecTimer = null; }
    const baseLesson = LESSONS.find((l) => l.id === lessonId) || LESSONS[0];
    const lesson = customLessonObj || baseLesson;

    currentLesson = lesson;
    activeCategory = lesson.category;
    openedSolution = false;
    isDemoRun = false;
    prevCompletedSteps = new Set();
    missionAlreadyWonThisLoad = false;

    const st = State.get();
    st.currentLessonId = baseLesson.id;
    st.currentCategory = baseLesson.category;
    State.save();

    sim.resetForLesson(lesson);
    InspectorUI.setTab(lesson.defaultTab || 'system', sim);

    const idx = LESSONS.findIndex((l) => l.id === baseLesson.id);
    document.getElementById('mission-num').textContent = `Etapa ${lesson.stage} · #${idx + 1}/${LESSONS.length}`;
    document.getElementById('mission-origin').textContent = lesson.origin;
    const diffEl = document.getElementById('mission-diff');
    diffEl.textContent = `${diffStars(lesson.diffLevel)} · ~${lesson.estMin || 6} min`;
    diffEl.className = 'mission-diff-pill' + (lesson.diffLevel <= 2 ? ' mid' : '');
    document.getElementById('mission-xp').textContent = `+${lesson.xp} XP`;
    document.getElementById('mission-title').textContent = lesson.title;
    document.getElementById('mission-desc').innerHTML = lesson.desc;

    // Boss Variant button
    const varBtn = document.getElementById('btn-boss-variant');
    if (varBtn) varBtn.classList.toggle('hidden', !lesson.supportsVariant);

    // Block 2: Prerequisites bar
    const prereqEl = document.getElementById('mission-prereqs');
    const prereqs = lesson.prereqs || [];
    if (prereqs.length > 0) {
      prereqEl.classList.remove('hidden');
      prereqEl.innerHTML = '<span>🔗 Pré-requisitos:</span>' + prereqs.map((pid) => {
        const pl = LESSONS.find((x) => x.id === pid);
        const done = !!st.completedLessons[pid];
        return `<button class="prereq-link ${done ? 'done' : 'pending'}" data-goto="${pid}" title="${done ? 'Pré-requisito concluído (clique para revisar)' : 'Recomendado fazer antes (clique para abrir)'}">${done ? '✓' : '○'} ${esc(pl ? pl.title.slice(0, 34) : pid)}</button>`;
      }).join('');
      prereqEl.querySelectorAll('.prereq-link').forEach((b) => {
        b.addEventListener('click', () => loadLesson(b.dataset.goto));
      });
    } else {
      prereqEl.classList.add('hidden');
    }

    // Block 4: Mental Model + ASCII Diagram + Objective + New Cmds (<= 4)
    document.getElementById('mission-new-cmds').innerHTML = (lesson.newCmds || [])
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
    document.getElementById('mission-objective').innerHTML = `<strong>🎯 Objetivo verificável:</strong> ${esc(lesson.objective || '')}`;

    // Auto-Executar button state: Demo (0 XP) until completed manually!
    const execBtn = document.getElementById('btn-exec-solution');
    const alreadyDoneManually = !!st.completedLessons[baseLesson.id];
    execBtn.textContent = alreadyDoneManually ? '▶ Rever (Auto)' : '👁️ Demo (0 XP)';
    execBtn.title = alreadyDoneManually
      ? 'Você já concluiu esta missão! Clique para assistir a revisão automática.'
      : 'Princípio de fixação: assistir não substitui digitar! Roda em Modo Demo (0 XP, não marca concluída).';

    document.getElementById('btn-prev-lesson').disabled = idx <= 0;
    document.getElementById('btn-next-lesson').disabled = idx >= LESSONS.length - 1;

    // Reset drawers & completion banner
    ['drawer-hint-concept', 'drawer-hint-cmds', 'drawer-solution', 'drawer-why'].forEach((id) => document.getElementById(id).classList.add('hidden'));
    ['btn-hint-concept', 'btn-hint-cmds', 'btn-solution', 'btn-why'].forEach((id) => document.getElementById(id).classList.remove('open'));
    document.getElementById('complete-banner').classList.add('hidden');

    document.getElementById('drawer-hint-concept').innerHTML = `<strong>💡 Degrau 1 — Conceito (mantém bônus 🏆 Sem Spotter):</strong> ${esc(lesson.hintConcept || '')}`;
    document.getElementById('drawer-hint-cmds').innerHTML = `<strong>🧭 Degrau 2 — Comandos (mantém bônus 🏆 Sem Spotter):</strong> ${esc(lesson.hintCmds || '')}`;
    document.getElementById('drawer-solution').innerHTML = `
      <strong>🔑 Degrau 3 — Solução Completa (remove +50% XP e agenda revisão em 24h):</strong>
      <pre>${esc(lesson.solution.join('\n'))}</pre>`;
    document.getElementById('drawer-why').innerHTML = `
      <strong>⚠️ Armadilha típica:</strong> ${esc(lesson.trap || '')}<br/>
      <strong>🧠 Por que isso importa no RHEL 10 &amp; Trabalho:</strong> ${esc(lesson.why || '')}`;

    // Man chips
    const manBox = document.getElementById('man-chips');
    manBox.innerHTML = (lesson.manCmds || []).map((m) => `<button class="man-chip" data-man="${m}">📖 man ${m}</button>`).join('');
    manBox.querySelectorAll('.man-chip').forEach((btn) => {
      btn.addEventListener('click', () => TerminalUI.executeCommand(`man ${btn.dataset.man}`));
    });

    // Terminal intro
    TerminalUI.clear();
    TerminalUI.appendCallout(
      `Etapa ${lesson.stage} · ${lesson.origin} — ${lesson.title}`,
      `${lesson.desc}<br/><span style="color:#86efac;">🎯 Meta: ${esc(lesson.objective || '')}</span>`,
      lesson.category === 'stage10'
    );
    TerminalUI.updatePrompt();

    renderSteps(false);
    renderSidebar();
    renderHUD();
    InspectorUI.render(sim);
    document.getElementById('term-input')?.focus();
  }

  /* ---- Live 3-Phase Step Evaluation ---- */
  function renderSteps(grantStepFx = true) {
    const box = document.getElementById('steps-checklist');
    let totalDone = 0;

    const phaseMeta = {
      observe: { cls: 'phase-observe', txt: '👁️ OBSERVAR' },
      act: { cls: 'phase-act', txt: '🛠️ AGIR' },
      verify: { cls: 'phase-verify', txt: '✅ PROVAR' },
    };

    box.innerHTML = currentLesson.steps.map((st, idx) => {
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
      return `
        <div class="step-pill ${ok ? 'done' : ''}">
          <span class="step-check">${ok ? '✓' : idx + 1}</span>
          <span class="phase-tag ${pm.cls}">${pm.txt}</span>
          <span>${esc(st.label)}</span>
        </div>`;
    }).join('');

    // Check full mission completion!
    if (totalDone === currentLesson.steps.length && !missionAlreadyWonThisLoad) {
      missionAlreadyWonThisLoad = true;
      const banner = document.getElementById('complete-banner');
      const bugBtn = document.getElementById('btn-banner-bug');

      if (isDemoRun) {
        document.getElementById('complete-ico').textContent = '👁️';
        document.getElementById('complete-headline').textContent = `Modo Demo concluído (0 XP) — Agora é a sua vez!`;
        document.getElementById('complete-sub').textContent = 'Ver o comando rodar não grava na memória. Clique em 🔄 Reset no terminal e digite você mesmo para ganhar XP e avançar na trilha!';
        document.getElementById('complete-golden').innerHTML = currentLesson.goldenRule ? `⭐ <strong>Regra de Ouro:</strong> ${esc(currentLesson.goldenRule)}` : '';
        bugBtn.classList.add('hidden');
        banner.classList.remove('hidden');
        return;
      }

      const res = State.completeLesson(currentLesson.id, currentLesson.xp, openedSolution, false);
      const cleanNow = !openedSolution;
      SoundFX.missionWin(cleanNow);
      launchConfetti(cleanNow ? 105 : 65);

      document.getElementById('complete-ico').textContent = res.status === 'fixed' ? '🧠' : cleanNow ? '🏆' : '🎉';
      document.getElementById('complete-headline').textContent = res.status === 'fixed'
        ? `OBJETIVO FIXADO! "${currentLesson.title}"`
        : cleanNow
        ? `MAESTRIA SEM SPOTTER! "${currentLesson.title}"`
        : `Missão concluída (com Solução): "${currentLesson.title}"`;
      document.getElementById('complete-sub').textContent = res.isFirst
        ? `+${res.earned} XP • ${cleanNow ? `Bônus +50% Sem Spotter! Revisão agendada em ${res.nextDays} dia(s).` : 'Como a Solução foi aberta, ela volta para revisão em 24h!'}`
        : `+${res.earned} XP • Revisão concluída! Próxima revisão espaçada em ${res.nextDays} dia(s).`;
      document.getElementById('complete-golden').innerHTML =
        (currentLesson.goldenRule ? `⭐ <strong>Regra de Ouro:</strong> ${esc(currentLesson.goldenRule)}` : '') +
        (currentLesson.transfer ? `<br/>🔁 <strong>Transferência:</strong> ${esc(currentLesson.transfer)}` : '');

      if (currentLesson.bugId) {
        bugBtn.classList.remove('hidden');
        bugBtn.dataset.bugId = currentLesson.bugId;
      } else {
        bugBtn.classList.add('hidden');
      }

      banner.classList.remove('hidden');
      renderHUD();
      renderSidebar();
    }
  }

  function runAutoSolution() {
    if (autoExecTimer) { clearInterval(autoExecTimer); autoExecTimer = null; }
    const alreadyDone = !!State.get().completedLessons[currentLesson.id];
    isDemoRun = !alreadyDone;
    openedSolution = true;

    showToast(
      isDemoRun ? '👁️' : '🤖',
      isDemoRun ? 'Modo Demo (0 XP)' : 'Revisão Automática',
      isDemoRun
        ? 'Assistindo passo a passo (0 XP e não marca concluída). Depois clique em 🔄 Reset e digite você mesmo!'
        : 'Reexecutando os comandos da missão já concluída para revisão visual.',
      isDemoRun ? 'warn' : 'ok'
    );

    const cmds = [...currentLesson.solution];
    let i = 0;
    autoExecTimer = setInterval(() => {
      if (i >= cmds.length) {
        clearInterval(autoExecTimer);
        autoExecTimer = null;
        return;
      }
      const c = cmds[i++];
      if (c === 'reboot' && !sim.grubChallenge) {
        clearInterval(autoExecTimer);
        autoExecTimer = null;
        TerminalUI.runRebootAnimation(() => {
          InspectorUI.render(sim);
          renderSteps(true);
        });
      } else {
        TerminalUI.executeCommand(c);
      }
    }, 480);
  }

  /* =================================================================
     VIEW 2: SPRINT / REFLEXO (4 FORMATOS · 20s / 45s · LIGADO ÀS MISSÕES)
     ================================================================= */
  function startSprint(filter = sprintFilter) {
    sprintFilter = filter;
    if (sprintTimerIv) clearInterval(sprintTimerIv);
    const st = State.get();

    document.getElementById('btn-sprint-only-done')?.classList.toggle('active', !!st.sprintOnlyDone);
    document.getElementById('btn-sprint-all-open')?.classList.toggle('active', !st.sprintOnlyDone);

    let list = filter === 'all' ? SPRINT_DRILLS : SPRINT_DRILLS.filter((d) => d.cat === filter);
    if (st.sprintOnlyDone) {
      const doneSet = st.completedLessons;
      list = list.filter((d) => !d.lessonId || !!doneSet[d.lessonId]);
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

    if (sprintPool.length === 0) {
      stage.innerHTML = `
        <div style="text-align:center;padding:28px 14px;">
          <div style="font-size:42px;margin-bottom:8px;">🎯</div>
          <h3 style="font-size:18px;margin-bottom:6px;">Nenhuma carta liberada neste filtro ainda!</h3>
          <p style="color:var(--text-secondary);max-width:520px;margin:0 auto 16px;">
            Pelo princípio pedagógico, o Sprint cobra primeiro o que você <strong>já praticou no Terminal Lab</strong> (evitando chute!). Conclua 1 missão na etapa escolhida ou ative o <strong>Modo Livre</strong> acima.
          </p>
          <button class="btn-primary-big" id="btn-sprint-unlock-free">🔓 Alternar para Modo Livre (Todas as ${SPRINT_DRILLS.length} Cartas)</button>
        </div>`;
      document.getElementById('btn-sprint-unlock-free')?.addEventListener('click', () => {
        State.get().sprintOnlyDone = false;
        State.save();
        startSprint(sprintFilter);
      });
      return;
    }

    if (sprintIdx >= sprintPool.length) {
      launchConfetti(95);
      SoundFX.levelUp();
      State.markDailyActivity();
      stage.innerHTML = `
        <div style="text-align:center;padding:24px 10px;">
          <div style="font-size:46px;margin-bottom:8px;">🏁</div>
          <h3 style="font-size:21px;margin-bottom:6px;">Sessão de Revisão Concluída!</h3>
          <p style="color:var(--text-secondary);margin-bottom:16px;">Você acertou <strong style="color:var(--green)">${sprintSessionScore} de ${sprintPool.length}</strong> cartas! Melhor sequência: <strong style="color:var(--orange)">x${Math.max(1, sprintCombo)}</strong> · Ofensiva diária garantida 🔥</p>
          <button class="btn-primary-big" id="btn-sprint-restart">⚡ Nova Rodada de Revisão</button>
        </div>`;
      document.getElementById('btn-sprint-restart')?.addEventListener('click', () => startSprint(sprintFilter));
      return;
    }

    const card = sprintPool[sprintIdx];
    sprintAnswered = false;
    sprintCardMaxTime = card.timeSec || (card.fmt === 'output' || card.fmt === 'order' ? 45 : 20);
    sprintTimeLeft = sprintCardMaxTime;

    const fmtLabels = {
      cmd: '⚡ Comando (20s)',
      blank: '✏️ Complete a Lacuna (20s)',
      output: '📊 Interpretar Saída (45s)',
      order: '🔢 Ordene os Passos (45s)',
    };

    const feverTag = sprintCombo >= 5
      ? '<span class="status-tag crit" style="background:rgba(251,146,60,0.25);color:var(--orange);">🔥 SEQUÊNCIA x5 (3x XP!)</span>'
      : sprintCombo >= 2
      ? `<span class="status-tag warn">🔥 SEQUÊNCIA x${sprintCombo}</span>`
      : '<span class="status-tag info">PRECISÃO PRIMEIRO</span>';

    stage.innerHTML = `
      <div class="sprint-top">
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span class="mission-num-pill">Carta ${sprintIdx + 1}/${sprintPool.length}</span>
          <span class="mission-tag-pill">${esc(card.tag)}</span>
          <span class="pill-mini pill-rhcsa">${fmtLabels[card.fmt] || '⚡ Drill'}</span>
          ${feverTag}
        </div>
        <span class="stat-pill" id="sprint-clock">⏱️ ${sprintTimeLeft.toFixed(1)}s</span>
      </div>
      <div class="sprint-timer-track"><div class="sprint-timer-fill" id="sprint-timer-fill" style="width:100%"></div></div>
      <div class="sprint-question">${card.q}</div>
      <div class="sprint-options">
        ${card.opts.map((o, i) => `
          <button class="sprint-opt" data-idx="${i}">
            <span class="opt-key">${i + 1}</span>
            <span>${esc(o)}</span>
          </button>`).join('')}
      </div>
      <div id="sprint-feedback-slot"></div>
    `;

    stage.querySelectorAll('.sprint-opt').forEach((btn) => {
      btn.addEventListener('click', () => answerSprint(parseInt(btn.dataset.idx, 10)));
    });

    sprintTimerIv = setInterval(() => {
      if (sprintAnswered || activeMode !== 'sprint') { clearInterval(sprintTimerIv); return; }
      sprintTimeLeft = Math.max(0, +(sprintTimeLeft - 0.1).toFixed(1));
      const fill = document.getElementById('sprint-timer-fill');
      const clk = document.getElementById('sprint-clock');
      if (fill) {
        fill.style.width = `${(sprintTimeLeft / sprintCardMaxTime) * 100}%`;
        fill.classList.toggle('danger', sprintTimeLeft <= 6);
      }
      if (clk) clk.textContent = `⏱️ ${sprintTimeLeft.toFixed(1)}s`;
      if (sprintTimeLeft <= 0) {
        clearInterval(sprintTimerIv);
        answerSprint(-1);
      }
    }, 100);
  }

  function answerSprint(chosenIdx) {
    if (sprintAnswered) return;
    sprintAnswered = true;
    if (sprintTimerIv) clearInterval(sprintTimerIv);

    const card = sprintPool[sprintIdx];
    const ok = chosenIdx === card.ans;
    const st = State.get();
    st.sprintTotal += 1;
    State.markDailyActivity();

    document.querySelectorAll('.sprint-opt').forEach((btn, i) => {
      btn.disabled = true;
      if (i === card.ans) btn.classList.add('correct');
      else if (i === chosenIdx) btn.classList.add('wrong');
    });

    if (ok) {
      sprintCombo += 1;
      sprintSessionScore += 1;
      st.sprintCorrect += 1;
      if (sprintCombo > st.sprintBestCombo) st.sprintBestCombo = sprintCombo;
      // Fever Mode strictly by accuracy streak, never blind speed!
      const bonus = sprintCombo >= 5 ? 60 : sprintCombo >= 3 ? 40 : 25;
      SoundFX.sprintCorrect(sprintCombo);
      State.addXP(bonus, `+${bonus} XP${sprintCombo >= 5 ? ' 🔥 SEQUÊNCIA x3!' : ''}`, sprintCombo >= 3);
      if (sprintCombo === 5) launchConfetti(70);
    } else {
      sprintCombo = 0;
      SoundFX.error();
      // Carta errada volta no final da sessão!
      if (!card._requeued) {
        sprintPool.push(Object.assign({}, card, { _requeued: true }));
      }
    }
    State.save();
    renderHUD();

    const slot = document.getElementById('sprint-feedback-slot');
    slot.innerHTML = `
      <div class="sprint-feedback ${ok ? 'ok' : 'bad'}">
        <div style="flex:1">
          <div style="font-weight:800;margin-bottom:3px;color:${ok ? 'var(--green)' : 'var(--red)'}">
            ${ok ? '✅ NA MOSCA! Fixando o porquê:' : chosenIdx === -1 ? '⏱️ Tempo esgotado — esta carta voltará no fim da sessão!' : '❌ Quase — esta carta voltará no fim da sessão para você fixar:'}
          </div>
          <div style="font-size:12.5px;color:var(--text-secondary)">${esc(card.exp)}</div>
        </div>
        <button class="btn-primary-big" id="btn-sprint-next">Próxima [Enter] ➔</button>
      </div>`;
    document.getElementById('btn-sprint-next')?.addEventListener('click', () => {
      sprintIdx += 1;
      renderSprintCard();
    });
  }

  /* =================================================================
     VIEW 3: CAÇA AO BUG (ETIQUETAS POR TIPO DE ERRO + IMPACTO + REGRA)
     ================================================================= */
  function renderBugHunt() {
    const st = State.get();
    const solvedCount = Object.keys(st.solvedBugs).length;
    document.getElementById('bughunt-progress').textContent = `${solvedCount} / ${BUG_HUNTS.length} resolvidos`;

    const filtered = bugTypeFilter === 'all' ? BUG_HUNTS : BUG_HUNTS.filter((b) => b.errorType === bugTypeFilter);
    if (!filtered.some((b) => b.id === activeBugId) && filtered.length) {
      activeBugId = filtered[0].id;
    }

    const listEl = document.getElementById('bughunt-list');
    listEl.innerHTML = filtered.map((b) => {
      const done = !!st.solvedBugs[b.id];
      return `
        <button class="bug-list-item ${b.id === activeBugId ? 'active' : ''} ${done ? 'solved' : ''}" data-bug-id="${b.id}">
          <span>${done ? '✅' : '🔍'}</span>
          <span>${esc(b.title)}</span>
        </button>`;
    }).join('');

    listEl.querySelectorAll('.bug-list-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeBugId = btn.dataset.bugId;
        bugAnswered = false;
        renderBugHunt();
      });
    });

    const bug = filtered.find((b) => b.id === activeBugId) || filtered[0];
    if (!bug) return;
    const bIdx = filtered.indexOf(bug);
    const linkedLesson = LESSONS.find((l) => l.id === bug.lessonId);

    const stage = document.getElementById('bughunt-stage');
    stage.innerHTML = `
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px;">
        <span class="mission-num-pill">Bug #${bIdx + 1} de ${filtered.length}</span>
        <span class="mission-tag-pill">${esc(bug.errorType)}</span>
        <span class="pill-mini pill-rhcsa">Etapa ${bug.stage}</span>
        <span class="mission-xp-pill">+45 XP</span>
        ${linkedLesson ? `<button class="prereq-link done" id="btn-bug-goto-lesson">🏋️ Ir p/ Missão: ${esc(linkedLesson.title.slice(0, 30))}</button>` : ''}
      </div>
      <h3 style="font-size:17px;margin-bottom:6px;">${esc(bug.title)}</h3>
      <p style="color:var(--text-secondary);font-size:13px;">${esc(bug.scenario)}</p>
      <div class="bug-code-block">
        ${bug.lines.map((line, i) => `
          <button class="bug-code-line" data-line="${i}">
            <span class="line-num">${i + 1}</span>
            <span>${esc(line)}</span>
          </button>`).join('')}
      </div>
      <div id="bug-result-slot" style="font-size:12.5px;color:var(--text-muted);">👆 Clique diretamente na linha que contém o erro/pegadinha.</div>
    `;

    document.getElementById('btn-bug-goto-lesson')?.addEventListener('click', () => {
      switchMode('lab');
      loadLesson(bug.lessonId);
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
            State.addXP(45, '+45 XP 🔍 BUG CAÇADO!', true);
            State.bumpDaily();
            launchConfetti(45);
          }
          renderHUD();
          document.getElementById('bughunt-progress').textContent = `${Object.keys(st.solvedBugs).length} / ${BUG_HUNTS.length} resolvidos`;
          document.getElementById('bug-result-slot').innerHTML = `
            <div class="sprint-feedback ok">
              <div style="flex:1">
                <div style="font-weight:800;color:var(--green);margin-bottom:5px;">✅ BUG ENCONTRADO! (${esc(bug.errorType)})</div>
                <div style="font-size:12.3px;color:#fca5a5;margin-bottom:5px;"><strong>💥 O que acontece em produção:</strong> ${esc(bug.prodImpact)}</div>
                <div style="font-size:12.5px;color:var(--text-primary);margin-bottom:5px;"><strong>🛠️ Forma correta:</strong> <code>${esc(bug.fix)}</code></div>
                <div style="font-size:12.3px;color:#fde68a;"><strong>⭐ Regra de ouro em 1 frase:</strong> ${esc(bug.goldenRule)}</div>
              </div>
              ${bIdx < filtered.length - 1 ? '<button class="btn-primary-big" id="btn-next-bug">Próximo Bug ➔</button>' : ''}
            </div>`;
          document.getElementById('btn-next-bug')?.addEventListener('click', () => {
            activeBugId = filtered[bIdx + 1].id;
            bugAnswered = false;
            renderBugHunt();
          });
        } else {
          btn.classList.add('bug-miss');
          st.bugTypeMisses[bug.errorType] = (st.bugTypeMisses[bug.errorType] || 0) + 1;
          State.save();
          SoundFX.error();
          document.getElementById('bug-result-slot').innerHTML = '<span style="color:#fca5a5;">❌ Essa linha está certa (ou é só consequência). Procure a linha que causa o erro!</span>';
        }
      });
    });
  }

  /* =================================================================
     VIEW 4: COLA DE GUERRA, RADAR 4 ESTADOS, CADERNO DE ERROS & GUIA
     ================================================================= */
  function renderCheatsheet() {
    const st = State.get();
    const { score, counts } = State.estimateRhcsaScore();
    const pct = Math.round((score / 300) * 100);
    const grid = document.getElementById('cheatsheet-content');
    const topErrors = State.getTopErrors(8);

    const radarCard = `
      <div class="cheat-card full highlight-green">
        <h3>🎓 Radar de Prontidão RHCSA V10 (EX200) — Nota 0 a 300 (Corte: 210)</h3>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;flex-wrap:wrap;gap:8px;">
          <span>Mede <strong>objetivos realmente fixados</strong> (não apenas missões abertas):</span>
          <strong style="font-family:var(--font-mono);font-size:16px;color:${score >= 210 ? 'var(--green)' : 'var(--amber)'}">${score} / 300 (${pct}%)</strong>
        </div>
        <div class="rhcsa-meter-track">
          <div class="rhcsa-meter-fill" style="width:${pct}%"></div>
          <div class="rhcsa-pass-line" title="Linha de corte: 210/300 (70%)"></div>
        </div>
        <div class="radar-4states">
          <div class="r4-box"><div class="r4-num" style="color:var(--text-muted)">${counts.unseen}</div><div class="r4-lbl">○ Não vistos (0%)</div></div>
          <div class="r4-box"><div class="r4-num" style="color:var(--amber)">${counts.assisted}</div><div class="r4-lbl">✓ Com Solução (45%)</div></div>
          <div class="r4-box"><div class="r4-num" style="color:var(--sky)">${counts.clean}</div><div class="r4-lbl">★ Sem ajuda (80%)</div></div>
          <div class="r4-box"><div class="r4-num" style="color:var(--green)">${counts.fixed}</div><div class="r4-lbl">🧠 Fixados 3× SRS (100%)</div></div>
        </div>
      </div>`;

    const errorCard = `
      <div class="cheat-card full">
        <h3>📓 Caderno de Erros Automático (Seus Padrões Registrados no Terminal)</h3>
        ${topErrors.length === 0
          ? '<p style="color:var(--text-muted);font-size:12.5px;">Nenhum erro recorrente registrado ainda — conforme você errar comandos no Terminal Lab (ex.: esquecer <code>--permanent</code>, usar <code>apt-get</code> no RHEL ou inverter <code>lvreduce</code>), seus padrões aparecem aqui automaticamente para revisão direcionada!</p>'
          : topErrors.map((e) => `
              <div class="error-notebook-row">
                <div>
                  <div style="font-weight:700;font-size:12.5px;color:#fca5a5;">[${esc(e.category)}] ${esc(e.label)}</div>
                  <div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">💡 <strong>Como evitar:</strong> ${esc(e.tip)}</div>
                </div>
                <span class="status-tag crit">${e.count}x</span>
              </div>`).join('')}
      </div>`;

    const unlockBanner = `
      <div class="cheat-card full" style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:10px 14px;">
        <span style="font-size:12.5px;color:var(--text-secondary);">🔐 <strong>Regra Pedagógica:</strong> cada Cola de Guerra desbloqueia ao iniciar/concluir sua etapa para não virar muleta. Em emergência real no trabalho? Libere todas ao lado.</span>
        <button class="btn-nav" id="btn-toggle-unlock-cheats">${st.unlockAllCheats ? '🔒 Voltar ao Desbloqueio Progressivo' : '🔓 Liberar Todas (Consulta de Plantão)'}</button>
      </div>`;

    const cardsHtml = CHEATSHEET_CARDS.map((c) => {
      const stageId = `stage${c.stageReq}`;
      const stageHasProgress = st.unlockAllCheats || State.getStageStats(stageId).doneAll > 0 || st.placementStage >= c.stageReq;
      if (!stageHasProgress) {
        return `
          <div class="cheat-card cheat-locked">
            <h3>🔒 ${c.title}</h3>
            <p style="font-size:12.5px;color:var(--text-muted);margin-top:6px;">Conclua pelo menos 1 missão da <strong>Etapa ${c.stageReq}</strong> para desbloquear esta cola (ou clique em "Liberar Todas" acima para consulta de plantão).</p>
          </div>`;
      }
      return `
        <div class="cheat-card ${c.cls}">
          <h3>${c.title}</h3>
          <pre>${esc(c.pre)}</pre>
        </div>`;
    }).join('');

    const cmdLibHtml = `
      <div class="cheat-card full">
        <h3>📚 Biblioteca de Comandos RHEL 10 — Com "Quando Usar" &amp; "Pegadinha"</h3>
        <div class="cmd-lib-controls">
          <input type="text" id="cmd-lib-search" class="cmd-lib-search" placeholder="🔍 Filtrar por comando, situação ou pegadinha (ex: rpm, dns, ss, chattr, rd.break, flock)..." autocomplete="off" />
          <span class="cmd-lib-count" id="cmd-lib-count">${(COMMAND_LIBRARY || []).length} comandos</span>
        </div>
        <div class="cmd-lib-scroll">
          <table class="cheat-table">
            <thead><tr><th>Etapa</th><th>Comando (RHEL 10)</th><th>Quando usar</th><th>⚠️ Pegadinha</th></tr></thead>
            <tbody id="cmd-lib-tbody"></tbody>
          </table>
        </div>
      </div>`;

    const pdfFixes = `
      <div class="cheat-card full highlight-red">
        <h3>⚠️ Auditoria dos PDFs — 10 Erros &amp; Pegadinhas Já Corrigidos Neste App</h3>
        <table class="cheat-table">
          <thead><tr><th>Questão</th><th>Erro no PDF</th><th>Comando Corrigido (RHEL 10)</th></tr></thead>
          <tbody>
            <tr><td>Q6 (Cron)</td><td><code>systemctl enable cronie</code></td><td><code>systemctl enable --now crond</code> (e <code>cron.allow</code> anula <code>cron.deny</code>)</td></tr>
            <tr><td>Q12 (Umask)</td><td><code>umask 277</code> só na sessão</td><td><code>echo "umask 277" &gt;&gt; /home/john/.bashrc</code> + testar com <code>su - john</code></td></tr>
            <tr><td>Q13 (Timer)</td><td><code>log_capture.sh</code> / habilitar <code>.service</code></td><td>Nome exato <code>log_capture</code> + habilitar só o <code>.timer</code> (<code>Persistent=true</code>)</td></tr>
            <tr><td>Q3 (HTTPD 82)</td><td>Faltou <code>restorecon</code> no PDF 2</td><td><code>semanage port</code> + <code>firewall-cmd --permanent --reload</code> + <code>restorecon -Rv</code></td></tr>
            <tr><td>Q17/Q19 (fstab)</td><td><code>/dev/sdb1</code> no fstab</td><td>Sempre <code>UUID=</code> (<code>blkid</code>) + <code>systemctl daemon-reload</code> antes de <code>mount -a</code></td></tr>
            <tr><td>Q8 (Find)</td><td><code>find / -size +30k</code> no PDF 1</td><td>Caminho exato: <code>find /usr/bin -size +30k -size -50k</code></td></tr>
            <tr><td>Q1 (Rede)</td><td><code>nmcli con down</code> via SSH / <code>ifcfg</code></td><td>Formato <strong>keyfile</strong> + <code>nmcli con up</code> direto após <code>nmcli con mod</code></td></tr>
            <tr><td>Q5 (AutoFS)</td><td>Chamar <code>/rhome</code> de "Direct Map"</td><td>É <strong>Mapa Indireto</strong>; crie <code>/etc/auto.rhome</code> (mapa direto usa <code>/-</code>)</td></tr>
            <tr><td>Q10 (Senha)</td><td>Typo <code>Compeedel@124</code> no PDF 2</td><td>Conferir caractere por caractere: <code>Compedel@124</code></td></tr>
            <tr><td>Q21 (Flatpak)</td><td>Rodar como root (instala <code>--system</code>)</td><td><code>su - student</code> + <code>flatpak ... --user</code></td></tr>
          </tbody>
        </table>
      </div>`;

    grid.innerHTML = radarCard + errorCard + unlockBanner + cardsHtml + cmdLibHtml + pdfFixes;

    document.getElementById('btn-toggle-unlock-cheats')?.addEventListener('click', () => {
      st.unlockAllCheats = !st.unlockAllCheats;
      State.save();
      renderCheatsheet();
    });

    const renderCmdRows = (q = '') => {
      const needle = q.trim().toLowerCase();
      const rows = (COMMAND_LIBRARY || []).filter((r) =>
        !needle ||
        r.cat.toLowerCase().includes(needle) ||
        r.cmd.toLowerCase().includes(needle) ||
        r.when.toLowerCase().includes(needle) ||
        r.trap.toLowerCase().includes(needle)
      );
      const tbody = document.getElementById('cmd-lib-tbody');
      const cnt = document.getElementById('cmd-lib-count');
      if (cnt) cnt.textContent = `${rows.length} de ${(COMMAND_LIBRARY || []).length} comandos`;
      if (tbody) {
        tbody.innerHTML = rows.map((r) => `
          <tr>
            <td><span class="pill-mini pill-rhel">${esc(r.cat)}</span></td>
            <td><code>${esc(r.cmd)}</code></td>
            <td>${esc(r.when)}</td>
            <td style="color:#fca5a5;">${esc(r.trap)}</td>
          </tr>`).join('') || '<tr><td colspan="4" style="color:var(--text-muted)">Nenhum comando encontrado.</td></tr>';
      }
    };
    renderCmdRows('');
    document.getElementById('cmd-lib-search')?.addEventListener('input', (e) => renderCmdRows(e.target.value));
  }

  /* =================================================================
     MODAL: ETAPA 0 OPCIONAL — TESTE DE NÍVEL (10 PERGUNTAS)
     ================================================================= */
  function openPlacementModal() {
    placementIdx = 0;
    placementScore = 0;
    renderPlacementStep();
    document.getElementById('placement-modal').classList.remove('hidden');
  }

  function renderPlacementStep() {
    const box = document.getElementById('placement-content');
    const qs = PLACEMENT_QUESTIONS || [];
    if (placementIdx >= qs.length) {
      const targetStage = placementScore >= 9 ? 9 : placementScore >= 7 ? 7 : placementScore >= 5 ? 5 : placementScore >= 3 ? 3 : 1;
      const stageObj = CATEGORIES.find((c) => c.num === targetStage);
      box.innerHTML = `
        <div style="text-align:center;padding:18px 10px;">
          <div style="font-size:44px;margin-bottom:8px;">🧭</div>
          <h3 style="margin-bottom:6px;">Resultado: ${placementScore} / ${qs.length} acertos!</h3>
          <p style="color:var(--text-secondary);margin-bottom:16px;">
            Recomendação: começar na <strong style="color:var(--green)">${esc(stageObj?.fullTitle || 'Etapa 1')}</strong>.<br/>
            Todas as etapas anteriores continuam abertas na barra lateral para você revisar sempre que quiser!
          </p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button class="btn-primary-big" id="btn-placement-go">🚀 Ir para Etapa ${targetStage}</button>
            <button class="btn-nav" id="btn-placement-start1">Começar da Etapa 1 mesmo</button>
          </div>
        </div>`;
      document.getElementById('btn-placement-go')?.addEventListener('click', () => {
        State.applyPlacementResult(targetStage);
        document.getElementById('placement-modal').classList.add('hidden');
        loadLesson(State.get().currentLessonId);
      });
      document.getElementById('btn-placement-start1')?.addEventListener('click', () => {
        State.applyPlacementResult(1);
        document.getElementById('placement-modal').classList.add('hidden');
        loadLesson('e1-identidade');
      });
      return;
    }

    const q = qs[placementIdx];
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <span class="mission-num-pill">Pergunta ${placementIdx + 1} de ${qs.length}</span>
        <span class="pill-mini pill-rhcsa">Etapa ${q.stage}</span>
      </div>
      <div class="sprint-question" style="font-size:14.5px;margin-bottom:12px;">${q.q}</div>
      <div class="sprint-options">
        ${q.opts.map((o, i) => `
          <button class="sprint-opt placement-opt" data-idx="${i}">
            <span class="opt-key">${i + 1}</span>
            <span>${esc(o)}</span>
          </button>`).join('')}
      </div>`;

    box.querySelectorAll('.placement-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (parseInt(btn.dataset.idx, 10) === q.ans) placementScore += 1;
        placementIdx += 1;
        renderPlacementStep();
      });
    });
  }

  /* =================================================================
     BADGES & ERROR NOTEBOOK MODAL
     ================================================================= */
  function openBadgesModal() {
    const st = State.get();
    const { score, counts } = State.estimateRhcsaScore();
    const unlockedCount = Object.keys(st.badges).length;
    const topErrors = State.getTopErrors(5);
    const due = State.getDueReviews();

    document.getElementById('badges-summary').textContent =
      `${unlockedCount}/${State.BADGES.length} conquistas · ${State.getDominatedStagesCount()}/10 etapas dominadas · Nota RHCSA: ${score}/300`;

    const content = document.getElementById('badges-content');
    content.innerHTML = `
      <div class="rhcsa-meter-box">
        <div style="display:flex;justify-content:space-between;font-weight:700;">
          <span>🎓 Radar RHCSA V10 (Objetivos Fixados)</span>
          <span style="color:${score >= 210 ? 'var(--green)' : 'var(--amber)'}">${score} / 300 ${score >= 210 ? '(APROVADO!)' : `(faltam ${210 - score} pts)`}</span>
        </div>
        <div class="rhcsa-meter-track">
          <div class="rhcsa-meter-fill" style="width:${Math.round((score / 300) * 100)}%"></div>
          <div class="rhcsa-pass-line"></div>
        </div>
        <div class="radar-4states">
          <div class="r4-box"><div class="r4-num">${counts.unseen}</div><div class="r4-lbl">Não vistos</div></div>
          <div class="r4-box"><div class="r4-num" style="color:var(--amber)">${counts.assisted}</div><div class="r4-lbl">Com ajuda</div></div>
          <div class="r4-box"><div class="r4-num" style="color:var(--sky)">${counts.clean}</div><div class="r4-lbl">Sem ajuda</div></div>
          <div class="r4-box"><div class="r4-num" style="color:var(--green)">${counts.fixed}</div><div class="r4-lbl">Fixados 3×</div></div>
        </div>
      </div>

      ${due.length > 0 ? `
        <div class="rhcsa-meter-box" style="margin-top:10px;">
          <div style="font-weight:700;margin-bottom:6px;color:var(--amber);">🔁 Revisões Espaçadas Vencidas Hoje (${due.length})</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${due.slice(0, 6).map((l) => `<button class="prereq-link pending" data-rev-id="${l.id}">🔁 ${esc(l.title.slice(0, 38))}</button>`).join('')}
          </div>
        </div>` : ''}

      ${topErrors.length > 0 ? `
        <div class="rhcsa-meter-box" style="margin-top:10px;">
          <div style="font-weight:700;margin-bottom:6px;color:#fca5a5;">📓 Caderno de Erros Automático (Top ${topErrors.length})</div>
          ${topErrors.map((e) => `
            <div class="error-notebook-row">
              <div><strong>[${esc(e.category)}] ${esc(e.label)}</strong><br/><small style="color:var(--text-secondary)">💡 ${esc(e.tip)}</small></div>
              <span class="status-tag crit">${e.count}x</span>
            </div>`).join('')}
        </div>` : ''}

      <div class="badges-grid" style="margin-top:12px;">
        ${State.BADGES.map((b) => `
          <div class="badge-card ${st.badges[b.id] ? 'unlocked' : ''}">
            <div class="badge-ico">${b.ico}</div>
            <div>
              <div class="badge-name">${esc(b.name)}</div>
              <div class="badge-desc">${esc(b.desc)}</div>
            </div>
          </div>`).join('')}
      </div>`;

    content.querySelectorAll('[data-rev-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById('badges-modal').classList.add('hidden');
        switchMode('lab');
        loadLesson(btn.dataset.revId);
      });
    });

    document.getElementById('badges-modal').classList.remove('hidden');
  }

  /* =================================================================
     MODE SWITCHING & EVENT LISTENERS
     ================================================================= */
  function switchMode(mode) {
    activeMode = mode;
    if (sprintTimerIv && mode !== 'sprint') clearInterval(sprintTimerIv);

    document.querySelectorAll('.mode-btn').forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    document.querySelectorAll('.view-container').forEach((v) => v.classList.remove('active'));
    document.getElementById(`view-${mode}`).classList.add('active');

    if (mode === 'sprint') startSprint(sprintFilter);
    if (mode === 'bughunt') renderBugHunt();
    if (mode === 'cheatsheet') renderCheatsheet();
    if (mode === 'lab') document.getElementById('term-input')?.focus();
  }

  document.querySelectorAll('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchMode(btn.dataset.mode));
  });

  // Clicking 0/300 RHCSA pill opens Radar RHCSA directly!
  document.getElementById('hud-rhcsa')?.addEventListener('click', () => switchMode('cheatsheet'));

  // Sprint mode toggles & stage filters
  document.getElementById('btn-sprint-only-done')?.addEventListener('click', () => {
    State.get().sprintOnlyDone = true;
    State.save();
    startSprint(sprintFilter);
  });
  document.getElementById('btn-sprint-all-open')?.addEventListener('click', () => {
    State.get().sprintOnlyDone = false;
    State.save();
    startSprint(sprintFilter);
  });
  document.querySelectorAll('#sprint-filters .filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#sprint-filters .filter-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      startSprint(btn.dataset.filter);
    });
  });

  // Bug Hunt error type filters
  document.querySelectorAll('#bug-type-filters .filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#bug-type-filters .filter-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      bugTypeFilter = btn.dataset.btype;
      bugAnswered = false;
      renderBugHunt();
    });
  });

  // Inspector tabs
  document.querySelectorAll('.insp-tab').forEach((btn) => {
    btn.addEventListener('click', () => InspectorUI.setTab(btn.dataset.tab, sim));
  });

  // Search box
  document.getElementById('lesson-search')?.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim();
    renderSidebar();
  });

  // Progressive 3-Step Drawers
  function toggleDrawer(drawerId, btnId, marksSolution = false) {
    const el = document.getElementById(drawerId);
    const btn = document.getElementById(btnId);
    const opening = el.classList.contains('hidden');
    ['drawer-hint-concept', 'drawer-hint-cmds', 'drawer-solution', 'drawer-why'].forEach((id) => document.getElementById(id).classList.add('hidden'));
    ['btn-hint-concept', 'btn-hint-cmds', 'btn-solution', 'btn-why'].forEach((id) => document.getElementById(id).classList.remove('open'));
    if (opening) {
      el.classList.remove('hidden');
      btn.classList.add('open');
      if (marksSolution) openedSolution = true;
    }
  }

  document.getElementById('btn-hint-concept')?.addEventListener('click', () => toggleDrawer('drawer-hint-concept', 'btn-hint-concept', false));
  document.getElementById('btn-hint-cmds')?.addEventListener('click', () => toggleDrawer('drawer-hint-cmds', 'btn-hint-cmds', false));
  document.getElementById('btn-solution')?.addEventListener('click', () => toggleDrawer('drawer-solution', 'btn-solution', true));
  document.getElementById('btn-why')?.addEventListener('click', () => toggleDrawer('drawer-why', 'btn-why', false));
  document.getElementById('btn-exec-solution')?.addEventListener('click', runAutoSolution);

  // Boss Variant button
  document.getElementById('btn-boss-variant')?.addEventListener('click', () => {
    if (currentLesson && currentLesson.supportsVariant && generateBossVariant) {
      const variant = generateBossVariant(currentLesson);
      loadLesson(currentLesson.id, variant);
      showToast('🎲', 'Nova Variante Gerada!', 'Valores sorteados para treinar sem decoreba!', 'badge');
    }
  });

  // Navigation buttons
  function goRelative(delta) {
    const idx = LESSONS.findIndex((l) => l.id === currentLesson.id);
    const next = LESSONS[idx + delta];
    if (next) loadLesson(next.id);
  }
  document.getElementById('btn-prev-lesson')?.addEventListener('click', () => goRelative(-1));
  document.getElementById('btn-next-lesson')?.addEventListener('click', () => goRelative(1));
  document.getElementById('btn-banner-next')?.addEventListener('click', () => goRelative(1));
  document.getElementById('btn-term-reset')?.addEventListener('click', () => loadLesson(currentLesson.id));

  // Jump from mission completion directly to its Caça ao Bug!
  document.getElementById('btn-banner-bug')?.addEventListener('click', (e) => {
    const bid = e.currentTarget.dataset.bugId;
    if (bid) {
      bugTypeFilter = 'all';
      activeBugId = bid;
      bugAnswered = false;
      switchMode('bughunt');
    }
  });

  // Due Reviews button
  document.getElementById('btn-due-reviews')?.addEventListener('click', () => {
    const due = State.getDueReviews();
    if (due.length) {
      switchMode('lab');
      loadLesson(due[0].id);
      showToast('🔁', 'Revisão Espaçada!', `Refaça "${due[0].title}" sem abrir Solução para avançar para 🧠 Fixado!`, 'badge');
    }
  });

  // Placement Modal events
  document.getElementById('btn-placement')?.addEventListener('click', openPlacementModal);
  document.getElementById('btn-skip-placement')?.addEventListener('click', () => {
    State.applyPlacementResult(1);
    document.getElementById('placement-modal').classList.add('hidden');
  });

  // Topbar actions
  document.getElementById('btn-badges')?.addEventListener('click', openBadgesModal);
  document.getElementById('btn-close-badges')?.addEventListener('click', () => document.getElementById('badges-modal').classList.add('hidden'));
  document.getElementById('badges-modal')?.addEventListener('click', (e) => {
    if (e.target.id === 'badges-modal') e.target.classList.add('hidden');
  });

  document.getElementById('btn-sound')?.addEventListener('click', () => {
    const st = State.get();
    st.soundEnabled = !st.soundEnabled;
    SoundFX.setEnabled(st.soundEnabled);
    State.save();
    renderHUD();
    if (st.soundEnabled) SoundFX.stepComplete(2);
  });

  document.getElementById('btn-toggle-inspector')?.addEventListener('click', (e) => {
    const lab = document.getElementById('view-lab');
    const right = document.getElementById('sidebar-right');
    const hidden = right.classList.toggle('hidden');
    lab.classList.toggle('inspector-hidden', hidden);
    e.currentTarget.classList.toggle('active', !hidden);
  });

  document.getElementById('btn-reset-all')?.addEventListener('click', () => {
    if (confirm('Deseja zerar todo o seu progresso, XP, Caderno de Erros e revisões SRS?')) {
      State.resetAll();
      loadLesson(LESSONS[0].id);
      showToast('🔄', 'Progresso Resetado', 'Começando limpo da Etapa 1!', 'ok');
    }
  });

  // Global keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const tag = (document.activeElement?.tagName || '').toLowerCase();
    if (activeMode === 'lab' && tag !== 'input' && tag !== 'textarea') {
      if (e.key.toLowerCase() === 'n' && !document.getElementById('complete-banner').classList.contains('hidden')) {
        e.preventDefault();
        goRelative(1);
      }
    } else if (activeMode === 'sprint') {
      if (['1', '2', '3', '4'].includes(e.key) && !sprintAnswered) {
        answerSprint(parseInt(e.key, 10) - 1);
      } else if (e.key === 'Enter' && sprintAnswered) {
        sprintIdx += 1;
        renderSprintCard();
      }
    }
  });

  // Init Terminal & Boot First Lesson!
  TerminalUI.init(sim, () => {
    InspectorUI.render(sim);
    renderSteps(true);
    renderHUD();
  });

  loadLesson(currentLesson.id);

  // Etapa 0 Opcional: oferece Teste de Nível na 1ª visita (pode pular em 1 clique!)
  if (!State.get().placementDone && Object.keys(State.get().completedLessons).length === 0) {
    openPlacementModal();
  }
});
