/* =====================================================================
   INSPECTOR UI — PAINEL GRÁFICO DIREITO EM TEMPO REAL (4 ABAS)
   ===================================================================== */
window.PG2 = window.PG2 || {};

(function () {
  let activeTab = 'monitor';
  let previewPath = '/etc/fstab';

  function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function gauge(name, valLabel, pct, forceTone = null) {
    const p = Math.max(0, Math.min(100, pct));
    const tone = forceTone || (p >= 85 ? 'crit' : p >= 65 ? 'warn' : '');
    return `
      <div class="metric-row">
        <div class="metric-head">
          <span class="metric-name">${name}</span>
          <span class="metric-val">${valLabel}</span>
        </div>
        <div class="gauge-track"><div class="gauge-fill ${tone}" style="width:${p}%"></div></div>
      </div>`;
  }

  function renderMonitor(sim) {
    const m = sim.metrics;
    const loadRatio = (m.load1 / m.vcpus) * 100;
    const loadAlert = m.load1 > m.vcpus * 2 ? 'alert-red' : m.load1 > m.vcpus ? 'alert-amber' : '';
    const loadTag = m.load1 > m.vcpus * 2 ? '<span class="status-tag crit">SATURADO</span>' : '<span class="status-tag ok">SAUDÁVEL</span>';

    const jbossAlert = m.jbossHeapPct >= 90 || sim.jbossDeployState !== 'deployed' ? 'alert-red' : '';
    const diskAlert = m.diskPct >= 90 || m.inodePct >= 90 ? 'alert-red' : '';

    return `
      <div class="insp-card ${loadAlert}">
        <div class="insp-card-title">📈 Load Average &amp; CPU ${loadTag}</div>
        <div class="kv-grid" style="margin-bottom:9px">
          <div class="kv-box">
            <div class="kv-label">Load (1m / 5m / 15m)</div>
            <div class="kv-num" style="color:${m.load1 > m.vcpus * 2 ? 'var(--red)' : 'var(--green)'}">${m.load1.toFixed(1)} · ${m.load5.toFixed(1)} · ${m.load15.toFixed(1)}</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">vCPUs / Estado D</div>
            <div class="kv-num" style="color:${m.dStateProcs > 2 ? 'var(--amber)' : 'var(--sky)'}">${m.vcpus} cores · ${m.dStateProcs} D</div>
          </div>
        </div>
        ${gauge('Carga vs vCPUs', `${Math.round(loadRatio)}%`, Math.min(100, loadRatio))}
        ${gauge('CPU User (us)', `${m.cpuUs}%`, m.cpuUs, m.cpuUs > 80 ? 'warn' : 'sky')}
        ${gauge('CPU I/O Wait (wa)', `${m.cpuWa}%`, m.cpuWa, m.cpuWa >= 30 ? 'crit' : '')}
      </div>

      <div class="insp-card ${diskAlert}">
        <div class="insp-card-title">
          💽 Disco, Inodes &amp; Memória
          ${sim.ghostLogOpen ? '<span class="status-tag crit">LOG FANTASMA</span>' : sim.inodesFull ? '<span class="status-tag crit">INODES 100%</span>' : '<span class="status-tag ok">OK</span>'}
        </div>
        ${gauge('Uso de Disco (/opt/jboss)', `${m.diskPct}%`, m.diskPct)}
        ${gauge('Uso de Inodes (df -i)', `${m.inodePct}%`, m.inodePct)}
        ${gauge('Memória RAM', `${m.memUsedPct}%`, m.memUsedPct)}
        ${gauge('Swap em Uso', `${m.swapUsedPct}%`, m.swapUsedPct, m.swapUsedPct > 50 ? 'crit' : 'sky')}
        ${m.oomEvent ? '<div style="margin-top:7px;font-size:11px;color:#fca5a5;">💀 Evento <strong>OOM Killer</strong> detectado no kernel (cheque <code>dmesg -T</code>)!</div>' : ''}
      </div>

      <div class="insp-card ${jbossAlert}">
        <div class="insp-card-title">
          ☕ JBoss / JVM Telemetry
          <span class="status-tag ${sim.jbossDeployState === 'deployed' ? 'ok' : 'crit'}">${sim.jbossDeployState.toUpperCase()}</span>
        </div>
        ${gauge('Old Gen Heap (jstat O%)', `${m.jbossHeapPct}%`, m.jbossHeapPct)}
        <div class="kv-grid" style="margin-top:8px">
          <div class="kv-box">
            <div class="kv-label">Full GCs (FGC)</div>
            <div class="kv-num" style="color:${m.jbossFgc > 15 ? 'var(--red)' : 'var(--green)'}">${m.jbossFgc}</div>
          </div>
          <div class="kv-box">
            <div class="kv-label">Open FDs (/proc/fd)</div>
            <div class="kv-num" style="color:${m.jbossFds > 3000 ? 'var(--amber)' : 'var(--sky)'}">${m.jbossFds}/4096</div>
          </div>
        </div>
      </div>

      <div class="insp-card">
        <div class="insp-card-title">
          🛡️ SELinux &amp; Persistência
          <span class="status-tag ${sim.selinuxMode === 'Enforcing' ? 'ok' : 'crit'}">${sim.selinuxMode}</span>
        </div>
        <div class="kv-grid">
          <div class="kv-box"><div class="kv-label">Tuned Profile</div><div class="kv-num" style="font-size:11.5px;color:var(--sky)">${esc(sim.tunedProfile)}</div></div>
          <div class="kv-box"><div class="kv-label">Reboots Testados</div><div class="kv-num" style="color:var(--amber)">${sim.flags.rebootCount}x</div></div>
        </div>
      </div>
    `;
  }

  function renderStorage(sim) {
    const swaps = sim.getActiveSwaps();
    const disksHtml = sim.disks.map((d) => {
      const parts = d.parts.length
        ? d.parts.map((p) => `<div class="svc-row"><span>├─ ${esc(p.name)} (${esc(p.size)})</span><span class="status-tag ${p.swapActive || p.mount ? 'ok' : 'info'}">${p.swapActive ? 'SWAP ON' : p.fs || p.type}</span></div>`).join('')
        : '<div style="font-size:11px;color:var(--text-muted);padding:4px 6px;">(sem partições — use fdisk + partprobe)</div>';
      return `<div style="margin-bottom:8px;"><div style="font-family:var(--font-mono);font-size:11.5px;font-weight:700;color:var(--sky);margin-bottom:4px;">💽 ${esc(d.name)} · ${esc(d.size)} [${esc(d.table)}]</div>${parts}</div>`;
    }).join('');

    const vgEntries = Object.entries(sim.vgs);
    const lvEntries = Object.entries(sim.lvs);
    const lvmHtml = vgEntries.length || lvEntries.length
      ? vgEntries.map(([name, vg]) => `<div class="svc-row"><span>VG <strong>${esc(name)}</strong> (PE ${vg.peSize}M)</span><span class="status-tag info">Free ${vg.freeMB}M</span></div>`).join('') +
        lvEntries.map(([path, lv]) => {
          if (lv.isSnapshot) {
            return `<div style="margin-top:6px;">${gauge(`📸 SNAP ${lv.name} → ${lv.origin}`, `${lv.dataPct}% COW`, lv.dataPct, lv.dataPct >= 80 ? 'crit' : 'warn')}</div>`;
          }
          return `<div class="svc-row" style="margin-top:4px;"><span>LV ${esc(lv.name)} (${lv.sizeMB}M / FS ${lv.fsSizeMB}M)</span><span class="status-tag ${lv.mounted ? 'ok' : 'warn'}">${lv.mounted ? lv.mount : 'unmounted'}</span></div>`;
        }).join('')
      : '<div style="font-size:11.5px;color:var(--text-muted);">Nenhum VG/LV criado ainda.</div>';

    const fstabLines = (sim.files['/etc/fstab'] || '')
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
      .map((l) => {
        const usesUuid = l.startsWith('UUID=');
        return `<div class="fstab-line"><span>${esc(l)}</span><span class="status-tag ${usesUuid ? 'ok' : 'warn'}">${usesUuid ? 'UUID ✓' : 'DEV ⚠️'}</span></div>`;
      }).join('');

    return `
      <div class="insp-card">
        <div class="insp-card-title">💽 Discos &amp; Swaps Ativas <span class="status-tag ${swaps.length >= 2 ? 'ok' : 'info'}">${swaps.length} SWAP</span></div>
        ${disksHtml}
      </div>

      <div class="insp-card">
        <div class="insp-card-title">📦 LVM (PV / VG / LV / Snapshots)</div>
        ${lvmHtml}
      </div>

      <div class="insp-card">
        <div class="insp-card-title">📄 Auditoria /etc/fstab (Persistência)</div>
        ${fstabLines || '<div style="font-size:11px;color:var(--text-muted)">Vazio</div>'}
      </div>

      <div class="insp-card">
        <div class="insp-card-title">🌐 AutoFS / NFS <span class="status-tag ${sim.flags.autofsMounted ? 'ok' : 'info'}">${sim.flags.autofsMounted ? 'MONTADO' : 'AGUARDANDO'}</span></div>
        <div style="font-size:11.5px;color:var(--text-secondary);">Ponto: <code>/rhome/remoteuser18</code> → <code>${sim.flags.autofsMounted ? 'montado sob demanda (rw,sync)' : 'acione com cd /rhome/remoteuser18'}</code></div>
      </div>
    `;
  }

  function renderServices(sim) {
    const svcs = Object.entries(sim.services).map(([name, st]) => `
      <div class="svc-row">
        <span>${esc(name)}</span>
        <div class="svc-badges">
          <span class="status-tag ${st.active ? 'ok' : 'crit'}">${st.active ? 'ACTIVE' : 'DEAD'}</span>
          <span class="status-tag ${st.enabled ? 'info' : 'warn'}">${st.enabled ? 'ENABLED' : 'DISABLED'}</span>
        </div>
      </div>`).join('');

    const timers = Object.entries(sim.timers).length
      ? Object.entries(sim.timers).map(([t, st]) => `
          <div class="svc-row">
            <span>⏱️ ${esc(t)}</span>
            <div class="svc-badges">
              <span class="status-tag ${st.active ? 'ok' : 'crit'}">${st.active ? 'ACTIVE' : 'OFF'}</span>
              <span class="status-tag ${st.enabled ? 'info' : 'warn'}">${st.enabled ? 'ENABLED' : 'NO'}</span>
            </div>
          </div>`).join('')
      : '<div style="font-size:11.5px;color:var(--text-muted);">Nenhum timer customizado ativo.</div>';

    const cronRoot = sim.crontabs.root || '';
    const cronJohn = sim.crontabs.john || '';
    const hasFlock = cronRoot.includes('flock -n');

    return `
      <div class="insp-card">
        <div class="insp-card-title">⚙️ Systemd Services (Active × Enabled)</div>
        ${svcs}
      </div>

      <div class="insp-card">
        <div class="insp-card-title">⏱️ Systemd Timers (Foco RHCSA V10)</div>
        ${timers}
      </div>

      <div class="insp-card">
        <div class="insp-card-title">🛡️ SELinux &amp; Firewalld</div>
        <div class="svc-row"><span>SELinux Mode</span><span class="status-tag ${sim.selinuxMode === 'Enforcing' ? 'ok' : 'crit'}">${sim.selinuxMode}</span></div>
        <div class="svc-row"><span>http_port_t</span><span class="status-tag info">${sim.selinuxHttpPorts.join(', ')}</span></div>
        <div class="svc-row"><span>Firewall Ports</span><span class="status-tag ${sim.flags.fwReloaded ? 'ok' : 'warn'}">${sim.firewallPorts.join(', ')}</span></div>
        <div class="svc-row"><span>/var/www/html</span><span class="status-tag ${sim.htmlContextBroken ? 'crit' : 'ok'}">${sim.htmlContextBroken ? 'CONTEXTO QUEBRADO' : 'httpd_sys_content_t'}</span></div>
      </div>

      <div class="insp-card">
        <div class="insp-card-title">🧵 Cron, Background &amp; tmux</div>
        <div class="svc-row"><span>Cron flock lock</span><span class="status-tag ${hasFlock ? 'ok' : 'warn'}">${hasFlock ? 'BLINDADO' : 'SEM LOCK'}</span></div>
        <div class="svc-row"><span>nohup jobs</span><span class="status-tag info">${sim.bgJobs.length} rodando</span></div>
        <div class="svc-row"><span>Sessões tmux</span><span class="status-tag info">${sim.tmuxSessions.join(', ') || 'nenhuma'}</span></div>
        ${cronJohn ? `<div class="code-preview" style="margin-top:6px;"># crontab john\n${esc(cronJohn)}</div>` : ''}
      </div>
    `;
  }

  function renderSystem(sim) {
    const usersHtml = Object.entries(sim.users).map(([u, d]) => `
      <div class="svc-row">
        <span>${u === sim.currentUser ? '▶ ' : ''}${esc(u)} <small style="color:var(--text-muted)">(${d.uid})</small></span>
        <span class="status-tag ${d.shell === '/sbin/nologin' ? 'warn' : 'info'}">${esc(d.shell.replace('/sbin/', '').replace('/bin/', ''))}</span>
      </div>`).join('');

    const isExam04 = Boolean(sim.lesson && sim.lesson.track === 'exam04');
    const fileKeys = Object.keys(sim.files)
      .filter((k) => !k.includes('/usr/share/dict') && !k.startsWith('/proc/'))
      .sort((a, b) => {
        if (!isExam04) return 0;
        const score = (p) => p.includes('/reports/') || /\/r[1-4]\.txt$/.test(p) ? 0 : p.startsWith('/home/aluno/') ? 1 : 2;
        return score(a) - score(b);
      });
    if (!sim.files[previewPath] && fileKeys.length) previewPath = fileKeys[0];
    if (isExam04 && !previewPath.startsWith('/home/aluno/') && fileKeys.length && fileKeys[0].startsWith('/home/aluno/')) {
      previewPath = fileKeys[0];
    }

    const filesBtns = fileKeys.slice(0, 10).map((f) => `
      <button class="file-btn" data-preview="${esc(f)}">
        <span>📄 ${esc(f)}</span>
        <span style="color:var(--text-muted)">ver</span>
      </button>`).join('');

    return `
      <div class="insp-card">
        <div class="insp-card-title">🎩 Red Hat Enterprise Linux 10 · Rede &amp; DNF</div>
        <div class="svc-row"><span>Distro / Kernel</span><span class="status-tag crit" style="background:rgba(238,0,0,0.2);color:#fda4af;">RHEL 10.0 · 6.12</span></div>
        <div class="svc-row"><span>Hostname</span><span class="status-tag info">${esc(sim.host)}</span></div>
        <div class="svc-row"><span>IPv4 (${sim.network.method})</span><span class="status-tag ok">${esc(sim.network.ip)}</span></div>
        <div class="svc-row"><span>Repos BaseOS+AppStream</span><span class="status-tag ${sim.reposReady ? 'ok' : 'warn'}">${sim.reposReady ? 'PRONTOS' : 'PENDENTE'}</span></div>
      </div>

      <div class="insp-card">
        <div class="insp-card-title">👥 Usuários &amp; Flatpak (--user)</div>
        ${usersHtml}
        <div class="svc-row" style="margin-top:6px;">
          <span>📦 Flatpak --user</span>
          <span class="status-tag ${sim.flatpak.userApps.length ? 'ok' : 'info'}">${sim.flatpak.userApps.join(', ') || 'nenhum'}</span>
        </div>
      </div>

      <div class="insp-card">
        <div class="insp-card-title">📂 Arquivos de Config (Clique p/ inspecionar)</div>
        ${filesBtns}
        <div class="code-preview" style="margin-top:6px;"># ${esc(previewPath)}\n${esc(sim.files[previewPath] || '(vazio)')}</div>
      </div>
    `;
  }

  function render(sim) {
    const body = document.getElementById('inspector-body');
    if (!body) return;
    document.querySelectorAll('.insp-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === activeTab);
    });

    if (activeTab === 'monitor') body.innerHTML = renderMonitor(sim);
    else if (activeTab === 'storage') body.innerHTML = renderStorage(sim);
    else if (activeTab === 'services') body.innerHTML = renderServices(sim);
    else body.innerHTML = renderSystem(sim);

    body.querySelectorAll('[data-preview]').forEach((btn) => {
      btn.addEventListener('click', () => {
        previewPath = btn.dataset.preview;
        render(sim);
      });
    });
  }

  function setTab(tab, sim) {
    activeTab = tab;
    if (sim) render(sim);
  }

  window.PG2.InspectorUI = {
    render,
    setTab,
    getTab: () => activeTab,
  };
})();
