/* =====================================================================
   AVALIAÇÃO 04/01 UI — ABA DE PREPARAÇÃO SEMANA 01 LINUX (SOLUÇÃO 6)
   Checklist unificado + % Pronto para o Exame · Cronograma 13 dias ·
   14 Missões S1 · 12 Caça ao Bug · 40 Flash Drills · Lab S1-13 & Simulado S1-14
   ===================================================================== */
window.PG2 = window.PG2 || {};

(function () {
  let activeSubTab = 'checklist'; // checklist | schedule | missions | practice | labsim
  let checklistFilter = 'all';    // all | pending | done
  let practiceMode = 'bugs';      // bugs | drills
  let activeBugIdx = 0;
  let bugAnswered = false;
  let drillFmtFilter = 'all';
  let drillIdx = 0;
  let drillAnswered = false;

  // Parte A Conceitual state
  let theoryAnswers = {};
  let theorySubmitted = false;
  let theoryTimerSec = 600;
  let theoryTimerIv = null;
  let theoryTimerRunning = false;

  let onLaunchMissionCb = null;

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function daysUntilExam(isoDate) {
    const now = new Date();
    const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const [y, m, d] = isoDate.split('-').map(Number);
    const examMid = new Date(y, m - 1, d);
    return Math.round((examMid - todayMid) / 86400000);
  }

  function stopTheoryTimer() {
    if (theoryTimerIv) {
      clearInterval(theoryTimerIv);
      theoryTimerIv = null;
    }
    theoryTimerRunning = false;
  }

  function getFilteredDrills(data) {
    if (drillFmtFilter === 'all') return data.drills;
    return data.drills.filter((d) => d.fmt === drillFmtFilter);
  }

  function buildUnifiedChecklist(data, st, State) {
    const ex = State.ensureExam04();
    const isMissionDone = (mid) => {
      if (ex.checkedItems[`mission:${mid}`]) return true;
      const rs = State.getLessonRadarState(mid);
      return rs === 'assisted' || rs === 'clean' || rs === 'reviewing' || rs === 'fixed';
    };
    const isBugDone = (bid) => Boolean(ex.checkedItems[`bug:${bid}`] || ex.solvedBugs[bid]);

    const items = [];
    data.blocks.forEach((b) => {
      items.push({
        key: `block:${b.id}`,
        group: 'Blocos do Mapa (8)',
        label: `${b.title} — ${b.scope}`,
        meta: b.cmds.slice(0, 4).join(', '),
        done: Boolean(ex.checkedItems[`block:${b.id}`]),
        actionLabel: 'Treinar',
        missionId: b.missionId,
      });
    });
    data.missions.forEach((m) => {
      items.push({
        key: `mission:${m.id}`,
        group: 'Missões Práticas (S1-01 a S1-14)',
        label: `${m.title} — ${m.objective}`,
        meta: m.cmds.slice(0, 3).join(', '),
        done: isMissionDone(m.id),
        actionLabel: 'Terminal',
        missionId: m.id,
      });
    });
    data.schedule.forEach((d) => {
      items.push({
        key: `day:${d.id}`,
        group: 'Cronograma Diário (14 dias)',
        label: `${d.label} · ${d.focus}`,
        meta: `${d.tasks} (${d.minutes})`,
        done: Boolean(ex.checkedItems[`day:${d.id}`]),
      });
    });
    data.bugs.forEach((b) => {
      items.push({
        key: `bug:${b.id}`,
        group: 'Caça ao Bug Semana 01 (12 casos)',
        label: `Bug #${b.num}: ${b.cmd}`,
        meta: b.fix,
        done: isBugDone(b.id),
      });
    });
    data.criteria.forEach((c) => {
      items.push({
        key: `crit:${c.id}`,
        group: 'Critérios de Prontidão (5)',
        label: c.label,
        meta: 'Critério oficial da prova',
        done: Boolean(ex.checkedItems[`crit:${c.id}`]),
      });
    });
    return items;
  }

  function render() {
    const root = document.getElementById('exam04-content');
    const data = window.PG2.EXAM04_DATA;
    const State = window.PG2.State;
    if (!root || !data || !State) return;

    const ex = State.ensureExam04();
    const variant = ex.variant || 'A';
    const readiness = State.getExam04Readiness();
    const daysLeft = daysUntilExam(data.examDateIso);
    const countdownText = daysLeft > 1
      ? `Faltam ${daysLeft} dias · Prova 04/01`
      : daysLeft === 1
      ? 'Amanhã é a prova (04/01)!'
      : daysLeft === 0
      ? 'Hoje é o dia da prova (04/01)!'
      : 'Prova 04/01';

    const pctTone = readiness.pct >= 80 ? 'ok' : readiness.pct >= 40 ? 'warn' : 'info';
    const nextPendingMission = data.missions.find((m) => !ex.checkedItems[`mission:${m.id}`] && !['assisted', 'clean', 'reviewing', 'fixed'].includes(State.getLessonRadarState(m.id))) || data.missions[0];

    let bodyHtml = '';
    if (activeSubTab === 'checklist') {
      bodyHtml = renderChecklistTab(data, ex, State, readiness);
    } else if (activeSubTab === 'schedule') {
      bodyHtml = renderScheduleTab(data, ex);
    } else if (activeSubTab === 'missions') {
      bodyHtml = renderMissionsTab(data, ex, State);
    } else if (activeSubTab === 'practice') {
      bodyHtml = renderPracticeTab(data, ex, State);
    } else if (activeSubTab === 'labsim') {
      bodyHtml = renderLabSimTab(data, ex, State, variant);
    }

    root.innerHTML = `
      <!-- READINESS HERO CARD -->
      <div class="surface-card exam04-hero">
        <div class="exam04-hero-top">
          <div>
            <div class="exam04-badges-row">
              <span class="meta-badge pill-rhcsa">${esc(countdownText)}</span>
              <span class="meta-badge">Variante ativa: ${esc(variant)}</span>
              <button type="button" class="exam04-toggle-pill ${ex.manOnlyMode ? 'active' : ''}" id="btn-exam04-man-only" title="Em S1-05 a S1-14 desliga Dica, Solução e Demo deixando só man e --help (+25% XP)">
                ${ex.manOnlyMode ? '✓ Modo Só man e --help (+25% XP)' : '○ Modo Só man e --help'}
              </button>
            </div>
            <div class="exam04-ready-headline">
              <span class="exam04-pct-big ${pctTone}" id="exam04-ready-pct">${readiness.pct}%</span>
              <div>
                <div class="exam04-ready-title">Pronto para a avaliação de 04/01</div>
                <div class="exam04-ready-sub" id="exam04-ready-sub">${readiness.done} de ${readiness.total} itens estudados/concluídos · Drills: ${readiness.drillsDone}/${readiness.drillsTotal} · Simulado: A ${readiness.bestTheory}/40 · B ${readiness.bestPractical}/60</div>
              </div>
            </div>
          </div>
          <div class="exam04-hero-cta">
            <button type="button" class="btn-accent" id="btn-exam04-continue">
              Treinar ${esc(nextPendingMission.id)} →
            </button>
          </div>
        </div>

        <div class="exam04-meter-track">
          <div class="exam04-meter-fill ${pctTone}" style="width:${readiness.pct}%"></div>
        </div>

        <div class="exam04-pillars">
          <button type="button" class="exam04-pillar" data-goto-sub="checklist">
            <span>Blocos (Mapa)</span>
            <strong>${readiness.pillars.blocks.done}/${readiness.pillars.blocks.total}</strong>
          </button>
          <button type="button" class="exam04-pillar" data-goto-sub="missions">
            <span>Missões S1</span>
            <strong>${readiness.pillars.missions.done}/${readiness.pillars.missions.total}</strong>
          </button>
          <button type="button" class="exam04-pillar" data-goto-sub="schedule">
            <span>Cronograma</span>
            <strong>${readiness.pillars.schedule.done}/${readiness.pillars.schedule.total}</strong>
          </button>
          <button type="button" class="exam04-pillar" data-goto-sub="practice">
            <span>Bugs S1</span>
            <strong>${readiness.pillars.bugs.done}/${readiness.pillars.bugs.total}</strong>
          </button>
          <button type="button" class="exam04-pillar" data-goto-sub="checklist">
            <span>Critérios Prova</span>
            <strong>${readiness.pillars.criteria.done}/${readiness.pillars.criteria.total}</strong>
          </button>
        </div>
      </div>

      <!-- CLEAN 5-PILL SUB-NAVIGATION -->
      <div class="chip-row exam04-subnav" role="tablist">
        <button type="button" class="filter-chip ${activeSubTab === 'checklist' ? 'active' : ''}" data-subtab="checklist">Checklist &amp; Mapa</button>
        <button type="button" class="filter-chip ${activeSubTab === 'schedule' ? 'active' : ''}" data-subtab="schedule">Cronograma (13 dias)</button>
        <button type="button" class="filter-chip ${activeSubTab === 'missions' ? 'active' : ''}" data-subtab="missions">Atividades (S1-01–S1-14)</button>
        <button type="button" class="filter-chip ${activeSubTab === 'practice' ? 'active' : ''}" data-subtab="practice">Bugs (12) &amp; Drills (40)</button>
        <button type="button" class="filter-chip ${activeSubTab === 'labsim' ? 'active' : ''}" data-subtab="labsim">Lab (S1-13) &amp; Simulado (S1-14)</button>
      </div>

      <div class="exam04-subbody">${bodyHtml}</div>
    `;

    bindEvents(root, data, State);
  }

  /* -------------------------------------------------------------------
     SUB-TAB 1: CHECKLIST UNIFICADO + MAPA DA AVALIAÇÃO + COLA DA VÉSPERA
     ------------------------------------------------------------------- */
  function renderChecklistTab(data, ex, State) {
    const allItems = buildUnifiedChecklist(data, State.get(), State);
    const filtered = allItems.filter((it) => {
      if (checklistFilter === 'pending') return !it.done;
      if (checklistFilter === 'done') return it.done;
      return true;
    });

    const grouped = {};
    filtered.forEach((it) => {
      if (!grouped[it.group]) grouped[it.group] = [];
      grouped[it.group].push(it);
    });

    const notesHtml = (ex.dailyNotes || []).length
      ? ex.dailyNotes.map((n) => `
          <div class="exam04-note-row">
            <span class="exam04-note-date">${esc(n.date)}</span>
            <span class="exam04-note-text">${esc(n.text)}</span>
            <button type="button" class="exam04-note-del" data-del-note="${esc(n.id)}" title="Remover">✕</button>
          </div>
        `).join('')
      : '<div class="exam04-empty">Nenhuma anotação ainda. Ao terminar o estudo de hoje, anote em 1 linha o comando que mais esqueceu — isso vira sua cola da véspera (04/01).</div>';

    return `
      <details class="mental-accordion exam04-accordion">
        <summary>
          <span>Premissas e Regras do Plano (3 passadas: ver → fazer → refazer sem olhar)</span>
          <span class="meta-badge">45–60 min/dia</span>
        </summary>
        <div class="mental-accordion-body">
          <div class="exam04-two-col">
            <div>
              <strong style="color:var(--text-primary);display:block;margin-bottom:6px;">Premissas</strong>
              <ul class="exam04-ul">${data.premises.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
            </div>
            <div>
              <strong style="color:var(--text-primary);display:block;margin-bottom:6px;">Regras para o plano funcionar</strong>
              <ul class="exam04-ul">${data.rules.map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
            </div>
          </div>
        </div>
      </details>

      <!-- MAPA DA AVALIAÇÃO (8 BLOCOS) -->
      <div class="surface-card" style="margin-bottom:16px;">
        <div class="exam04-section-head">
          <div>
            <h3>Mapa da avaliação (8 blocos de treino)</h3>
            <p>Os quatro temas cobrados viram oito blocos objetivos. Marque o bloco conforme dominar na 3ª passada (sem olhar).</p>
          </div>
        </div>
        <div class="cmd-lib-scroll">
          <table class="cheat-table">
            <thead>
              <tr><th style="width:36px;">OK</th><th>Bloco</th><th>O que pode ser cobrado</th><th>Comandos</th><th style="width:110px;">Ação</th></tr>
            </thead>
            <tbody>
              ${data.blocks.map((b) => {
                const checked = Boolean(ex.checkedItems[`block:${b.id}`]);
                return `
                  <tr class="${checked ? 'exam04-row-done' : ''}">
                    <td><input type="checkbox" class="exam04-chk" data-check-key="block:${b.id}" ${checked ? 'checked' : ''} aria-label="Marcar ${esc(b.title)}" /></td>
                    <td><strong>${esc(b.title)}</strong><div style="font-size:11.5px;color:var(--text-muted);">${esc(b.where)}</div></td>
                    <td>${esc(b.scope)}</td>
                    <td><code>${esc(b.cmds.join(', '))}</code></td>
                    <td><button type="button" class="btn-subtle" data-launch-mission="${esc(b.missionId)}">Treinar →</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <!-- CRITÉRIOS DE PRONTIDÃO + COLA DA VÉSPERA -->
      <div class="exam04-two-col" style="margin-bottom:16px;">
        <div class="surface-card">
          <h3>Critérios de prontidão (5 itens oficiais)</h3>
          <p class="exam04-muted">Você está pronto para a prova quando cumprir os cinco itens:</p>
          <div class="exam04-check-stack">
            ${data.criteria.map((c) => {
              const checked = Boolean(ex.checkedItems[`crit:${c.id}`]);
              return `
                <label class="exam04-check-item ${checked ? 'done' : ''}">
                  <input type="checkbox" class="exam04-chk" data-check-key="crit:${c.id}" ${checked ? 'checked' : ''} />
                  <span>${esc(c.label)}</span>
                </label>
              `;
            }).join('')}
          </div>
        </div>

        <div class="surface-card" id="exam04-notes-card">
          <h3>Cola da véspera (erros anotados por dia)</h3>
          <p class="exam04-muted">Regra do roteiro: anote em uma linha o comando ou flag que você esqueceu hoje para reler na manhã de 04/01.</p>
          <form class="exam04-note-form" id="exam04-note-form">
            <input type="text" id="exam04-note-input" class="cmd-lib-search" placeholder="Ex: find -size +10 sem M mede blocos de 512 bytes" autocomplete="off" />
            <button type="submit" class="btn-accent">Salvar</button>
          </form>
          <div class="exam04-notes-list">${notesHtml}</div>
        </div>
      </div>

      <!-- LISTINHA COMPLETA DE TUDO QUE FOI ESTUDADO -->
      <div class="surface-card">
        <div class="exam04-section-head">
          <div>
            <h3>Lista completa do que foi estudado (calcula % de prontidão)</h3>
            <p>Marque manualmente ou conclua no Terminal Lab / Caça ao Bug — cada item atualiza sua prontidão em tempo real.</p>
          </div>
          <div class="chip-row">
            <button type="button" class="filter-chip ${checklistFilter === 'all' ? 'active' : ''}" data-chk-filter="all">Todos (${allItems.length})</button>
            <button type="button" class="filter-chip ${checklistFilter === 'pending' ? 'active' : ''}" data-chk-filter="pending">Pendentes (${allItems.filter((x) => !x.done).length})</button>
            <button type="button" class="filter-chip ${checklistFilter === 'done' ? 'active' : ''}" data-chk-filter="done">Concluídos (${allItems.filter((x) => x.done).length})</button>
          </div>
        </div>

        ${Object.keys(grouped).length === 0
          ? '<div class="exam04-empty">Nenhum item neste filtro!</div>'
          : Object.entries(grouped).map(([groupName, list]) => `
              <div class="exam04-check-group">
                <div class="exam04-group-title">${esc(groupName)} <span>(${list.filter((i) => i.done).length}/${list.length})</span></div>
                <div class="exam04-check-stack">
                  ${list.map((it) => `
                    <div class="exam04-check-row ${it.done ? 'done' : ''}">
                      <label class="exam04-check-label">
                        <input type="checkbox" class="exam04-chk" data-check-key="${esc(it.key)}" ${it.done ? 'checked' : ''} />
                        <div>
                          <div class="exam04-check-main">${esc(it.label)}</div>
                          <div class="exam04-check-meta">${esc(it.meta)}</div>
                        </div>
                      </label>
                      ${it.missionId ? `<button type="button" class="btn-subtle" data-launch-mission="${esc(it.missionId)}">${esc(it.actionLabel)} →</button>` : ''}
                    </div>
                  `).join('')}
                </div>
              </div>
            `).join('')
        }
      </div>
    `;
  }

  /* -------------------------------------------------------------------
     SUB-TAB 2: CRONOGRAMA DE ESTUDO (22/12 → 04/01)
     ------------------------------------------------------------------- */
  function renderScheduleTab(data, ex) {
    return `
      <div class="surface-card" style="margin-bottom:16px;">
        <div class="exam04-section-head">
          <div>
            <h3>Cronograma diário — 22/12 a 04/01 (13 dias)</h3>
            <p>A ordem vai do que é só leitura (FHS, navegação) para filtros combinados (grep, awk, sed, sort/uniq) e termina em 3 dias de simulação.</p>
          </div>
        </div>
        <div class="cmd-lib-scroll">
          <table class="cheat-table">
            <thead>
              <tr><th style="width:36px;">OK</th><th style="width:96px;">Data</th><th>Foco</th><th>O que fazer no Penguin Gym</th><th style="width:76px;">Tempo</th><th style="width:118px;">Abrir</th></tr>
            </thead>
            <tbody>
              ${data.schedule.map((d) => {
                const checked = Boolean(ex.checkedItems[`day:${d.id}`]);
                const btnAttr = d.actionType === 'mission'
                  ? `data-launch-mission="${esc(d.actionTarget)}"`
                  : d.actionType === 'drills'
                  ? `data-open-drills="${esc(d.actionTarget)}"`
                  : d.actionType === 'simulado'
                  ? `data-open-simulado="${esc(d.actionTarget)}"`
                  : `data-goto-sub="checklist"`;
                const btnLbl = d.actionType === 'mission'
                  ? `Ir p/ ${d.actionTarget} →`
                  : d.actionType === 'drills'
                  ? 'Abrir Drills →'
                  : d.actionType === 'simulado'
                  ? `Simulado ${d.actionTarget} →`
                  : 'Ver Cola →';
                return `
                  <tr class="${checked ? 'exam04-row-done' : ''}">
                    <td><input type="checkbox" class="exam04-chk" data-check-key="day:${d.id}" ${checked ? 'checked' : ''} aria-label="Marcar dia ${esc(d.label)}" /></td>
                    <td><code>${esc(d.label)}</code></td>
                    <td><strong>${esc(d.focus)}</strong></td>
                    <td>${esc(d.tasks)}</td>
                    <td><span class="meta-badge">${esc(d.minutes)}</span></td>
                    <td><button type="button" class="btn-subtle" ${btnAttr}>${esc(btnLbl)}</button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="surface-card">
        <h3>Regras para o plano funcionar</h3>
        <ul class="exam04-ul" style="margin-top:8px;">
          ${data.rules.map((r) => `<li>${esc(r)}</li>`).join('')}
        </ul>
      </div>
    `;
  }

  /* -------------------------------------------------------------------
     SUB-TAB 3: ATIVIDADES (14 MISSÕES S1-01 A S1-14)
     ------------------------------------------------------------------- */
  function renderMissionsTab(data, ex, State) {
    return `
      <div class="surface-card">
        <div class="exam04-section-head">
          <div>
            <h3>Missões da Semana 01 (S1-01 a S1-14)</h3>
            <p>Todas usam o mesmo ambiente <code>/home/aluno/lab/</code> (300 linhas de log + árvore de dados). Em S1-05 a S1-14 você pode ativar o <strong>Modo só man e --help</strong> no topo.</p>
          </div>
        </div>
        <div class="exam04-missions-grid">
          ${data.missions.map((m) => {
            const done = Boolean(ex.checkedItems[`mission:${m.id}`] || ['assisted', 'clean', 'reviewing', 'fixed'].includes(State.getLessonRadarState(m.id)));
            return `
              <div class="exam04-mission-card ${done ? 'done' : ''}">
                <div class="exam04-mission-head">
                  <label class="exam04-mission-title">
                    <input type="checkbox" class="exam04-chk" data-check-key="mission:${m.id}" ${done ? 'checked' : ''} />
                    <strong>${esc(m.title)}</strong>
                  </label>
                  ${m.supportsManOnly ? '<span class="meta-badge">man/--help</span>' : ''}
                </div>
                <p class="exam04-mission-obj">${esc(m.objective)}</p>
                <div class="exam04-cmd-chips">${m.cmds.map((c) => `<code>${esc(c)}</code>`).join('')}</div>
                <div class="exam04-trap"><strong>Armadilha:</strong> ${esc(m.trap)}</div>
                <div class="exam04-mission-foot">
                  <span class="exam04-status-txt">${done ? '✓ Estudada / Concluída' : '○ Pendente'}</span>
                  <button type="button" class="btn-accent" data-launch-mission="${esc(m.id)}">Praticar no Terminal →</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  /* -------------------------------------------------------------------
     SUB-TAB 4: CAÇA AO BUG S1 (12 CASOS) & FLASH DRILLS S1 (40 CARTAS)
     ------------------------------------------------------------------- */
  function renderPracticeTab(data, ex) {
    const solvedCount = data.bugs.filter((b) => ex.solvedBugs[b.id] || ex.checkedItems[`bug:${b.id}`]).length;
    const drillsMastered = data.drills.filter((d) => ex.masteredDrills[d.id]).length;

    let inner = '';
    if (practiceMode === 'bugs') {
      const bug = data.bugs[activeBugIdx] || data.bugs[0];
      const isSolved = Boolean(ex.solvedBugs[bug.id] || ex.checkedItems[`bug:${bug.id}`]);
      inner = `
        <div class="bughunt-grid">
          <div class="bughunt-list">
            ${data.bugs.map((b, idx) => {
              const s = Boolean(ex.solvedBugs[b.id] || ex.checkedItems[`bug:${b.id}`]);
              return `
                <button type="button" class="bug-list-item ${idx === activeBugIdx ? 'active' : ''} ${s ? 'solved' : ''}" data-pick-bug="${idx}">
                  <span>${s ? '✓' : `#${b.num}`}</span>
                  <span style="font-family:var(--font-mono);font-size:11.5px;">${esc(b.cmd)}</span>
                </button>
              `;
            }).join('')}
          </div>

          <div class="surface-card">
            <div class="sprint-top">
              <span class="meta-badge">Caso #${bug.num} de ${data.bugs.length}</span>
              <span class="meta-badge ${isSolved ? 'pill-rhcsa' : ''}" id="exam04-bug-status">${isSolved ? '✓ Resolvido' : 'Pendente'}</span>
            </div>
            <pre class="code-preview" style="font-size:14px;color:#fca5a5;margin-bottom:14px;">$ ${esc(bug.cmd)}</pre>
            <div class="sprint-question">${esc(bug.question)}</div>
            <div class="sprint-options">
              ${bug.options.map((opt, idx) => `
                <button type="button" class="sprint-opt" data-bug-opt="${idx}" ${bugAnswered ? 'disabled' : ''}>
                  <span class="opt-key">${idx + 1}</span>
                  <span>${esc(opt)}</span>
                </button>
              `).join('')}
            </div>
            <div id="exam04-bug-feedback"></div>
          </div>
        </div>
      `;
    } else {
      const pool = getFilteredDrills(data);
      if (drillIdx >= pool.length) drillIdx = 0;
      const card = pool[drillIdx];
      const mastered = card && Boolean(ex.masteredDrills[card.id]);
      inner = `
        <div class="chip-row" style="margin-bottom:14px;">
          <button type="button" class="filter-chip ${drillFmtFilter === 'all' ? 'active' : ''}" data-drill-fmt="all">Todos (${data.drills.length})</button>
          <button type="button" class="filter-chip ${drillFmtFilter === 'pasta' ? 'active' : ''}" data-drill-fmt="pasta">Qual pasta? (10)</button>
          <button type="button" class="filter-chip ${drillFmtFilter === 'cmd' ? 'active' : ''}" data-drill-fmt="cmd">Qual comando? (10)</button>
          <button type="button" class="filter-chip ${drillFmtFilter === 'output' ? 'active' : ''}" data-drill-fmt="output">Qual a saída? (10)</button>
          <button type="button" class="filter-chip ${drillFmtFilter === 'blank' ? 'active' : ''}" data-drill-fmt="blank">Lacuna &amp; Ordem (10)</button>
        </div>

        <div class="surface-card">
          <div class="sprint-top">
            <span class="meta-badge">${esc(card.fmtLabel)} · Carta ${drillIdx + 1}/${pool.length}</span>
            <span class="meta-badge" id="exam04-drill-status">${mastered ? '✓ Dominada' : 'Nova'} · Total dominadas: ${drillsMastered}/${data.drills.length}</span>
          </div>
          <div class="sprint-question">${esc(card.q)}</div>
          <div class="sprint-options">
            ${card.options.map((opt, idx) => `
              <button type="button" class="sprint-opt" data-drill-opt="${idx}" ${drillAnswered ? 'disabled' : ''}>
                <span class="opt-key">${idx + 1}</span>
                <span><code>${esc(opt)}</code></span>
              </button>
            `).join('')}
          </div>
          <div id="exam04-drill-feedback"></div>
          <div style="display:flex;justify-content:space-between;margin-top:14px;">
            <button type="button" class="btn-subtle" id="btn-drill-prev">← Anterior</button>
            <button type="button" class="btn-subtle" id="btn-drill-rand">🎲 Sortear</button>
            <button type="button" class="btn-accent" id="btn-drill-next">Próxima carta →</button>
          </div>
        </div>
      `;
    }

    return `
      <div class="chip-row" style="margin-bottom:14px;">
        <button type="button" class="filter-chip ${practiceMode === 'bugs' ? 'active' : ''}" data-pmode="bugs">Caça ao Bug S1 (${solvedCount}/${data.bugs.length})</button>
        <button type="button" class="filter-chip ${practiceMode === 'drills' ? 'active' : ''}" data-pmode="drills">Flash Drills S1 (${drillsMastered}/${data.drills.length})</button>
      </div>
      ${inner}
    `;
  }

  /* -------------------------------------------------------------------
     SUB-TAB 5: LABORATÓRIO BASE (S1-13) & SIMULADO (S1-14 · PARTES A & B)
     ------------------------------------------------------------------- */
  function renderLabSimTab(data, ex, State, variant) {
    const env = data.generateEnv(variant);
    const deliverables = data.buildLabDeliverables(env);
    const simTasks = data.buildSimuladoTasks(env);
    const quiz = data.theoryQuiz[variant] || data.theoryQuiz.A;

    const bestA = ex.theoryScores[variant] || 0;
    const bestB = ex.practicalScores[variant] || 0;
    const totalBest = bestA + bestB;
    const passedBoth = bestA >= 28 && bestB >= 42; // >=70% em cada parte!

    const mins = String(Math.floor(theoryTimerSec / 60)).padStart(2, '0');
    const secs = String(theoryTimerSec % 60).padStart(2, '0');

    let computedScore = 0;
    if (theorySubmitted) {
      quiz.forEach((item, idx) => {
        if (theoryAnswers[idx] === item.ans) computedScore += 4;
      });
    }

    return `
      <!-- VARIANT SELECTOR -->
      <div class="surface-card" style="margin-bottom:16px;">
        <div class="exam04-section-head" style="margin-bottom:0;">
          <div>
            <h3>Variantes sem decoreba (semente determinística)</h3>
            <p>As variantes A, B e C mudam a semente, as datas, as contagens do <code>app.log</code> e os critérios do <code>find</code>.</p>
          </div>
          <div class="chip-row">
            ${['A', 'B', 'C'].map((v) => `
              <button type="button" class="filter-chip ${variant === v ? 'active' : ''}" data-set-variant="${v}">
                Variante ${v}
              </button>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- LABORATÓRIO BASE (S1-13) -->
      <div class="surface-card" style="margin-bottom:16px;">
        <div class="exam04-section-head">
          <div>
            <h3>Laboratório Base (S1-13 · ${esc(env.cfg.label)})</h3>
            <p>Ambiente entregue em <code>/home/aluno/lab/</code> com <code>app.log</code> (300 linhas, 3 dias), <code>access.log</code> (&gt;1 MB), <code>antigos/</code> e <code>dados/</code>. Valida conteúdo real, integridade do log original e zero uso de editor.</p>
          </div>
          <button type="button" class="btn-accent" data-launch-mission="S1-13">Abrir S1-13 no Terminal →</button>
        </div>

        <pre class="code-preview" style="margin-bottom:12px;">/home/aluno/lab/
├── entrada/
│   ├── app.log      (300 linhas · formato: YYYY-MM-DD HH:MM:SS NIVEL MODULO mensagem → $3=nível, $4=módulo)
│   ├── access.log   (&gt;1 MB simulado)
│   └── antigos/     (logs antigos com mtimes variados)
└── dados/           (arquivos com tamanhos, extensões, mtimes e donos variados para find)</pre>

        <div class="cmd-lib-scroll">
          <table class="cheat-table">
            <thead><tr><th style="width:34px;">#</th><th>Entregável (rodar de ~/lab/app/logs)</th><th>Arquivo gerado</th></tr></thead>
            <tbody>
              ${deliverables.map((d) => `
                <tr>
                  <td><strong>${d.num}</strong></td>
                  <td>${esc(d.task)}</td>
                  <td><code>${esc(d.file)}</code></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <details class="mental-accordion" style="margin-top:12px;">
          <summary><span>Ver comandos de referência do Laboratório (evite abrir na 3ª passada!)</span></summary>
          <div class="mental-accordion-body">
            <pre class="code-preview">${esc(deliverables.map((d) => `# ${d.num}) ${d.task}\n${d.ref}`).join('\n\n'))}</pre>
          </div>
        </details>
      </div>

      <!-- SIMULADO S1-14: RESUMO DE NOTA -->
      <div class="surface-card" style="margin-bottom:16px;">
        <div class="exam04-section-head">
          <div>
            <h3>Simulado Completo (S1-14 · Variante ${esc(variant)} · 100 pontos)</h3>
            <p>10 min de teoria (40 pts) + 40 min de prática (60 pts). Meta de prontidão: <strong>≥70% nas duas partes</strong> (≥28/40 e ≥42/60).</p>
          </div>
          <div class="chip-row">
            <span class="meta-badge">Parte A: ${bestA}/40</span>
            <span class="meta-badge">Parte B: ${bestB}/60</span>
            <span class="meta-badge ${passedBoth ? 'pill-rhcsa' : ''}">Total: ${totalBest}/100 ${passedBoth ? '✓ APROVADO' : ''}</span>
          </div>
        </div>

        <!-- PARTE A: CONCEITUAL INTERATIVA (40 PTS) -->
        <div class="exam04-sim-box">
          <div class="exam04-section-head">
            <div>
              <strong>Parte A — Conceitual (10 questões × 4 pts = 40 pontos)</strong>
              <div class="exam04-muted">Responda todas e clique em Corrigir Parte A.</div>
            </div>
            <div class="chip-row">
              <span class="meta-badge" id="exam04-theory-timer">⏱ ${mins}:${secs}</span>
              <button type="button" class="btn-subtle" id="btn-theory-timer">${theoryTimerRunning ? 'Pausar' : 'Iniciar 10m'}</button>
              <button type="button" class="btn-subtle" id="btn-theory-reset">Limpar</button>
            </div>
          </div>

          <div class="exam04-quiz-list">
            ${quiz.map((item, idx) => {
              const picked = theoryAnswers[idx];
              return `
                <div class="exam04-q-card ${theorySubmitted ? (picked === item.ans ? 'ok' : 'bad') : ''}">
                  <div class="exam04-q-title"><strong>${idx + 1}.</strong> ${esc(item.q)}</div>
                  <div class="exam04-q-opts">
                    ${item.options.map((opt, oIdx) => `
                      <label class="exam04-q-opt ${picked === oIdx ? 'selected' : ''} ${theorySubmitted && oIdx === item.ans ? 'correct-ans' : ''}">
                        <input type="radio" name="ex04-q-${idx}" value="${oIdx}" data-theory-q="${idx}" ${picked === oIdx ? 'checked' : ''} ${theorySubmitted ? 'disabled' : ''} />
                        <span>${esc(opt)}</span>
                      </label>
                    `).join('')}
                  </div>
                  ${theorySubmitted ? `<div class="exam04-q-exp">${picked === item.ans ? '✓ Correto (+4 pts)' : `✗ Gabarito esperado: ${esc(item.expected)}`}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>

          <div class="exam04-quiz-foot">
            ${theorySubmitted
              ? `<div class="meta-badge ${computedScore >= 28 ? 'pill-rhcsa' : 'pill-crit'}">Resultado Parte A (${esc(variant)}): ${computedScore}/40 (${Math.round((computedScore / 40) * 100)}%) ${computedScore >= 28 ? '✓ ≥70%' : '— Revise os erros e anote na Cola da Véspera!'}</div>`
              : `<span class="exam04-muted">Respondidas: ${Object.keys(theoryAnswers).length}/10</span>`
            }
            <button type="button" class="btn-accent" id="btn-theory-submit">${theorySubmitted ? 'Refazer Parte A' : 'Corrigir Parte A (/40)'}</button>
          </div>
        </div>

        <!-- PARTE B: PRÁTICA NO TERMINAL (60 PTS) -->
        <div class="exam04-sim-box" style="margin-top:16px;">
          <div class="exam04-section-head">
            <div>
              <strong>Parte B — Prática no Terminal (5 tarefas × 12 pts = 60 pontos)</strong>
              <div class="exam04-muted">Tudo no terminal, sem editor. A validação aceita qualquer comando que gere o conteúdo certo em <code>~/r1.txt</code>..<code>~/r4.txt</code>.</div>
            </div>
            <button type="button" class="btn-accent" data-launch-mission="S1-14">Abrir S1-14 no Terminal →</button>
          </div>
          <div class="cmd-lib-scroll">
            <table class="cheat-table">
              <thead><tr><th style="width:34px;">#</th><th>Tarefa (Variante ${esc(variant)})</th><th style="width:68px;">Valor</th></tr></thead>
              <tbody>
                ${simTasks.map((t) => `
                  <tr>
                    <td><strong>${t.num}</strong></td>
                    <td>${esc(t.task)}</td>
                    <td><span class="meta-badge">${t.pts} pts</span></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
          <details class="mental-accordion" style="margin-top:12px;">
            <summary><span>Ver gabarito de referência da Parte B (Variante ${esc(variant)})</span></summary>
            <div class="mental-accordion-body">
              <pre class="code-preview">${esc(simTasks.map((t) => `# Tarefa ${t.num}) ${t.task}\n${t.ref}`).join('\n\n'))}</pre>
            </div>
          </details>
        </div>
      </div>
    `;
  }

  /* -------------------------------------------------------------------
     EVENT BINDINGS
     ------------------------------------------------------------------- */
  function bindEvents(root, data, State) {
    // Sub-tabs & pillar shortcuts
    root.querySelectorAll('[data-subtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSubTab = btn.dataset.subtab;
        render();
      });
    });
    root.querySelectorAll('[data-goto-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSubTab = btn.dataset.gotoSub;
        render();
      });
    });

    // Continue button
    root.querySelector('#btn-exam04-continue')?.addEventListener('click', () => {
      const ex = State.ensureExam04();
      const next = data.missions.find((m) => !ex.checkedItems[`mission:${m.id}`] && !['assisted', 'clean', 'reviewing', 'fixed'].includes(State.getLessonRadarState(m.id))) || data.missions[0];
      if (onLaunchMissionCb) onLaunchMissionCb(next.id);
    });

    // Toggle Modo Só man e --help
    root.querySelector('#btn-exam04-man-only')?.addEventListener('click', () => {
      const ex = State.ensureExam04();
      ex.manOnlyMode = !ex.manOnlyMode;
      State.save();
      if (window.PG2.showToast) {
        window.PG2.showToast(
          ex.manOnlyMode ? '📖' : '💡',
          ex.manOnlyMode ? 'Modo Só man e --help ativado!' : 'Modo padrão restaurado',
          ex.manOnlyMode ? 'Em S1-05 a S1-14: Dica, Solução e Demo ficam bloqueados (+25% XP).' : 'Dicas e Solução liberadas novamente.',
          ex.manOnlyMode ? 'badge' : 'ok'
        );
      }
      render();
    });

    // Launch mission in Terminal Lab
    root.querySelectorAll('[data-launch-mission]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (onLaunchMissionCb) onLaunchMissionCb(btn.dataset.launchMission);
      });
    });

    // Schedule shortcuts
    root.querySelectorAll('[data-open-drills]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeSubTab = 'practice';
        practiceMode = 'drills';
        drillFmtFilter = btn.dataset.openDrills || 'all';
        drillIdx = 0;
        drillAnswered = false;
        render();
      });
    });
    root.querySelectorAll('[data-open-simulado]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = btn.dataset.openSimulado || 'A';
        const ex = State.ensureExam04();
        ex.variant = v;
        State.save();
        data.rebuildForVariant(v);
        activeSubTab = 'labsim';
        theoryAnswers = {};
        theorySubmitted = false;
        render();
      });
    });

    // Checkboxes (instant % readiness update!)
    root.querySelectorAll('.exam04-chk').forEach((chk) => {
      chk.addEventListener('change', () => {
        State.toggleExam04Check(chk.dataset.checkKey, chk.checked);
        if (window.PG2.SoundFX && chk.checked) window.PG2.SoundFX.stepComplete(0);
        render();
      });
    });

    // Checklist filter
    root.querySelectorAll('[data-chk-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        checklistFilter = btn.dataset.chkFilter;
        render();
      });
    });

    // Cola da Véspera notes
    root.querySelector('#exam04-note-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = root.querySelector('#exam04-note-input');
      if (inp && inp.value.trim()) {
        State.addExam04Note(inp.value.trim());
        render();
      }
    });
    root.querySelectorAll('[data-del-note]').forEach((btn) => {
      btn.addEventListener('click', () => {
        State.removeExam04Note(btn.dataset.delNote);
        render();
      });
    });

    // Practice sub-mode (Bugs / Drills)
    root.querySelectorAll('[data-pmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        practiceMode = btn.dataset.pmode;
        bugAnswered = false;
        drillAnswered = false;
        render();
      });
    });

    // Bug Hunt S1 interactions
    root.querySelectorAll('[data-pick-bug]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeBugIdx = parseInt(btn.dataset.pickBug, 10) || 0;
        bugAnswered = false;
        render();
      });
    });
    root.querySelectorAll('[data-bug-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (bugAnswered) return;
        const bug = data.bugs[activeBugIdx];
        const picked = parseInt(btn.dataset.bugOpt, 10);
        const ok = picked === bug.ans;
        bugAnswered = true;
        root.querySelectorAll('[data-bug-opt]').forEach((b, i) => {
          b.disabled = true;
          if (i === bug.ans) b.classList.add('correct');
          else if (i === picked && !ok) b.classList.add('wrong');
        });
        if (ok) {
          State.markExam04BugSolved(bug.id);
          if (window.PG2.SoundFX) window.PG2.SoundFX.stepComplete(1);
        } else {
          if (window.PG2.SoundFX) window.PG2.SoundFX.error();
        }
        const fb = root.querySelector('#exam04-bug-feedback');
        if (fb) {
          fb.innerHTML = `
            <div class="sprint-feedback ${ok ? 'ok' : 'bad'}">
              <div>
                <strong>${ok ? '✓ Acertou a armadilha!' : '✗ Quase lá — memorize esta armadilha:'}</strong>
                <div style="margin-top:4px;font-size:13px;color:var(--text-secondary);">${esc(bug.happens)}</div>
                <div style="margin-top:6px;font-size:12.5px;">Correção: <code>${esc(bug.fix)}</code></div>
              </div>
              <button type="button" class="btn-accent" id="btn-bug-next">Próximo caso →</button>
            </div>
          `;
          fb.querySelector('#btn-bug-next')?.addEventListener('click', () => {
            activeBugIdx = (activeBugIdx + 1) % data.bugs.length;
            bugAnswered = false;
            render();
          });
        }
        // Update hero percentage & live Bugs pillar immediately without wiping feedback
        const rNow = State.getExam04Readiness();
        const pctEl = root.querySelector('#exam04-ready-pct');
        const subEl = root.querySelector('#exam04-ready-sub');
        const fillEl = root.querySelector('.exam04-meter-fill');
        const bugPillar = root.querySelector('[data-goto-sub="practice"] strong');
        const bugTab = root.querySelector('[data-pmode="bugs"]');
        if (pctEl) pctEl.textContent = `${rNow.pct}%`;
        if (subEl) subEl.textContent = `${rNow.done} de ${rNow.total} itens estudados/concluídos · Drills: ${rNow.drillsDone}/${rNow.drillsTotal} · Simulado: A ${rNow.bestTheory}/40 · B ${rNow.bestPractical}/60`;
        if (fillEl) fillEl.style.width = `${rNow.pct}%`;
        if (bugPillar) bugPillar.textContent = `${rNow.pillars.bugs.done}/${rNow.pillars.bugs.total}`;
        if (bugTab) bugTab.textContent = `Caça ao Bug S1 (${rNow.pillars.bugs.done}/${rNow.pillars.bugs.total})`;
        if (ok) {
          const bugStatus = root.querySelector('#exam04-bug-status');
          if (bugStatus) { bugStatus.textContent = '✓ Resolvido'; bugStatus.classList.add('pill-rhcsa'); }
          const activeItem = root.querySelector(`[data-pick-bug="${activeBugIdx}"]`);
          if (activeItem) {
            activeItem.classList.add('solved');
            const firstSpan = activeItem.querySelector('span');
            if (firstSpan) firstSpan.textContent = '✓';
          }
        }
      });
    });

    // Flash Drills S1 interactions
    root.querySelectorAll('[data-drill-fmt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        drillFmtFilter = btn.dataset.drillFmt;
        drillIdx = 0;
        drillAnswered = false;
        render();
      });
    });
    root.querySelectorAll('[data-drill-opt]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (drillAnswered) return;
        const pool = getFilteredDrills(data);
        const card = pool[drillIdx];
        const picked = parseInt(btn.dataset.drillOpt, 10);
        const ok = picked === card.ans;
        drillAnswered = true;
        root.querySelectorAll('[data-drill-opt]').forEach((b, i) => {
          b.disabled = true;
          if (i === card.ans) b.classList.add('correct');
          else if (i === picked && !ok) b.classList.add('wrong');
        });
        if (ok) {
          State.markExam04DrillMastered(card.id);
          if (window.PG2.SoundFX) window.PG2.SoundFX.stepComplete(1);
        } else if (window.PG2.SoundFX) {
          window.PG2.SoundFX.error();
        }
        const fb = root.querySelector('#exam04-drill-feedback');
        if (fb) {
          fb.innerHTML = `
            <div class="sprint-feedback ${ok ? 'ok' : 'bad'}">
              <div>
                <strong>${ok ? '✓ Correto!' : '✗ Resposta certa destacada acima'}</strong>
                <div style="margin-top:4px;font-size:13px;color:var(--text-secondary);">${esc(card.tip)}</div>
              </div>
            </div>
          `;
        }
        const rNow = State.getExam04Readiness();
        const subEl = root.querySelector('#exam04-ready-sub');
        const drillTab = root.querySelector('[data-pmode="drills"]');
        if (subEl) subEl.textContent = `${rNow.done} de ${rNow.total} itens estudados/concluídos · Drills: ${rNow.drillsDone}/${rNow.drillsTotal} · Simulado: A ${rNow.bestTheory}/40 · B ${rNow.bestPractical}/60`;
        if (drillTab) drillTab.textContent = `Flash Drills S1 (${rNow.drillsDone}/${rNow.drillsTotal})`;
        if (ok) {
          const dStatus = root.querySelector('#exam04-drill-status');
          if (dStatus) dStatus.textContent = `✓ Dominada · Total dominadas: ${rNow.drillsDone}/${rNow.drillsTotal}`;
        }
      });
    });
    root.querySelector('#btn-drill-prev')?.addEventListener('click', () => {
      const pool = getFilteredDrills(data);
      drillIdx = (drillIdx - 1 + pool.length) % pool.length;
      drillAnswered = false;
      render();
    });
    root.querySelector('#btn-drill-next')?.addEventListener('click', () => {
      const pool = getFilteredDrills(data);
      drillIdx = (drillIdx + 1) % pool.length;
      drillAnswered = false;
      render();
    });
    root.querySelector('#btn-drill-rand')?.addEventListener('click', () => {
      const pool = getFilteredDrills(data);
      drillIdx = Math.floor(Math.random() * pool.length);
      drillAnswered = false;
      render();
    });

    // Variant selector (Lab & Simulado)
    root.querySelectorAll('[data-set-variant]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const v = btn.dataset.setVariant;
        const ex = State.ensureExam04();
        ex.variant = v;
        State.save();
        data.rebuildForVariant(v);
        theoryAnswers = {};
        theorySubmitted = false;
        stopTheoryTimer();
        theoryTimerSec = 600;
        render();
      });
    });

    // Simulado Parte A quiz
    root.querySelectorAll('[data-theory-q]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const qIdx = parseInt(inp.dataset.theoryQ, 10);
        theoryAnswers[qIdx] = parseInt(inp.value, 10);
        const foot = root.querySelector('.exam04-quiz-foot .exam04-muted');
        if (foot) foot.textContent = `Respondidas: ${Object.keys(theoryAnswers).length}/10`;
      });
    });

    root.querySelector('#btn-theory-timer')?.addEventListener('click', () => {
      if (theoryTimerRunning) {
        stopTheoryTimer();
        render();
        return;
      }
      theoryTimerRunning = true;
      theoryTimerIv = setInterval(() => {
        if (theoryTimerSec > 0) {
          theoryTimerSec -= 1;
          const el = document.getElementById('exam04-theory-timer');
          if (el) {
            const m = String(Math.floor(theoryTimerSec / 60)).padStart(2, '0');
            const s = String(theoryTimerSec % 60).padStart(2, '0');
            el.textContent = `⏱ ${m}:${s}`;
          }
        } else {
          stopTheoryTimer();
        }
      }, 1000);
      render();
    });

    root.querySelector('#btn-theory-reset')?.addEventListener('click', () => {
      theoryAnswers = {};
      theorySubmitted = false;
      stopTheoryTimer();
      theoryTimerSec = 600;
      render();
    });

    root.querySelector('#btn-theory-submit')?.addEventListener('click', () => {
      if (theorySubmitted) {
        theoryAnswers = {};
        theorySubmitted = false;
        stopTheoryTimer();
        theoryTimerSec = 600;
        render();
        return;
      }
      stopTheoryTimer();
      theorySubmitted = true;
      const ex = State.ensureExam04();
      const v = ex.variant || 'A';
      const quiz = data.theoryQuiz[v] || data.theoryQuiz.A;
      let score = 0;
      quiz.forEach((item, idx) => {
        if (theoryAnswers[idx] === item.ans) score += 4;
      });
      State.recordExam04TheoryScore(v, score);
      if (window.PG2.SoundFX) {
        if (score >= 28) window.PG2.SoundFX.missionWin(true);
        else window.PG2.SoundFX.error();
      }
      render();
    });
  }

  function init(onLaunchMission) {
    onLaunchMissionCb = onLaunchMission;
  }

  window.PG2.Exam04UI = {
    init,
    render,
    stopTheoryTimer,
  };
})();
