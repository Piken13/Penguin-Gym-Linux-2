/* =====================================================================
   TERMINAL UI — EMULADOR + AUTOCOMPLETE + VIM/NANO + GRUB + REBOOT
   ===================================================================== */
window.PG2 = window.PG2 || {};

(function () {
  const AUTOCOMPLETE_WORDS = [
    'lsblk', 'findmnt', 'xfs_growfs', 'fdisk', 'partprobe', 'mkswap', 'blkid', 'swapon', 'pvcreate', 'vgcreate',
    'lvcreate', 'lvresize', 'lvreduce', 'lvremove', 'lvconvert', 'pvs', 'vgs', 'lvs',
    'mkfs.ext4', 'mkfs.xfs', 'mount', 'umount', 'e2fsck', 'resize2fs', 'df', 'du',
    'lsof', 'truncate', 'nproc', 'uptime', 'vmstat', 'iostat', 'pidstat', 'free',
    'dmesg', 'journalctl', 'pkill', 'tuned-adm', 'chronyc', 'systemctl', 'reboot',
    'nohup', 'jobs', 'disown', 'tmux', 'crontab', 'flock', 'nice', 'ionice',
    'find', 'grep', 'tar', 'chmod', 'chgrp', 'chown', 'mkdir', 'touch', 'sed', 'cat',
    'jboss-cli.sh', 'jstack', 'jcmd', 'jstat', 'openssl', 'keytool', 'semanage',
    'restorecon', 'getenforce', 'firewall-cmd', 'curl', 'hostnamectl', 'nmcli', 'ip',
    'ping', 'dnf', 'rpm', 'uname', 'arch', 'lsmod', 'modprobe', 'lspci', 'lsusb', 'last', 'ldd',
    'lsattr', 'chattr', 'ln', 'stat', 'fuser', 'pstree', 'strace', 'kill', 'apropos', 'whatis',
    'tee', 'tac', 'rsync', 'at', 'atq', 'pwck', 'grpck', 'chsh', 'watch',
    'pwd', 'tree', 'file', 'which', 'whereis', 'locate', 'head', 'tail', 'dos2unix', 'iconv',
    'zip', 'unzip', 'dd', 'md5sum', 'sha256sum', 'groupmod', 'groupdel', 'usermod', 'userdel',
    'newgrp', 'alias', 'shutdown', 'ss', 'dig', 'nslookup', 'host', 'whois', 'ethtool', 'tcpdump',
    'wget', 'smbclient', 'ssh-copy-id', 'ssh', 'gpg', 'dmidecode', 'smartctl', 'date', 'cal', 'whoami',
    'groupadd', 'useradd', 'passwd', 'id', 'getent', 'su', 'visudo',
    'sudo', 'setfacl', 'getfacl', 'chage', 'ssh-keygen', 'flatpak', 'vim', 'nano', 'man',
    '/etc/redhat-release', '/etc/os-release', '/proc/cpuinfo', '/proc/meminfo', '/proc/mounts',
    '/proc/net/dev', '/proc/interrupts', '/proc/sys/net/ipv4/ip_forward', '/var/log/messages',
    '/etc/resolv.conf', '/var/log/audit_app.log', '/mnt/shared_tmp', '/root/rhel10.iso', '/mnt/iso',
    '/etc/fstab', '/etc/chrony.conf', '/etc/auto.master', '/etc/auto.rhome',
    '/etc/httpd/conf/httpd.conf', '/etc/yum.repos.d/exam.repo', '/etc/sudoers.d/sysmgrs',
    '/etc/systemd/system/log_capture.service', '/etc/systemd/system/log_capture.timer',
    '/etc/logrotate.d/jboss', '/usr/local/bin/log_capture', '/opt/jboss/standalone/log/server.log',
    '/opt/jboss/standalone/deployments/app-vendas.war.failed', '/opt/jboss/bin/jboss-cli.sh',
    '/dev/sdb', '/dev/sdb1', '/dev/sdc', '/dev/sdc1', '/dev/vg0/vo', '/dev/vg0/dados',
    '/dev/qagroup/qa', '/dev/vg_app/lv_jboss', '/dev/vg_app/snap_jboss', '/dev/vg_app/snap_prod',
    '/var/www/html/', '/rhome/remoteuser18', '/mnt/qa', '/mnt/shares',
  ];

  const FILE_TEMPLATES = {
    '/etc/yum.repos.d/exam.repo': `[BaseOS]\nname=BaseOS\nbaseurl=file:///mnt/BaseOS\ngpgcheck=0\nenabled=1\n\n[AppStream]\nname=AppStream\nbaseurl=file:///mnt/AppStream\ngpgcheck=0\nenabled=1\n`,
    '/etc/chrony.conf': `# pool 2.rhel.pool.ntp.org iburst\nserver classroom.example.com iburst\ndriftfile /var/lib/chrony/drift\nmakestep 1.0 3\nrtcsync\n`,
    '/etc/auto.rhome': `remoteuser18  -fstype=nfs,rw,sync  serverb.lab.example.com:/rhome/remoteuser18\n`,
    '/etc/systemd/system/log_capture.service': `[Unit]\nDescription=Capture /tmp file list\n\n[Service]\nType=oneshot\nExecStart=/usr/local/bin/log_capture\n`,
    '/etc/systemd/system/log_capture.timer': `[Unit]\nDescription=Run log_capture every 1 minute\n\n[Timer]\nOnBootSec=1min\nOnUnitActiveSec=1min\nUnit=log_capture.service\n\n[Install]\nWantedBy=timers.target\n`,
    '/etc/logrotate.d/jboss': `/opt/jboss/standalone/log/server.log {\n  daily\n  rotate 14\n  compress\n  missingok\n  notifempty\n  copytruncate\n}\n`,
    'crontab:root': `*/5 * * * * /usr/bin/flock -n /var/lock/etl.lock nice -n 19 ionice -c3 /opt/scripts/etl.sh >> /var/log/etl.log 2>&1\n`,
    'crontab:john': `30 12 * * * /bin/echo "hello world"\n`,
  };

  let history = [];
  let histIdx = -1;
  let activeEditorPath = null;
  let onCommandCallback = null;
  let simRef = null;

  function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function outEl() { return document.getElementById('terminal-output'); }
  function inEl() { return document.getElementById('term-input'); }

  function scrollBottom() {
    const el = outEl();
    if (el) el.scrollTop = el.scrollHeight;
  }

  function appendCallout(title, htmlText, isBoss = false) {
    const el = outEl();
    if (!el) return;
    const div = document.createElement('div');
    div.className = 'term-callout' + (isBoss ? ' boss' : '');
    div.innerHTML = `<strong>${esc(title)}</strong><br/>${htmlText}`;
    el.appendChild(div);
    scrollBottom();
  }

  function appendCommandEcho(promptStr, cmd) {
    const el = outEl();
    if (!el) return;
    const div = document.createElement('div');
    div.className = 'term-line';
    div.innerHTML = `<span class="term-prompt-echo">${esc(promptStr)}</span><span class="term-cmd-echo">${esc(cmd)}</span>`;
    el.appendChild(div);
    scrollBottom();
  }

  function appendOutput(text, tone = 'out') {
    if (!text) return;
    const el = outEl();
    if (!el) return;
    const div = document.createElement('div');
    div.className = `term-line term-out ${tone}`;
    div.textContent = text;
    el.appendChild(div);
    scrollBottom();
  }

  function clear() {
    const el = outEl();
    if (el) el.innerHTML = '';
  }

  function updatePrompt() {
    if (!simRef) return;
    const pEl = document.getElementById('term-prompt');
    const titleEl = document.getElementById('term-title');
    const prompt = simRef.getPrompt();
    if (pEl) {
      pEl.textContent = prompt;
      pEl.className = 'term-prompt' + (simRef.flags.inEmergencyShell ? ' rescue-prompt' : simRef.currentUser !== 'root' ? ' user-prompt' : '');
    }
    if (titleEl) {
      titleEl.textContent = `${simRef.currentUser}@${simRef.host}:${simRef.cwd} (RHEL 10 · SELinux ${simRef.selinuxMode})`;
    }
  }

  function handleTabComplete() {
    const inp = inEl();
    if (!inp) return;
    const val = inp.value;
    const parts = val.split(' ');
    const last = parts[parts.length - 1];
    if (!last) return;
    const matches = AUTOCOMPLETE_WORDS.filter((w) => w.startsWith(last));
    if (matches.length === 1) {
      parts[parts.length - 1] = matches[0] + (matches[0].startsWith('/') ? '' : ' ');
      inp.value = parts.join(' ');
    } else if (matches.length > 1) {
      appendOutput(matches.slice(0, 10).join('   '), 'muted');
    }
  }

  let vimFrozen = false;

  /* ---- Interactive Editor Modal (VIM / NANO / CRONTAB) ---- */
  function openEditor(editorName, filepath) {
    activeEditorPath = filepath;
    vimFrozen = false;
    const modal = document.getElementById('editor-modal');
    const badge = document.getElementById('editor-mode-badge');
    const fp = document.getElementById('editor-filepath');
    const ta = document.getElementById('editor-textarea');
    const cmdIn = document.getElementById('vim-cmd-input');
    const statusEl = document.getElementById('editor-status');

    badge.textContent = editorName;
    fp.textContent = filepath;
    let initial = '';
    if (filepath.startsWith('crontab:')) {
      const u = filepath.split(':')[1];
      initial = simRef.crontabs[u] || '';
    } else {
      initial = simRef.files[filepath] || '';
    }
    ta.value = initial;
    cmdIn.value = '';
    if (statusEl) {
      statusEl.style.color = '';
      statusEl.textContent = '-- INSERT --  (Esc → digite :wq e Enter para salvar · :q! para abortar)';
    }
    modal.classList.remove('hidden');
    ta.focus();
  }

  function saveEditor() {
    if (!activeEditorPath || !simRef) return;
    const ta = document.getElementById('editor-textarea');
    const msg = simRef.saveEditorContent(activeEditorPath, ta.value);
    document.getElementById('editor-modal').classList.add('hidden');
    appendOutput(msg, 'ok');
    activeEditorPath = null;
    if (onCommandCallback) onCommandCallback('__editor_saved__');
    inEl()?.focus();
  }

  function closeEditor() {
    document.getElementById('editor-modal').classList.add('hidden');
    appendOutput('Editor fechado sem salvar (:q!).', 'muted');
    activeEditorPath = null;
    inEl()?.focus();
  }

  /* ---- Interactive GRUB Modal (Q15) ---- */
  function openGrubModal() {
    const modal = document.getElementById('grub-modal');
    document.getElementById('grub-screen-menu').classList.remove('hidden');
    document.getElementById('grub-screen-edit').classList.add('hidden');
    document.getElementById('grub-linux-line').value =
      'linux ($root)/vmlinuz-6.12.0-55.el10.x86_64 root=/dev/mapper/rhel-root ro crashkernel=1G-4G:192M rhgb quiet';
    modal.classList.remove('hidden');
  }

  /* ---- Animated Reboot Overlay ---- */
  function runRebootAnimation(onAfterReboot) {
    if (!simRef) return;
    if (simRef.grubChallenge && !simRef.flags.grubCompleted) {
      openGrubModal();
      return;
    }
    if (window.PG2.SoundFX) window.PG2.SoundFX.reboot();
    const overlay = document.getElementById('reboot-overlay');
    const logEl = document.getElementById('reboot-log');
    const titleEl = document.getElementById('reboot-title');
    const res = simRef.simulateReboot();

    overlay.classList.remove('hidden');
    titleEl.textContent = `Reiniciando ${simRef.host} (Testando Persistência RHEL 10)...`;
    logEl.textContent = '';

    let i = 0;
    const iv = setInterval(() => {
      if (i < res.logs.length) {
        logEl.textContent += res.logs[i] + '\n';
        logEl.scrollTop = logEl.scrollHeight;
        i += 1;
      } else {
        clearInterval(iv);
        setTimeout(() => {
          overlay.classList.add('hidden');
          appendOutput('--- ⚡ REBOOT CONCLUÍDO ---\n' + res.logs.slice(-4).join('\n'), res.ok ? 'ok' : 'warn');
          updatePrompt();
          if (res.ok && window.PG2.State) {
            window.PG2.State.get().rebootsSurvived += 1;
            window.PG2.State.evaluateBadges();
          }
          if (onAfterReboot) onAfterReboot(res);
          inEl()?.focus();
        }, 420);
      }
    }, 90);
  }

  function executeCommand(rawCmd) {
    if (!simRef) return;
    const cmd = rawCmd.trim();
    if (!cmd) return;
    history.unshift(cmd);
    histIdx = -1;

    const promptStr = simRef.getPrompt();
    appendCommandEcho(promptStr, cmd);
    if (window.PG2.SoundFX) window.PG2.SoundFX.keyTick();

    const res = simRef.run(cmd);
    if (res.action === 'open-editor') {
      openEditor(res.editor, res.filepath);
      return;
    }
    if (res.action === 'open-grub') {
      openGrubModal();
      return;
    }
    if (res.action === 'reboot') {
      runRebootAnimation(() => {
        if (onCommandCallback) onCommandCallback('reboot');
      });
      return;
    }

    appendOutput(res.out, res.tone || 'out');
    updatePrompt();
    if (onCommandCallback) onCommandCallback(cmd);
  }

  function init(sim, onCmd) {
    simRef = sim;
    onCommandCallback = onCmd;

    const inp = inEl();
    if (inp) {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          const val = inp.value;
          inp.value = '';
          executeCommand(val);
        } else if (e.key === 'Tab') {
          e.preventDefault();
          handleTabComplete();
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (history.length && histIdx < history.length - 1) {
            histIdx += 1;
            inp.value = history[histIdx];
          }
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (histIdx > 0) {
            histIdx -= 1;
            inp.value = history[histIdx];
          } else {
            histIdx = -1;
            inp.value = '';
          }
        } else if (e.ctrlKey && e.key.toLowerCase() === 'l') {
          e.preventDefault();
          clear();
        } else if (e.ctrlKey && e.key.toLowerCase() === 'c') {
          e.preventDefault();
          appendCommandEcho(simRef.getPrompt(), inp.value + '^C');
          inp.value = '';
        }
      });
    }

    document.getElementById('btn-tab-complete')?.addEventListener('click', handleTabComplete);
    document.getElementById('btn-enter-run')?.addEventListener('click', () => {
      const val = inp.value;
      inp.value = '';
      executeCommand(val);
      inp.focus();
    });
    document.getElementById('btn-term-clear')?.addEventListener('click', () => { clear(); inp?.focus(); });
    document.getElementById('btn-term-help')?.addEventListener('click', () => executeCommand('help'));
    document.getElementById('btn-reboot-vm')?.addEventListener('click', () => executeCommand('reboot'));

    // Editor Modal events
    document.getElementById('btn-editor-save')?.addEventListener('click', saveEditor);
    document.getElementById('btn-editor-cancel')?.addEventListener('click', closeEditor);
    document.getElementById('btn-editor-template')?.addEventListener('click', () => {
      const ta = document.getElementById('editor-textarea');
      const tpl = FILE_TEMPLATES[activeEditorPath];
      if (tpl) {
        ta.value = tpl;
      } else if (activeEditorPath === '/etc/fstab' && simRef) {
        const lid = simRef.lesson?.id || '';
        const extra = lid === 'M43'
          ? '\nUUID=swap-vdb2-0055  none  swap  defaults  0 0\n'
          : lid === 'M42'
          ? '\nUUID=gpt-1-xfs  /mnt/dados  xfs  defaults  0 0\n'
          : '\n/dev/qavg/qalv  /mnt/qa  ext4  defaults  0 0\n';
        ta.value = ta.value.trimEnd() + extra;
      }
      ta.focus();
    });
    document.getElementById('editor-textarea')?.addEventListener('keydown', (e) => {
      const statusEl = document.getElementById('editor-status');
      const cmdIn = document.getElementById('vim-cmd-input');

      if (e.ctrlKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        vimFrozen = true;
        if (window.PG2.SoundFX) window.PG2.SoundFX.error();
        if (window.PG2.State && window.PG2.State.recordError) {
          window.PG2.State.recordError(
            'vim-ctrl-s',
            'Sintaxe',
            'Pressionou Ctrl+S tentando salvar no Vim (no Linux isso trava o terminal com XOFF!)',
            'No Vim real, Ctrl+S congela o terminal (Ctrl+Q destrava). Para salvar e sair use sempre Esc → :wq + Enter.'
          );
        }
        if (statusEl) {
          statusEl.style.color = '#fca5a5';
          statusEl.textContent = '⚠️ XOFF! Ctrl+S NÃO salva no Vim (congela o terminal real!). Aperte Ctrl+Q para destravar e use Esc → :wq!';
        }
        return;
      }

      if (e.ctrlKey && e.key.toLowerCase() === 'q' && vimFrozen) {
        e.preventDefault();
        vimFrozen = false;
        if (statusEl) {
          statusEl.style.color = '#86efac';
          statusEl.textContent = '✅ Terminal destravado com Ctrl+Q (XON)! Agora pressione Esc e digite :wq + Enter.';
        }
        return;
      }

      if (vimFrozen) {
        e.preventDefault();
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        if (statusEl) {
          statusEl.style.color = '#93c5fd';
          statusEl.textContent = '-- NORMAL --  Digite :wq (salvar e sair), :x ou :q! (abortar) e pressione Enter';
        }
        if (cmdIn) {
          cmdIn.value = ':';
          cmdIn.focus();
          cmdIn.setSelectionRange(1, 1);
        }
      }
    });
    document.getElementById('vim-cmd-input')?.addEventListener('keydown', (e) => {
      const statusEl = document.getElementById('editor-status');
      const ta = document.getElementById('editor-textarea');
      if (e.key === 'Escape') {
        e.preventDefault();
        e.target.value = '';
        if (statusEl) {
          statusEl.style.color = '';
          statusEl.textContent = '-- INSERT --  (Esc → digite :wq e Enter para salvar · :q! para abortar)';
        }
        ta?.focus();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = e.target.value.trim();
        if (v === ':wq' || v === ':wq!' || v === ':x') {
          saveEditor();
        } else if (v === ':w') {
          if (activeEditorPath && simRef) {
            simRef.saveEditorContent(activeEditorPath, ta.value);
            e.target.value = '';
            if (statusEl) {
              statusEl.style.color = '#86efac';
              statusEl.textContent = `"${activeEditorPath}" gravado (:w). Digite :q para sair ou Esc para continuar editando.`;
            }
          }
        } else if (v === ':q!' || v === ':q') {
          closeEditor();
        } else {
          if (window.PG2.SoundFX) window.PG2.SoundFX.error();
          if (statusEl) {
            statusEl.style.color = '#fca5a5';
            statusEl.textContent = `E492: Not an editor command: ${v}  (use :wq, :x, :w ou :q!)`;
          }
        }
      }
    });

    // GRUB Modal events
    document.getElementById('btn-grub-edit')?.addEventListener('click', () => {
      document.getElementById('grub-screen-menu').classList.add('hidden');
      document.getElementById('grub-screen-edit').classList.remove('hidden');
      const inpGrub = document.getElementById('grub-linux-line');
      inpGrub.focus();
      inpGrub.setSelectionRange(inpGrub.value.length, inpGrub.value.length);
    });
    document.getElementById('btn-grub-back')?.addEventListener('click', () => {
      document.getElementById('grub-screen-edit').classList.add('hidden');
      document.getElementById('grub-screen-menu').classList.remove('hidden');
    });
    document.getElementById('btn-grub-cancel')?.addEventListener('click', () => {
      document.getElementById('grub-modal').classList.add('hidden');
    });
    document.getElementById('btn-grub-boot')?.addEventListener('click', () => {
      const line = document.getElementById('grub-linux-line').value;
      const r = simRef.enterEmergencyFromGrub(line);
      if (!r.ok) {
        if (window.PG2.SoundFX) window.PG2.SoundFX.error();
        if (window.PG2.showToast) window.PG2.showToast('⚠️', 'Parâmetro GRUB inválido', r.msg, 'warn');
        return;
      }
      document.getElementById('grub-modal').classList.add('hidden');
      if (window.PG2.SoundFX) window.PG2.SoundFX.reboot();
      appendOutput(r.output, 'ok');
      updatePrompt();
      if (onCommandCallback) onCommandCallback('__grub_entered__');
      inEl()?.focus();
    });

    // Click terminal body focuses input
    outEl()?.addEventListener('click', () => {
      if (window.getSelection().toString().length === 0) inp?.focus();
    });
  }

  window.PG2.TerminalUI = {
    init,
    clear,
    appendCallout,
    appendOutput,
    executeCommand,
    updatePrompt,
    runRebootAnimation,
  };
})();
