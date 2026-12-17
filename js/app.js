/* =====================================================================
   APP ORCHESTRATOR — PENGUIN GYM LINUX 2 (AVANÇADO)
   ===================================================================== */
window.PG2 = window.PG2 || {};

document.addEventListener('DOMContentLoaded', () => {
  const {
    State, SoundFX, launchConfetti, floatXP, showToast,
    CATEGORIES, LESSONS, SPRINT_DRILLS, BUG_HUNTS, CHEATSHEET_CARDS, COMMAND_LIBRARY,
    SystemSim, InspectorUI, TerminalUI,
  } = window.PG2;

  State.load();
  const sim = new SystemSim();

  let activeMode = 'lab';
  let currentLesson = LESSONS.find((l) => l.id === State.get().currentLessonId) || LESSONS[0];
  let activeCategory = currentLesson.category;
  let searchQuery = '';
  let usedSpotter = false; // true if user clicked Solução or Auto-Exec on current attempt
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
  let sprintTimerIv = null;

  // Bug Hunt state
  let activeBugIdx = 0;
  let bugAnswered = false;

  function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  /* =================================================================
     HUD RENDERING (DOPAMINE BAR)
     ================================================================= */
  function renderHUD() {
    const st = State.get();
    const { current, next, pct } = State.getRank();
    const rhcsa = State.estimateRhcsaScore();

    document.getElementById('hud-rank-label').textContent = `Lv ${current.level} · ${current.title}`;
    document.getElementById('hud-xp-text').textContent = `${st.xp} XP${next ? ` / ${next.minXp}` : ' MAX'}`;
    document.getElementById('hud-xp-fill').style.width = `${pct}%`;

    const comboEl = document.getElementById('hud-combo');
    document.getElementById('hud-combo-val').textContent = `x${st.combo}`;
    comboEl.classList.toggle('on-fire', st.combo >= 3);

    const dailyEl = document.getElementById('hud-daily');
    document.getElementById('hud-daily-val').textContent = `${st.dailyCount}/${st.dailyGoal}`;
    dailyEl.classList.toggle('goal-done', st.dailyCount >= st.dailyGoal);

    const rhEl = document.getElementById('hud-rhcsa');
    document.getElementById('hud-rhcsa-val').textContent = `${rhcsa}/300`;
    rhEl.classList.toggle('passed', rhcsa >= 210);
    rhEl.classList.toggle('close', rhcsa >= 170 && rhcsa < 210);

    document.getElementById('hud-badges-count').textContent = Object.keys(st.badges).length;

    const soundBtn = document.getElementById('btn-sound');
    soundBtn.textContent = st.soundEnabled ? '🔊' : '🔇';
    soundBtn.classList.toggle('active', st.soundEnabled);

    // Sidebar progress
    const total = LESSONS.length;
    const doneCount = Object.keys(st.completedLessons).length;
    const masteredCount = Object.values(st.completedLessons).filter((v) => v.mastered).length;
    const donePct = Math.round((doneCount / total) * 100);
    document.getElementById('lab-progress-text').textContent = `${doneCount}/${total} (${donePct}%)`;
    document.getElementById('lab-progress-fill').style.width = `${donePct}%`;
    document.getElementById('lab-mastery-text').textContent = `⭐ ${masteredCount} Sem Spotter`;
    document.getElementById('lab-streak-text').textContent = `🔥 ${st.streakDays} dia${st.streakDays > 1 ? 's' : ''}`;
  }

  /* =================================================================
     LEFT SIDEBAR (CATEGORIES + LESSONS)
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
        l.origin.toLowerCase().includes(q) ||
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
      const rec = st.completedLessons[l.id];
      const isActive = l.id === currentLesson.id;
      const dot = rec ? (rec.mastered ? '★' : '✓') : '○';
      const isRhcsa = l.origin.includes('RHCSA');
      const isRhel = l.origin.includes('RHEL 10');
      const isDaily = l.origin.includes('DIA A DIA');
      const pillCls = isRhel ? 'pill-rhel' : isRhcsa ? 'pill-rhcsa' : isDaily ? 'pill-daily' : 'pill-prod';
      return `
        <button class="lesson-item ${isActive ? 'active' : ''} ${rec ? (rec.mastered ? 'done mastered' : 'done') : ''}" data-lesson="${l.id}">
          <span class="lesson-status-dot">${dot}</span>
          <div class="lesson-item-text">
            <div class="lesson-item-title">${esc(l.title)}</div>
            <div class="lesson-item-sub">
              <span class="pill-mini ${pillCls}">${esc(l.origin.split('·')[0].trim())}</span>
              <span class="pill-mini pill-crit">${esc(l.diff)}</span>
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
     MISSION LOADING & LIVE STEP EVALUATION
     ================================================================= */
  function loadLesson(lessonId) {
    if (autoExecTimer) { clearInterval(autoExecTimer); autoExecTimer = null; }
    const lesson = LESSONS.find((l) => l.id === lessonId) || LESSONS[0];
    currentLesson = lesson;
    activeCategory = lesson.category;
    usedSpotter = false;
    prevCompletedSteps = new Set();
    missionAlreadyWonThisLoad = false;

    State.get().currentLessonId = lesson.id;
    State.get().currentCategory = lesson.category;
    State.save();

    sim.resetForLesson(lesson);
    InspectorUI.setTab(lesson.defaultTab || 'monitor', sim);

    const idx = LESSONS.findIndex((l) => l.id === lesson.id);
    document.getElementById('mission-num').textContent = `Missão #${idx + 1} de ${LESSONS.length}`;
    document.getElementById('mission-origin').textContent = lesson.origin;
    const diffEl = document.getElementById('mission-diff');
    diffEl.textContent = lesson.diff;
    diffEl.className = 'mission-diff-pill' + (lesson.diff === 'ALTO' ? ' mid' : '');
    document.getElementById('mission-xp').textContent = `+${lesson.xp} XP`;
    document.getElementById('mission-title').textContent = lesson.title;
    document.getElementById('mission-desc').innerHTML = lesson.desc;

    document.getElementById('btn-prev-lesson').disabled = idx <= 0;
    document.getElementById('btn-next-lesson').disabled = idx >= LESSONS.length - 1;

    // Reset drawers & completion banner
    ['drawer-hint', 'drawer-solution', 'drawer-why'].forEach((id) => document.getElementById(id).classList.add('hidden'));
    ['btn-hint', 'btn-solution', 'btn-why'].forEach((id) => document.getElementById(id).classList.remove('open'));
    document.getElementById('complete-banner').classList.add('hidden');

    document.getElementById('drawer-hint').innerHTML = `<strong>💡 Dica de Plantão:</strong> ${esc(lesson.hint)}`;
    document.getElementById('drawer-why').innerHTML = `<strong>🧠 Por que isso é cobrado (Trabalho + RHCSA):</strong> ${esc(lesson.why)}`;
    document.getElementById('drawer-solution').innerHTML = `
      <strong>🔑 Sequência de Solução (usar solução remove o bônus 🏆 Sem Spotter):</strong>
      <pre>${esc(lesson.solution.join('\n'))}</pre>`;

    // Man chips
    const manBox = document.getElementById('man-chips');
    manBox.innerHTML = (lesson.manCmds || []).map((m) => `<button class="man-chip" data-man="${m}">📖 man ${m}</button>`).join('');
    manBox.querySelectorAll('.man-chip').forEach((btn) => {
      btn.addEventListener('click', () => TerminalUI.executeCommand(`man ${btn.dataset.man}`));
    });

    // Terminal intro
    TerminalUI.clear();
    TerminalUI.appendCallout(
      `${lesson.origin} — ${lesson.title}`,
      lesson.desc,
      lesson.category === 'boss'
    );
    TerminalUI.updatePrompt();

    renderSteps(false);
    renderSidebar();
    renderHUD();
    InspectorUI.render(sim);
    document.getElementById('term-input')?.focus();
  }

  function renderSteps(grantStepFx = true) {
    const box = document.getElementById('steps-checklist');
    let newlyCompleted = 0;
    let totalDone = 0;

    box.innerHTML = currentLesson.steps.map((st, idx) => {
      let ok = false;
      try { ok = !!st.check(sim); } catch (_) { ok = false; }
      if (ok) {
        totalDone += 1;
        if (!prevCompletedSteps.has(st.id)) {
          prevCompletedSteps.add(st.id);
          newlyCompleted += 1;
          if (grantStepFx) {
            SoundFX.stepComplete(idx);
            floatXP('+15 XP ✓', false);
          }
        }
      }
      return `
        <div class="step-pill ${ok ? 'done' : ''}">
          <span class="step-check">${ok ? '✓' : idx + 1}</span>
          <span>${esc(st.label)}</span>
        </div>`;
    }).join('');

    // Check full mission completion!
    if (totalDone === currentLesson.steps.length && !missionAlreadyWonThisLoad) {
      missionAlreadyWonThisLoad = true;
      const mastered = !usedSpotter;
      const res = State.completeLesson(currentLesson.id, currentLesson.xp, mastered);
      SoundFX.missionWin(mastered);
      launchConfetti(mastered ? 105 : 65);

      const banner = document.getElementById('complete-banner');
      document.getElementById('complete-ico').textContent = mastered ? '🏆' : '🎉';
      document.getElementById('complete-headline').textContent = mastered
        ? `MAESTRIA SEM SPOTTER! "${currentLesson.title}"`
        : `Missão concluída: "${currentLesson.title}"`;
      document.getElementById('complete-sub').textContent = res.isFirst
        ? `+${res.earned} XP ganhos • ${mastered ? 'Bônus +50% Sem Spotter aplicado!' : 'Tente novamente sem Solução para ganhar ⭐ Maestria!'}`
        : (res.upgraded ? `Upgrade para ⭐ Maestria Sem Spotter (+${res.earned} XP)!` : 'Treino revisado com sucesso — memória muscular blindada!');
      banner.classList.remove('hidden');

      renderHUD();
      renderSidebar();
    }
  }

  function runAutoSolution() {
    if (autoExecTimer) { clearInterval(autoExecTimer); autoExecTimer = null; }
    usedSpotter = true;
    showToast('🤖', 'Modo Auto-Executar', 'Observando comandos passo a passo (bônus Sem Spotter desativado nesta rodada).', 'ok');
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
    }, 520);
  }

  /* =================================================================
     VIEW 2: SPRINT / REFLEXO (FLASH DRILLS CRONOMETRADOS)
     ================================================================= */
  function startSprint(filter = sprintFilter) {
    sprintFilter = filter;
    if (sprintTimerIv) clearInterval(sprintTimerIv);
    const list = filter === 'all' ? SPRINT_DRILLS : SPRINT_DRILLS.filter((d) => d.cat === filter);
    sprintPool = [...list].sort(() => Math.random() - 0.5);
    sprintIdx = 0;
    sprintCombo = 0;
    sprintSessionScore = 0;
    renderSprintCard();
  }

  function renderSprintCard() {
    if (sprintTimerIv) clearInterval(sprintTimerIv);
    const stage = document.getElementById('sprint-stage');
    if (sprintIdx >= sprintPool.length) {
      launchConfetti(95);
      SoundFX.levelUp();
      stage.innerHTML = `
        <div style="text-align:center;padding:24px 10px;">
          <div style="font-size:46px;margin-bottom:8px;">🏁</div>
          <h3 style="font-size:21px;margin-bottom:6px;">Sprint Finalizado!</h3>
          <p style="color:var(--text-secondary);margin-bottom:16px;">Você acertou <strong style="color:var(--green)">${sprintSessionScore} de ${sprintPool.length}</strong> drills de reflexo! Melhor combo: <strong style="color:var(--orange)">x${Math.max(1, sprintCombo)}</strong></p>
          <button class="btn-primary-big" id="btn-sprint-restart">⚡ Jogar Novo Sprint</button>
        </div>`;
      document.getElementById('btn-sprint-restart')?.addEventListener('click', () => startSprint(sprintFilter));
      return;
    }

    const card = sprintPool[sprintIdx];
    sprintAnswered = false;
    sprintTimeLeft = 20;

    const feverTag = sprintCombo >= 5
      ? '<span class="status-tag crit" style="background:rgba(251,146,60,0.25);color:var(--orange);">🔥 FEVER MODE x3 XP!</span>'
      : sprintCombo >= 2
      ? `<span class="status-tag warn">🔥 COMBO x${sprintCombo}</span>`
      : '<span class="status-tag info">AQUECENDO</span>';

    stage.innerHTML = `
      <div class="sprint-top">
        <div style="display:flex;gap:8px;align-items:center;">
          <span class="mission-num-pill">Carta ${sprintIdx + 1}/${sprintPool.length}</span>
          <span class="mission-tag-pill">${esc(card.tag)}</span>
          ${feverTag}
        </div>
        <span class="stat-pill" id="sprint-clock">⏱️ 20.0s</span>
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
        fill.style.width = `${(sprintTimeLeft / 20) * 100}%`;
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
      const bonus = sprintCombo >= 5 ? 60 : sprintCombo >= 3 ? 40 : 25;
      SoundFX.sprintCorrect(sprintCombo);
      State.addXP(bonus, `+${bonus} XP${sprintCombo >= 5 ? ' 🔥 FEVER!' : ''}`, sprintCombo >= 3);
      if (sprintCombo === 5) launchConfetti(70);
    } else {
      sprintCombo = 0;
      SoundFX.error();
    }
    State.save();
    renderHUD();

    const slot = document.getElementById('sprint-feedback-slot');
    slot.innerHTML = `
      <div class="sprint-feedback ${ok ? 'ok' : 'bad'}">
        <div style="flex:1">
          <div style="font-weight:800;margin-bottom:3px;color:${ok ? 'var(--green)' : 'var(--red)'}">
            ${ok ? '✅ NA MOSCA! Reflexo de sênior!' : chosenIdx === -1 ? '⏱️ Tempo esgotado!' : '❌ Quase — fixe essa pegadinha:'}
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
     VIEW 3: CAÇA AO BUG (CODE REVIEW & PEGADINHAS DOS PDFs)
     ================================================================= */
  function renderBugHunt() {
    const st = State.get();
    const solvedCount = Object.keys(st.solvedBugs).length;
    document.getElementById('bughunt-progress').textContent = `${solvedCount} / ${BUG_HUNTS.length} resolvidos`;

    const listEl = document.getElementById('bughunt-list');
    listEl.innerHTML = BUG_HUNTS.map((b, i) => {
      const done = !!st.solvedBugs[b.id];
      return `
        <button class="bug-list-item ${i === activeBugIdx ? 'active' : ''} ${done ? 'solved' : ''}" data-bug-idx="${i}">
          <span>${done ? '✅' : '🔍'}</span>
          <span>${esc(b.title)}</span>
        </button>`;
    }).join('');

    listEl.querySelectorAll('.bug-list-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeBugIdx = parseInt(btn.dataset.bugIdx, 10);
        bugAnswered = false;
        renderBugHunt();
      });
    });

    const bug = BUG_HUNTS[activeBugIdx];
    const stage = document.getElementById('bughunt-stage');
    stage.innerHTML = `
      <div style="display:flex;gap:8px;align-items:center;margin-bottom:8px;">
        <span class="mission-num-pill">Bug #${activeBugIdx + 1} de ${BUG_HUNTS.length}</span>
        <span class="mission-tag-pill">${esc(bug.tag)}</span>
        <span class="mission-xp-pill">+45 XP</span>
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

    stage.querySelectorAll('.bug-code-line').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (bugAnswered) return;
        const idx = parseInt(btn.dataset.line, 10);
        if (idx === bug.bugLine) {
          bugAnswered = true;
          btn.classList.add('bug-found');
          const firstTime = !st.solvedBugs[bug.id];
          st.solvedBugs[bug.id] = true;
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
                <div style="font-weight:800;color:var(--green);margin-bottom:4px;">✅ BUG ENCONTRADO! Olho de Sênior!</div>
                <div style="font-size:12.5px;color:var(--text-primary);margin-bottom:6px;"><strong>Correção:</strong> <code>${esc(bug.fix)}</code></div>
                <div style="font-size:12.3px;color:var(--text-secondary);">${esc(bug.explain)}</div>
              </div>
              ${activeBugIdx < BUG_HUNTS.length - 1 ? '<button class="btn-primary-big" id="btn-next-bug">Próximo Bug ➔</button>' : ''}
            </div>`;
          document.getElementById('btn-next-bug')?.addEventListener('click', () => {
            activeBugIdx += 1;
            bugAnswered = false;
            renderBugHunt();
          });
        } else {
          btn.classList.add('bug-miss');
          SoundFX.error();
          document.getElementById('bug-result-slot').innerHTML = '<span style="color:#fca5a5;">❌ Essa linha está certa (ou é só consequência). Olhe com calma onde está a causa raiz!</span>';
        }
      });
    });
  }

  /* =================================================================
     VIEW 4: COLA DE GUERRA & RADAR RHCSA
     ================================================================= */
  function renderCheatsheet() {
    const score = State.estimateRhcsaScore();
    const pct = Math.round((score / 300) * 100);
    const grid = document.getElementById('cheatsheet-content');

    const radarCard = `
      <div class="cheat-card full highlight-green">
        <h3>🎓 Radar de Prontidão RHCSA V10 (EX200) — Meta: 210 / 300 (70%)</h3>
        <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;">
          <span>Nota estimada atual baseada nas missões dominadas + drills:</span>
          <strong style="font-family:var(--font-mono);font-size:16px;color:${score >= 210 ? 'var(--green)' : 'var(--amber)'}">${score} / 300 (${pct}%)</strong>
        </div>
        <div class="rhcsa-meter-track">
          <div class="rhcsa-meter-fill" style="width:${pct}%"></div>
          <div class="rhcsa-pass-line" title="Linha de corte: 210/300 (70%)"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-muted);">
          <span>0</span>
          <span style="margin-left:58%;color:#fff;font-weight:700;">▲ Corte 210 pts</span>
          <span>300</span>
        </div>
      </div>`;

    const cardsHtml = CHEATSHEET_CARDS.map((c) => `
      <div class="cheat-card ${c.cls}">
        <h3>${c.title}</h3>
        <pre>${esc(c.pre)}</pre>
      </div>`).join('');

    const pdfFixes = `
      <div class="cheat-card full highlight-red">
        <h3>⚠️ Auditoria dos 2 PDFs — 10 Erros &amp; Pegadinhas Já Corrigidos Neste App</h3>
        <table class="cheat-table">
          <thead><tr><th>Questão</th><th>Erro no PDF</th><th>Comando Corrigido</th></tr></thead>
          <tbody>
            <tr><td>Q6 (Cron)</td><td><code>systemctl enable cronie</code></td><td><code>systemctl enable --now crond</code></td></tr>
            <tr><td>Q12 (Umask)</td><td><code>umask 277</code> só na sessão</td><td><code>echo "umask 277" &gt;&gt; /home/john/.bashrc</code></td></tr>
            <tr><td>Q13 (Timer)</td><td><code>log_capture.sh</code> / <code>stop --now</code></td><td>Nome exato <code>log_capture</code> + habilitar só o <code>.timer</code></td></tr>
            <tr><td>Q3 (HTTPD 82)</td><td>Faltou <code>restorecon</code> no PDF 2</td><td><code>semanage port</code> + <code>firewall-cmd</code> + <code>restorecon -Rv /var/www/html/</code></td></tr>
            <tr><td>Q17/Q19 (fstab)</td><td><code>/dev/sdb1</code> no fstab</td><td>Sempre <code>UUID=</code> (<code>blkid</code>) + <code>systemctl daemon-reload</code> antes de <code>mount -a</code></td></tr>
            <tr><td>Q8 (Find)</td><td><code>find / -size +30k</code> no PDF 1</td><td>Caminho exato do enunciado: <code>find /usr/bin -size +30k -size -50k</code></td></tr>
            <tr><td>Q1 (Rede)</td><td><code>nmcli con down</code> via SSH</td><td>Use <code>nmcli con up</code> direto após <code>nmcli con mod</code></td></tr>
            <tr><td>Q5 (AutoFS)</td><td>Chamar <code>/rhome /etc/auto.misc</code> de "Direct Map"</td><td>É <strong>Mapa Indireto</strong>; crie <code>/etc/auto.rhome</code> (mapa direto usa <code>/-</code>)</td></tr>
            <tr><td>Q10 (Senha)</td><td>Typo <code>Compeedel@124</code> (dois <code>e</code>) no PDF 2</td><td>Conferir caractere por caractere: <code>Compedel@124</code></td></tr>
            <tr><td>Q21 (Flatpak)</td><td>Rodar como root (instala <code>--system</code>)</td><td><code>su - student</code> + <code>flatpak ... --user</code></td></tr>
          </tbody>
        </table>
      </div>`;

    const cmdLibHtml = `
      <div class="cheat-card full">
        <h3>📚 Biblioteca Rápida de Comandos RHEL 10 (Guia dos 500 Comandos — Modernizado p/ Produção)</h3>
        <div class="cmd-lib-controls">
          <input type="text" id="cmd-lib-search" class="cmd-lib-search" placeholder="🔍 Filtrar comando ou função (ex: rpm, dns, ss, tar, chattr, dos2unix, smartctl, jboss)..." autocomplete="off" />
          <span class="cmd-lib-count" id="cmd-lib-count">${(COMMAND_LIBRARY || []).length} comandos</span>
        </div>
        <div class="cmd-lib-scroll">
          <table class="cheat-table">
            <thead><tr><th>Categoria</th><th>Comando (RHEL 10)</th><th>O que faz no dia a dia</th></tr></thead>
            <tbody id="cmd-lib-tbody"></tbody>
          </table>
        </div>
      </div>`;

    grid.innerHTML = radarCard + cardsHtml + cmdLibHtml + pdfFixes;

    const renderCmdRows = (q = '') => {
      const needle = q.trim().toLowerCase();
      const rows = (COMMAND_LIBRARY || []).filter((r) =>
        !needle ||
        r.cat.toLowerCase().includes(needle) ||
        r.cmd.toLowerCase().includes(needle) ||
        r.desc.toLowerCase().includes(needle)
      );
      const tbody = document.getElementById('cmd-lib-tbody');
      const cnt = document.getElementById('cmd-lib-count');
      if (cnt) cnt.textContent = `${rows.length} de ${(COMMAND_LIBRARY || []).length} comandos`;
      if (tbody) {
        tbody.innerHTML = rows.map((r) => `
          <tr>
            <td><span class="pill-mini pill-rhel">${esc(r.cat)}</span></td>
            <td><code>${esc(r.cmd)}</code></td>
            <td>${esc(r.desc)}</td>
          </tr>`).join('') || '<tr><td colspan="3" style="color:var(--text-muted)">Nenhum comando encontrado para esse filtro.</td></tr>';
      }
    };
    renderCmdRows('');
    document.getElementById('cmd-lib-search')?.addEventListener('input', (e) => renderCmdRows(e.target.value));
  }

  /* =================================================================
     BADGES MODAL
     ================================================================= */
  function openBadgesModal() {
    const st = State.get();
    const score = State.estimateRhcsaScore();
    const unlockedCount = Object.keys(st.badges).length;
    document.getElementById('badges-summary').textContent =
      `${unlockedCount} de ${State.BADGES.length} conquistas desbloqueadas · ${st.xp} XP total · Nota estimada RHCSA: ${score}/300`;

    const content = document.getElementById('badges-content');
    content.innerHTML = `
      <div class="rhcsa-meter-box">
        <div style="display:flex;justify-content:space-between;font-weight:700;">
          <span>🎓 Prontidão RHCSA V10</span>
          <span style="color:${score >= 210 ? 'var(--green)' : 'var(--amber)'}">${score} / 300 ${score >= 210 ? '(APROVADO!)' : `(faltam ${210 - score} pts)`}</span>
        </div>
        <div class="rhcsa-meter-track">
          <div class="rhcsa-meter-fill" style="width:${Math.round((score / 300) * 100)}%"></div>
          <div class="rhcsa-pass-line"></div>
        </div>
      </div>
      <div class="badges-grid">
        ${State.BADGES.map((b) => `
          <div class="badge-card ${st.badges[b.id] ? 'unlocked' : ''}">
            <div class="badge-ico">${b.ico}</div>
            <div>
              <div class="badge-name">${esc(b.name)}</div>
              <div class="badge-desc">${esc(b.desc)}</div>
            </div>
          </div>`).join('')}
      </div>`;
    document.getElementById('badges-modal').classList.remove('hidden');
  }

  /* =================================================================
     MODE SWITCHING & GLOBAL EVENTS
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

  // Sprint filter chips
  document.querySelectorAll('#sprint-filters .filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#sprint-filters .filter-chip').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      startSprint(btn.dataset.filter);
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

  // Drawers
  function toggleDrawer(drawerId, btnId, marksSpotter = false) {
    const el = document.getElementById(drawerId);
    const btn = document.getElementById(btnId);
    const opening = el.classList.contains('hidden');
    ['drawer-hint', 'drawer-solution', 'drawer-why'].forEach((id) => document.getElementById(id).classList.add('hidden'));
    ['btn-hint', 'btn-solution', 'btn-why'].forEach((id) => document.getElementById(id).classList.remove('open'));
    if (opening) {
      el.classList.remove('hidden');
      btn.classList.add('open');
      if (marksSpotter) usedSpotter = true;
    }
  }

  document.getElementById('btn-hint')?.addEventListener('click', () => toggleDrawer('drawer-hint', 'btn-hint', false));
  document.getElementById('btn-solution')?.addEventListener('click', () => toggleDrawer('drawer-solution', 'btn-solution', true));
  document.getElementById('btn-why')?.addEventListener('click', () => toggleDrawer('drawer-why', 'btn-why', false));
  document.getElementById('btn-exec-solution')?.addEventListener('click', runAutoSolution);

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
    if (confirm('Deseja zerar todo o seu progresso, XP e conquistas do Penguin Gym Linux 2?')) {
      State.resetAll();
      loadLesson(LESSONS[0].id);
      showToast('🔄', 'Progresso Resetado', 'Começando do zero — bora buscar os 300/300!', 'ok');
    }
  });

  // Global keyboard shortcuts (N for next lesson after completion; 1-4 & Enter in Sprint)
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
});
