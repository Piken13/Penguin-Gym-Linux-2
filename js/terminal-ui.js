/* =====================================================================
   TERMINAL UI — MOTOR v1 EXTRAÍDO & ADAPTADO P/ RHEL 10 (RHCSA V10)
   Inline prompt, Readline (Ctrl+R/L/C/U/K/W/A/E/S/Q), Tab LCP + chips,
   ANSI renderer, overlays in-terminal: GNU nano, less/more, Vim real
   ===================================================================== */
window.PG2 = window.PG2 || {};

(function () {
  const BASE_COMMANDS = [
    'alias', 'apropos', 'at', 'atq', 'awk',
    'base64', 'basename', 'bash', 'bc', 'bg', 'blkid',
    'cal', 'cat', 'cd', 'chage', 'chattr', 'chgrp', 'chmod', 'chown', 'chronyc', 'chsh', 'cksum', 'clear', 'column', 'cowsay', 'cp', 'crontab', 'curl', 'cut',
    'date', 'dd', 'df', 'diff', 'dig', 'dirname', 'dirs', 'disown', 'dmesg', 'dmidecode', 'dnf', 'dos2unix', 'du',
    'e2fsck', 'echo', 'env', 'ethtool', 'exit', 'export', 'expr',
    'false', 'fdisk', 'fg', 'file', 'find', 'findmnt', 'firewall-cmd', 'flatpak', 'flock', 'for', 'free', 'fuser',
    'getenforce', 'getent', 'getfacl', 'getsebool', 'gpg', 'grep', 'groupadd', 'groupdel', 'groupmod', 'groups', 'grpck', 'gunzip', 'gzip',
    'head', 'help', 'history', 'host', 'hostname', 'hostnamectl', 'htop',
    'iconv', 'id', 'if', 'info', 'ionice', 'iostat', 'ip',
    'jboss-cli.sh', 'jcmd', 'jobs', 'journalctl', 'jq', 'jstack', 'jstat',
    'keytool', 'kill', 'killall',
    'last', 'ldd', 'less', 'let', 'ln', 'locate', 'logger', 'ls', 'lsattr', 'lsblk', 'lscpu', 'lsmod', 'lsof', 'lspci', 'lsusb', 'lvconvert', 'lvcreate', 'lvreduce', 'lvremove', 'lvresize', 'lvs',
    'man', 'md5sum', 'mkdir', 'mkfs.ext4', 'mkfs.xfs', 'mkswap', 'modprobe', 'more', 'mount', 'mv',
    'nano', 'nc', 'neofetch', 'newgrp', 'nice', 'nl', 'nmap', 'nmcli', 'nohup', 'nproc', 'nslookup',
    'openssl',
    'partprobe', 'passwd', 'paste', 'pgrep', 'pidstat', 'ping', 'pkill', 'popd', 'printenv', 'printf', 'ps', 'pstree', 'pushd', 'pvcreate', 'pvs', 'pwck', 'pwd',
    'readlink', 'realpath', 'reboot', 'renice', 'resize2fs', 'restorecon', 'rev', 'rm', 'rmdir', 'rpm', 'rsync',
    'scp', 'sed', 'semanage', 'seq', 'set', 'setenforce', 'setfacl', 'setsebool', 'sh', 'sha256sum', 'shutdown', 'sleep', 'smartctl', 'smbclient', 'sort', 'source', 'ss', 'ssh', 'ssh-copy-id', 'ssh-keygen', 'stat', 'strace', 'su', 'sudo', 'swapon', 'sysctl', 'systemctl',
    'tac', 'tail', 'tar', 'tcpdump', 'tee', 'test', 'tmux', 'top', 'touch', 'tr', 'traceroute', 'tree', 'true', 'truncate', 'tuned-adm', 'type',
    'umask', 'umount', 'unalias', 'uname', 'uniq', 'unix2dos', 'unset', 'until', 'unzip', 'updatedb', 'uptime', 'useradd', 'userdel', 'usermod',
    'vgcreate', 'vgs', 'vi', 'vim', 'visudo', 'vmstat',
    'w', 'watch', 'wc', 'wget', 'whatis', 'whereis', 'which', 'while', 'who', 'whoami', 'whois',
    'xargs', 'xfs_growfs', 'yum', 'zcat', 'zip',
  ];

  const RHEL_PATHS = [
    '/etc/redhat-release', '/etc/os-release', '/etc/hosts', '/etc/fstab', '/etc/shells',
    '/etc/selinux/config', '/etc/systemd/journald.conf', '/etc/chrony.conf',
    '/etc/auto.master', '/etc/auto.rhome', '/etc/cron.deny', '/etc/resolv.conf',
    '/etc/httpd/conf/httpd.conf', '/etc/yum.repos.d/exam.repo', '/etc/sudoers.d/sysmgrs',
    '/etc/systemd/system/log_capture.service', '/etc/systemd/system/log_capture.timer',
    '/etc/logrotate.d/jboss', '/usr/local/bin/log_capture',
    '/var/log/messages', '/var/log/audit_app.log', '/var/www/html/',
    '/opt/jboss/standalone/log/server.log',
    '/opt/jboss/standalone/deployments/app-vendas.war.failed',
    '/opt/jboss/bin/jboss-cli.sh',
    '/proc/cpuinfo', '/proc/meminfo', '/proc/mounts', '/proc/net/dev',
    '/proc/interrupts', '/proc/sys/net/ipv4/ip_forward',
    '/dev/sdb', '/dev/sdb1', '/dev/sdc', '/dev/sdc1', '/dev/vg0/vo', '/dev/vg0/dados',
    '/dev/qagroup/qa', '/dev/vg_app/lv_jboss', '/dev/vg_app/snap_jboss', '/dev/vg_app/snap_prod',
    '/mnt/shared_tmp', '/mnt/iso', '/mnt/qa', '/mnt/shares', '/root/rhel10.iso', '/rhome/remoteuser18',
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

  let simRef = null;
  let onCommandCallback = null;
  let onNextRequested = null;

  let history = [];
  let historyIndex = -1;
  let tabPressCount = 0;
  let lastTabInput = '';

  let isReverseSearch = false;
  let reverseSearchQuery = '';
  let reverseSearchMatch = '';
  let reverseSearchIndex = -1;
  let preSearchInput = '';

  let shellFrozen = false;
  let _suppressEnterInsert = false;
  let _suppressEnterTimer = null;
  let _suppressNextChar = null;
  let _suppressCharTimer = null;

  let _nanoKeyCleanup = null;
  let _vimKeyCleanup = null;
  let _lessKeyCleanup = null;

  function areaEl() { return document.getElementById('terminalArea'); }
  function scrollerEl() { return document.getElementById('terminal'); }
  function outEl() { return document.getElementById('terminal-output'); }
  function inEl() { return document.getElementById('term-input'); }
  function promptEl() { return document.getElementById('term-prompt'); }
  function titleEl() { return document.getElementById('term-title'); }
  function chipsEl() { return document.getElementById('terminalCompletionChips'); }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function formatAnsi(text) {
    if (!text) return '';
    const colorMap = {
      '30': 'ansi-black', '31': 'ansi-red', '32': 'ansi-green', '33': 'ansi-yellow',
      '34': 'ansi-blue', '35': 'ansi-magenta', '36': 'ansi-cyan', '37': 'ansi-white',
      '90': 'ansi-bright-black', '91': 'ansi-red', '92': 'ansi-green', '93': 'ansi-yellow',
      '94': 'ansi-blue', '95': 'ansi-magenta', '96': 'ansi-cyan', '97': 'ansi-white',
    };
    const regex = /\x1b\[([0-9;]*)m/g;
    let result = '';
    let lastIndex = 0;
    let currentColorClass = null;
    let isBold = false;
    let match;

    const wrap = (chunk) => {
      const escaped = escapeHtml(chunk);
      if (currentColorClass) {
        return `<span class="${currentColorClass}${isBold ? ' ansi-bold' : ''}">${escaped}</span>`;
      }
      if (isBold) return `<span class="ansi-bold">${escaped}</span>`;
      return escaped;
    };

    while ((match = regex.exec(text)) !== null) {
      const chunk = text.slice(lastIndex, match.index);
      if (chunk) result += wrap(chunk);
      const codes = match[1] ? match[1].split(';') : ['0'];
      for (const code of codes) {
        if (code === '0' || code === '') {
          currentColorClass = null;
          isBold = false;
        } else if (code === '1') {
          isBold = true;
        } else if (colorMap[code]) {
          currentColorClass = colorMap[code];
        }
      }
      lastIndex = regex.lastIndex;
    }

    const remaining = text.slice(lastIndex);
    if (remaining) result += wrap(remaining);
    result = result.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '').replace(/\x1b/g, '');
    return result.replace(/\n/g, '<br>');
  }

  function hasActiveOverlay() {
    return !!(
      document.getElementById('nanoEditorOverlay') ||
      document.getElementById('vimEditorOverlay') ||
      document.getElementById('lessPagerOverlay')
    );
  }

  function focusInput() {
    if (hasActiveOverlay()) return;
    const inp = inEl();
    if (inp) inp.focus();
  }

  function scrollToBottom() {
    const sc = scrollerEl();
    if (sc) sc.scrollTop = sc.scrollHeight;
  }

  function suppressEnterOnce() {
    _suppressEnterInsert = true;
    if (_suppressEnterTimer) clearTimeout(_suppressEnterTimer);
    _suppressEnterTimer = setTimeout(() => {
      _suppressEnterInsert = false;
      _suppressEnterTimer = null;
    }, 120);
  }

  function clearSuppressedEnter() {
    _suppressEnterInsert = false;
    if (_suppressEnterTimer) {
      clearTimeout(_suppressEnterTimer);
      _suppressEnterTimer = null;
    }
  }

  function suppressCharOnce(ch) {
    _suppressNextChar = (ch || '').toLowerCase() || null;
    if (_suppressCharTimer) clearTimeout(_suppressCharTimer);
    _suppressCharTimer = setTimeout(() => {
      _suppressNextChar = null;
      _suppressCharTimer = null;
    }, 120);
  }

  function clearSuppressedChar() {
    _suppressNextChar = null;
    if (_suppressCharTimer) {
      clearTimeout(_suppressCharTimer);
      _suppressCharTimer = null;
    }
  }

  function resizeInput() {
    const el = inEl();
    if (!el || el.tagName !== 'TEXTAREA') return;
    el.style.height = 'auto';
    if (!el.value || !el.value.includes('\n')) {
      el.style.overflowY = 'hidden';
      el.style.height = '';
      return;
    }
    const maxH = 180;
    const nextH = Math.min(el.scrollHeight, maxH);
    el.style.height = nextH + 'px';
    el.style.overflowY = el.scrollHeight > maxH ? 'auto' : 'hidden';
  }

  function writeLine(htmlContent, className = '') {
    const el = outEl();
    if (!el) return;
    const div = document.createElement('div');
    if (className) div.className = className;
    div.innerHTML = htmlContent;
    el.appendChild(div);
  }

  function appendCallout(title, htmlText, isBoss = false) {
    const el = outEl();
    if (!el) return;
    const div = document.createElement('div');
    div.className = 'term-callout' + (isBoss ? ' boss' : '');
    div.innerHTML = `<strong>${escapeHtml(title)}</strong><br/>${htmlText}`;
    el.appendChild(div);
    scrollToBottom();
  }

  function appendCommandEcho(promptStr, cmd) {
    const renderedCmd = escapeHtml(cmd).replace(/\n/g, '<br>');
    writeLine(`<span class="output-prompt">${escapeHtml(promptStr)}</span><span class="output-cmd">${renderedCmd}</span>`, 'term-line');
    scrollToBottom();
  }

  function appendOutput(text, tone = 'out', rawAnsi = false) {
    if (!text) return;
    const el = outEl();
    if (!el) return;
    const div = document.createElement('div');
    div.className = `term-line term-out ${tone}`;
    if (rawAnsi || text.includes('\x1b[')) {
      div.innerHTML = formatAnsi(text);
    } else {
      div.textContent = text;
    }
    el.appendChild(div);
    scrollToBottom();
  }

  function clear() {
    const el = outEl();
    if (el) el.innerHTML = '';
    scrollToBottom();
  }

  function triggerSuccessPulse() {
    const area = areaEl();
    if (!area) return;
    area.classList.remove('success-pulse');
    void area.offsetWidth;
    area.classList.add('success-pulse');
    setTimeout(() => area.classList.remove('success-pulse'), 900);
  }

  function updatePrompt() {
    const pEl = promptEl();
    const tEl = titleEl();
    if (isReverseSearch) {
      if (pEl) {
        pEl.textContent = `(reverse-i-search)\`${reverseSearchQuery}': `;
        pEl.className = 'term-prompt search-prompt';
      }
      return;
    }
    if (!simRef) return;
    const prompt = simRef.getPrompt();
    if (pEl) {
      pEl.textContent = prompt;
      pEl.className = 'term-prompt' + (simRef.flags.inEmergencyShell ? ' rescue-prompt' : simRef.currentUser !== 'root' ? ' user-prompt' : '');
    }
    if (tEl) {
      tEl.textContent = `${simRef.currentUser}@${simRef.host}:${simRef.cwd} (RHEL 10 · SELinux ${simRef.selinuxMode})`;
    }
  }

  function setOnNextRequested(fn) {
    onNextRequested = typeof fn === 'function' ? fn : null;
  }

  function resetInteractiveState() {
    if (_nanoKeyCleanup) { _nanoKeyCleanup(); _nanoKeyCleanup = null; }
    if (_vimKeyCleanup) { _vimKeyCleanup(); _vimKeyCleanup = null; }
    if (_lessKeyCleanup) { _lessKeyCleanup(); _lessKeyCleanup = null; }
    document.getElementById('nanoEditorOverlay')?.remove();
    document.getElementById('vimEditorOverlay')?.remove();
    document.getElementById('lessPagerOverlay')?.remove();
    isReverseSearch = false;
    reverseSearchQuery = '';
    reverseSearchMatch = '';
    reverseSearchIndex = -1;
    shellFrozen = false;
    hideChips();
    updatePrompt();
  }

  /* ---- Completion Chips & Bash LCP Autocomplete (Adapted from v1) ---- */
  function getLongestCommonPrefix(list) {
    if (!list || list.length === 0) return '';
    let prefix = list[0];
    for (let i = 1; i < list.length; i++) {
      while (!list[i].startsWith(prefix)) {
        prefix = prefix.slice(0, -1);
        if (!prefix) return '';
      }
    }
    return prefix;
  }

  function parseCompletionContext(val) {
    let lastSepEnd = 0;
    let inQ = null;
    for (let i = 0; i < val.length; i++) {
      const ch = val[i];
      if (ch === '\\' && i + 1 < val.length && inQ !== "'") { i++; continue; }
      if (ch === "'" || ch === '"') {
        inQ = inQ === ch ? null : (inQ || ch);
      } else if (!inQ) {
        if ((ch === '&' && val[i + 1] === '&') || (ch === '|' && val[i + 1] === '|')) {
          lastSepEnd = i + 2;
          i++;
        } else if (ch === ';' || ch === '|' || ch === '\n') {
          lastSepEnd = i + 1;
        }
      }
    }
    const linePrefix = val.slice(0, lastSepEnd);
    const rawSeg = val.slice(lastSepEnd);
    const leadMatch = rawSeg.match(/^(\s*)/);
    const segPrefix = linePrefix + (leadMatch ? leadMatch[1] : '');
    const activeSeg = rawSeg.slice(leadMatch ? leadMatch[1].length : 0);

    const tokens = [];
    let q = null;
    let tokStart = null;
    for (let i = 0; i < activeSeg.length; i++) {
      const ch = activeSeg[i];
      if (ch === '\\' && i + 1 < activeSeg.length && q !== "'") {
        if (tokStart === null) tokStart = i;
        i++;
        continue;
      }
      if (ch === '"' || ch === "'") {
        if (tokStart === null) tokStart = i;
        q = q === ch ? null : (q || ch);
        continue;
      }
      if (/\s/.test(ch) && !q) {
        if (tokStart !== null) {
          tokens.push({ raw: activeSeg.slice(tokStart, i), start: tokStart, end: i });
          tokStart = null;
        }
        continue;
      }
      if (tokStart === null) tokStart = i;
    }
    const endsWithSpace = activeSeg.length > 0 && /\s/.test(activeSeg[activeSeg.length - 1]) && !q;
    if (tokStart !== null) {
      tokens.push({ raw: activeSeg.slice(tokStart), start: tokStart, end: activeSeg.length });
    } else if (endsWithSpace || tokens.length === 0) {
      tokens.push({ raw: '', start: activeSeg.length, end: activeSeg.length });
    }

    const rawLast = tokens[tokens.length - 1].raw;
    const quoteChar = (rawLast.startsWith('"') || rawLast.startsWith("'")) ? rawLast[0] : '';
    const unquotedLast = quoteChar ? rawLast.slice(1).replace(new RegExp(`${quoteChar}$`), '') : rawLast;
    const prefixBeforeLast = segPrefix + activeSeg.slice(0, tokens[tokens.length - 1].start);

    return {
      segPrefix,
      prefixBeforeLast,
      tokenValues: tokens.map((t) => t.raw.replace(/^["']|["']$/g, '')),
      lastToken: unquotedLast,
      quoteChar,
    };
  }

  function showChips(items, onSelect) {
    const container = chipsEl();
    if (!container) return;
    container.innerHTML = '';
    container.hidden = false;
    items.slice(0, 12).forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'completion-chip';
      btn.textContent = item;
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        onSelect(item);
        hideChips();
      });
      container.appendChild(btn);
    });
  }

  function hideChips() {
    const container = chipsEl();
    if (container) {
      container.innerHTML = '';
      container.hidden = true;
    }
  }

  function applyTabMatches(prefixBeforeLast, partialName, dirPrefix, matches, quoteChar = '') {
    const inp = inEl();
    if (!inp || !matches || matches.length === 0) return;

    const formatChoice = (choice, isSingle) => {
      const raw = dirPrefix + choice;
      const isDir = choice.endsWith('/');
      if (quoteChar) {
        return isDir ? `${quoteChar}${raw}` : `${quoteChar}${raw}${quoteChar}${isSingle ? ' ' : ''}`;
      }
      return raw.includes(' ')
        ? `"${raw}${isDir ? '' : `"${isSingle ? ' ' : ''}`}`
        : `${raw}${!isDir && isSingle ? ' ' : ''}`;
    };

    if (matches.length === 1) {
      inp.value = prefixBeforeLast + formatChoice(matches[0], true);
      resizeInput();
      lastTabInput = inp.value;
      tabPressCount = 0;
      hideChips();
      return;
    }

    const common = getLongestCommonPrefix(matches);
    if (common && common.length > partialName.length) {
      inp.value = prefixBeforeLast + quoteChar + dirPrefix + common;
      resizeInput();
      lastTabInput = inp.value;
      tabPressCount = 1;
    } else if (tabPressCount >= 2) {
      appendCommandEcho(simRef ? simRef.getPrompt() : '[root@node1 ~]# ', inp.value);
      appendOutput(matches.join('  '), 'muted');
    }

    showChips(matches, (choice) => {
      inp.value = prefixBeforeLast + formatChoice(choice, true);
      resizeInput();
      lastTabInput = inp.value;
      tabPressCount = 0;
      inp.focus();
    });
  }

  function triggerTabCompletion() {
    const inp = inEl();
    if (!inp) return;
    const val = inp.value;

    if (val === lastTabInput) tabPressCount += 1;
    else { tabPressCount = 1; lastTabInput = val; }

    const { prefixBeforeLast, tokenValues, lastToken, quoteChar } = parseCompletionContext(val);

    // 1. Variáveis $VAR
    if (lastToken.startsWith('$') && !lastToken.startsWith('$(')) {
      const varPrefix = lastToken.slice(1);
      const bash = simRef && simRef.bash;
      const varPool = Array.from(new Set([
        'USER', 'HOME', 'PWD', 'OLDPWD', 'SHELL', 'PATH', 'LANG', 'TERM', 'HOSTNAME',
        ...Object.keys((bash && bash.envVars) || {}),
        ...Object.keys((bash && bash.shellVars) || {}),
      ])).sort();
      const matches = varPool.filter((v) => v.startsWith(varPrefix)).map((v) => '$' + v);
      applyTabMatches(prefixBeforeLast, lastToken, '', matches, quoteChar);
      return;
    }

    // Desembrulha sudo
    let effStart = 0;
    if (tokenValues.length > 1 && tokenValues[0] === 'sudo') {
      effStart = 1;
      while (effStart < tokenValues.length - 1 && tokenValues[effStart].startsWith('-')) {
        effStart += ((tokenValues[effStart] === '-u' || tokenValues[effStart] === '-g') && effStart + 1 < tokenValues.length - 1) ? 2 : 1;
      }
    }
    const effTokens = tokenValues.slice(effStart);

    // 2. Comandos / aliases no primeiro token
    if (effTokens.length <= 1 && !lastToken.includes('/')) {
      const aliases = Object.keys((simRef && simRef.bash && simRef.bash.aliases) || {});
      const allCmds = Array.from(new Set([...BASE_COMMANDS, ...aliases])).sort();
      const matches = allCmds.filter((c) => c.startsWith(lastToken));
      applyTabMatches(prefixBeforeLast, lastToken, '', matches, quoteChar);
      return;
    }

    // 3. Subcomandos contextuais RHEL 10
    const firstCmd = effTokens[0];
    let contextPool = null;
    if (effTokens.length === 2) {
      if (firstCmd === 'systemctl') {
        contextPool = ['status', 'start', 'stop', 'restart', 'reload', 'enable', 'disable', 'is-active', 'is-enabled', 'daemon-reload', 'list-units', 'list-timers', 'set-default', 'get-default'];
      } else if (firstCmd === 'dnf' || firstCmd === 'yum') {
        contextPool = ['install', 'remove', 'provides', 'search', 'repolist', 'makecache', 'list', 'info', 'update', 'clean'];
      } else if (firstCmd === 'rpm') {
        contextPool = ['-qa', '-qi', '-qc', '-ql', '-qf', '-V', '-ivh', '-e'];
      } else if (firstCmd === 'firewall-cmd') {
        contextPool = ['--list-all', '--state', '--permanent', '--reload', '--add-port=', '--add-service=', '--remove-port='];
      } else if (firstCmd === 'semanage') {
        contextPool = ['port', 'fcontext', 'boolean', 'login', 'user'];
      } else if (firstCmd === 'nmcli') {
        contextPool = ['con', 'dev', 'device', 'connection', 'general', 'radio'];
      } else if (firstCmd === 'flatpak') {
        contextPool = ['--user', 'remotes', 'remote-add', 'remote-list', 'install', 'list', 'uninstall'];
      } else if (firstCmd === 'tuned-adm') {
        contextPool = ['active', 'list', 'recommend', 'profile', 'off'];
      } else if (firstCmd === 'chronyc') {
        contextPool = ['sources', 'tracking', 'sourcestats', 'makestep'];
      } else if (firstCmd === 'man' || firstCmd === 'whatis' || firstCmd === 'help') {
        contextPool = Object.keys(window.PG2.MAN_PAGES || {}).sort();
      }
    } else if (effTokens.length >= 3 && firstCmd === 'systemctl') {
      const sKeys = Object.keys((simRef && simRef.services) || {});
      contextPool = [...sKeys, ...sKeys.map((s) => `${s}.service`)];
    }

    if (contextPool && contextPool.length > 0) {
      const matches = contextPool.filter((c) => c.startsWith(lastToken));
      if (matches.length > 0) {
        applyTabMatches(prefixBeforeLast, lastToken, '', matches, quoteChar);
        return;
      }
    }

    // 4. Arquivos e diretórios reais do VirtualFS (+ fallback RHEL_PATHS)
    const vfsMatches = (simRef && typeof simRef.getCompletions === 'function')
      ? simRef.getCompletions(lastToken)
      : [];
    if (vfsMatches.length > 0) {
      const dirPrefix = lastToken.includes('/') ? lastToken.slice(0, lastToken.lastIndexOf('/') + 1) : '';
      const partialName = lastToken.includes('/') ? lastToken.slice(lastToken.lastIndexOf('/') + 1) : lastToken;
      applyTabMatches(prefixBeforeLast, partialName, dirPrefix, vfsMatches, quoteChar);
      return;
    }

    const rhelMatches = RHEL_PATHS.filter((p) => p.startsWith(lastToken));
    if (rhelMatches.length > 0) {
      applyTabMatches(prefixBeforeLast, lastToken, '', rhelMatches, quoteChar);
    }
  }

  function updateCompletionChips() {
    const inp = inEl();
    if (!inp) return;
    const raw = inp.value;
    if (!raw.trim() || raw.includes('\n')) { hideChips(); return; }
    const { prefixBeforeLast, tokenValues, lastToken, quoteChar } = parseCompletionContext(raw);
    if (tokenValues.length > 1 && lastToken !== undefined && simRef && typeof simRef.getCompletions === 'function') {
      const dirPrefix = lastToken.includes('/') ? lastToken.slice(0, lastToken.lastIndexOf('/') + 1) : '';
      const matches = simRef.getCompletions(lastToken);
      if (matches.length > 0 && matches.length <= 6) {
        showChips(matches, (choice) => {
          const isDir = choice.endsWith('/');
          const completed = dirPrefix + choice;
          const formatted = quoteChar
            ? `${quoteChar}${completed}${isDir ? '' : quoteChar + ' '}`
            : (completed.includes(' ') ? `"${completed}${isDir ? '' : '" '}` : `${completed}${isDir ? '' : ' '}`);
          inp.value = prefixBeforeLast + formatted;
          resizeInput();
          inp.focus();
        });
        return;
      }
    }
    hideChips();
  }

  /* ---- History Navigation ---- */
  function navigateHistory(direction) {
    const inp = inEl();
    if (!inp || history.length === 0) return;
    if (direction === -1) {
      if (historyIndex === -1) historyIndex = history.length - 1;
      else if (historyIndex > 0) historyIndex -= 1;
    } else if (historyIndex !== -1) {
      if (historyIndex < history.length - 1) historyIndex += 1;
      else {
        historyIndex = -1;
        inp.value = '';
        return;
      }
    }
    if (historyIndex >= 0 && historyIndex < history.length) {
      inp.value = history[historyIndex];
      const len = inp.value.length;
      setTimeout(() => inp.setSelectionRange(len, len), 0);
    }
  }

  /* ---- Overlay 1: GNU nano (Ported from v1, wired to SystemSim) ---- */
  function openNanoEditor(filePath) {
    const termArea = areaEl();
    if (!termArea || !simRef) return;
    resetInteractiveState();

    const initialContent = filePath.startsWith('crontab:')
      ? (simRef.crontabs[filePath.split(':')[1]] || '')
      : (simRef.files[filePath] || '');

    let lastSavedContent = initialContent;
    let confirmingExit = false;
    const lineCount = initialContent ? initialContent.split('\n').length : 0;

    const overlay = document.createElement('div');
    overlay.id = 'nanoEditorOverlay';
    overlay.className = 'nano-overlay';
    overlay.tabIndex = -1;
    overlay.innerHTML = `
      <div class="nano-header">
        <span>  GNU nano 7.2</span>
        <span class="nano-filename">Arquivo: ${escapeHtml(filePath)}</span>
        <span class="nano-modified" id="nanoModifiedIndicator"></span>
      </div>
      <textarea id="nanoTextarea" class="nano-textarea" spellcheck="false" placeholder="Digite aqui... (Tab indenta 2 espaços · ^O grava · ^X sai)"></textarea>
      <div class="nano-status-bar" id="nanoStatusBar">
        <span id="nanoStatusMsg">[ Lidas ${lineCount} linhas ]</span>
      </div>
      <div class="nano-footer" id="nanoFooterNormal">
        <button type="button" class="nano-shortcut" id="nanoSaveBtn"><span class="nano-key">^O</span> Gravar</button>
        <button type="button" class="nano-shortcut" id="nanoExitBtn"><span class="nano-key">^X</span> Sair</button>
        <button type="button" class="nano-shortcut" id="nanoHelpBtn"><span class="nano-key">^G</span> Ajuda</button>
        <button type="button" class="nano-shortcut" id="nanoCutBtn"><span class="nano-key">^K</span> Recortar Linha</button>
      </div>
      <div class="nano-footer hidden" id="nanoFooterConfirm">
        <button type="button" class="nano-shortcut" id="nanoConfirmYesBtn"><span class="nano-key"> S </span> Sim</button>
        <button type="button" class="nano-shortcut" id="nanoConfirmNoBtn"><span class="nano-key"> N </span> Não</button>
        <button type="button" class="nano-shortcut" id="nanoConfirmCancelBtn"><span class="nano-key">^C</span> Cancelar</button>
        <span></span>
      </div>
    `;
    termArea.appendChild(overlay);

    const textarea = overlay.querySelector('#nanoTextarea');
    const statusBar = overlay.querySelector('#nanoStatusBar');
    const statusMsg = overlay.querySelector('#nanoStatusMsg');
    const modIndicator = overlay.querySelector('#nanoModifiedIndicator');
    const footerNormal = overlay.querySelector('#nanoFooterNormal');
    const footerConfirm = overlay.querySelector('#nanoFooterConfirm');

    textarea.value = initialContent;

    const updateModified = () => {
      modIndicator.textContent = textarea.value !== lastSavedContent ? 'Modificado' : '';
    };

    const setConfirmPrompt = (active) => {
      confirmingExit = active;
      statusBar?.classList.toggle('nano-prompt', active);
      footerNormal?.classList.toggle('hidden', active);
      footerConfirm?.classList.toggle('hidden', !active);
      if (active) {
        statusMsg.textContent = 'Salvar buffer modificado? (Resp. "Não" descartará as alterações)';
        overlay.focus();
      } else {
        textarea.focus();
      }
    };

    const saveFile = () => {
      const msg = simRef.saveEditorContent(filePath, textarea.value);
      lastSavedContent = textarea.value;
      modIndicator.textContent = '';
      statusBar?.classList.remove('nano-prompt');
      statusMsg.textContent = `[ ${msg} ]`;
      appendOutput(msg, 'ok');
      if (onCommandCallback) onCommandCallback('__editor_saved__');
      return true;
    };

    const closeNano = () => {
      if (_nanoKeyCleanup) { _nanoKeyCleanup(); _nanoKeyCleanup = null; }
      overlay.remove();
      requestAnimationFrame(() => focusInput());
    };

    const requestExit = () => {
      if (textarea.value !== lastSavedContent) setConfirmPrompt(true);
      else closeNano();
    };

    const cutLine = () => {
      const start = textarea.selectionStart ?? 0;
      const val = textarea.value;
      const lineStart = val.lastIndexOf('\n', start - 1) + 1;
      const lineEnd = val.indexOf('\n', start);
      textarea.value = lineEnd === -1 ? val.slice(0, lineStart) : val.slice(0, lineStart) + val.slice(lineEnd + 1);
      textarea.setSelectionRange(lineStart, lineStart);
      updateModified();
      statusBar?.classList.remove('nano-prompt');
      statusMsg.textContent = '[ Linha recortada ]';
    };

    const onKey = (e) => {
      if (!overlay.isConnected) {
        if (_nanoKeyCleanup) { _nanoKeyCleanup(); _nanoKeyCleanup = null; }
        return;
      }
      const key = (e.key || '').toLowerCase();
      if (confirmingExit) {
        if (key === 's' || key === 'y' || e.key === 'Enter') {
          e.preventDefault(); e.stopPropagation();
          if (saveFile()) closeNano();
        } else if (key === 'n') {
          e.preventDefault(); e.stopPropagation();
          closeNano();
        } else if ((e.ctrlKey && key === 'c') || e.key === 'Escape') {
          e.preventDefault(); e.stopPropagation();
          statusMsg.textContent = '[ Cancelado ]';
          setConfirmPrompt(false);
        } else {
          e.preventDefault(); e.stopPropagation();
        }
        return;
      }
      if (e.ctrlKey && !e.altKey && !e.metaKey) {
        if (key === 'o' || key === 's') {
          e.preventDefault(); e.stopPropagation();
          saveFile(); textarea.focus();
        } else if (key === 'x') {
          e.preventDefault(); e.stopPropagation();
          requestExit();
        } else if (key === 'g') {
          e.preventDefault(); e.stopPropagation();
          statusBar?.classList.remove('nano-prompt');
          statusMsg.textContent = '[ Ctrl+O grava | Ctrl+X sai | Ctrl+K recorta linha ]';
          textarea.focus();
        } else if (key === 'k') {
          e.preventDefault(); e.stopPropagation();
          cutLine(); textarea.focus();
        }
      } else if (e.key === 'Tab' && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        e.preventDefault(); e.stopPropagation();
        const start = textarea.selectionStart ?? textarea.value.length;
        const end = textarea.selectionEnd ?? textarea.value.length;
        textarea.value = textarea.value.slice(0, start) + '  ' + textarea.value.slice(end);
        textarea.setSelectionRange(start + 2, start + 2);
        updateModified();
      } else if (e.key === 'Escape') {
        e.preventDefault(); e.stopPropagation();
        requestExit();
      }
    };

    window.addEventListener('keydown', onKey, true);
    _nanoKeyCleanup = () => window.removeEventListener('keydown', onKey, true);

    textarea.addEventListener('input', updateModified);
    overlay.querySelector('#nanoSaveBtn').addEventListener('click', () => { if (confirmingExit) setConfirmPrompt(false); saveFile(); textarea.focus(); });
    overlay.querySelector('#nanoExitBtn').addEventListener('click', () => requestExit());
    overlay.querySelector('#nanoHelpBtn').addEventListener('click', () => { statusMsg.textContent = '[ Ctrl+O grava | Ctrl+X sai | Ctrl+K recorta linha ]'; textarea.focus(); });
    overlay.querySelector('#nanoCutBtn').addEventListener('click', () => { if (confirmingExit) setConfirmPrompt(false); cutLine(); textarea.focus(); });
    overlay.querySelector('#nanoConfirmYesBtn').addEventListener('click', () => { if (saveFile()) closeNano(); });
    overlay.querySelector('#nanoConfirmNoBtn').addEventListener('click', () => closeNano());
    overlay.querySelector('#nanoConfirmCancelBtn').addEventListener('click', () => { statusMsg.textContent = '[ Cancelado ]'; setConfirmPrompt(false); });

    requestAnimationFrame(() => textarea.focus());
  }

  /* ---- Overlay 2: Real In-Terminal Vim / Vi / Visudo / Crontab ----
     Preserves real Linux Ctrl+S (XOFF freeze) + Ctrl+Q (XON unfreeze)
     and Esc -> :wq / :x / :w / :q! command line! */
  function openVimEditor(editorName, filePath) {
    const termArea = areaEl();
    if (!termArea || !simRef) return;
    resetInteractiveState();

    const initialContent = filePath.startsWith('crontab:')
      ? (simRef.crontabs[filePath.split(':')[1]] || '')
      : (simRef.files[filePath] || '');

    let vimFrozen = false;
    const hasTemplate = !!FILE_TEMPLATES[filePath] || filePath === '/etc/fstab';

    const overlay = document.createElement('div');
    overlay.id = 'vimEditorOverlay';
    overlay.className = 'vim-overlay';
    overlay.tabIndex = -1;
    overlay.innerHTML = `
      <div class="vim-header">
        <div class="vim-head-left">
          <span class="vim-badge">${escapeHtml(editorName)}</span>
          <span class="vim-filepath">${escapeHtml(filePath)}</span>
        </div>
        <div class="vim-head-actions">
          ${hasTemplate ? '<button type="button" class="vim-head-btn" id="vimTemplateBtn" title="Inserir template do laboratório">Template</button>' : ''}
          <button type="button" class="vim-head-btn primary" id="vimSaveBtn" title="Equivalente a Esc → :wq">:wq</button>
          <button type="button" class="vim-head-btn" id="vimAbortBtn" title="Equivalente a Esc → :q!">:q!</button>
        </div>
      </div>
      <div class="vim-body">
        <textarea id="vimTextarea" class="vim-textarea" spellcheck="false"></textarea>
      </div>
      <div class="vim-status-line" id="vimStatusLine">
        <span id="vimStatusText">-- INSERT --  (Esc → digite :wq e Enter · :q! aborta · Ctrl+S congela XOFF!)</span>
      </div>
      <div class="vim-cmdline-bar">
        <input type="text" id="vimCmdInput" class="vim-cmd-input" placeholder="Pressione Esc para entrar em comando (:wq, :x, :w, :q!)" autocomplete="off" spellcheck="false" />
      </div>
    `;
    termArea.appendChild(overlay);

    const ta = overlay.querySelector('#vimTextarea');
    const cmdIn = overlay.querySelector('#vimCmdInput');
    const statusText = overlay.querySelector('#vimStatusText');
    const tplBtn = overlay.querySelector('#vimTemplateBtn');

    ta.value = initialContent;

    const closeVim = (savedMsg = null, mutedMsg = null) => {
      if (_vimKeyCleanup) { _vimKeyCleanup(); _vimKeyCleanup = null; }
      overlay.remove();
      if (savedMsg) appendOutput(savedMsg, 'ok');
      else if (mutedMsg) appendOutput(mutedMsg, 'muted');
      requestAnimationFrame(() => focusInput());
    };

    const saveAndExit = () => {
      const msg = simRef.saveEditorContent(filePath, ta.value);
      closeVim(msg);
      if (onCommandCallback) onCommandCallback('__editor_saved__');
    };

    const abortExit = () => {
      closeVim(null, 'Editor fechado sem salvar (:q!).');
    };

    const onKeyCapture = (e) => {
      if (!overlay.isConnected) {
        if (_vimKeyCleanup) { _vimKeyCleanup(); _vimKeyCleanup = null; }
        return;
      }
      const key = (e.key || '').toLowerCase();
      if (e.ctrlKey && key === 's') {
        e.preventDefault();
        e.stopPropagation();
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
        statusText.style.color = '#fca5a5';
        statusText.textContent = '⚠️ XOFF! Ctrl+S NÃO salva no Vim (congela o terminal real!). Aperte Ctrl+Q para destravar e use Esc → :wq!';
        return;
      }
      if (e.ctrlKey && key === 'q' && vimFrozen) {
        e.preventDefault();
        e.stopPropagation();
        vimFrozen = false;
        statusText.style.color = '#86efac';
        statusText.textContent = '✅ Terminal destravado com Ctrl+Q (XON)! Agora pressione Esc e digite :wq + Enter.';
        return;
      }
      if (vimFrozen && e.target === ta) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('keydown', onKeyCapture, true);
    _vimKeyCleanup = () => window.removeEventListener('keydown', onKeyCapture, true);

    ta.addEventListener('keydown', (e) => {
      if (vimFrozen) { e.preventDefault(); return; }
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        statusText.style.color = '#93c5fd';
        statusText.textContent = '-- NORMAL --  Digite :wq (salvar e sair), :x, :w ou :q! (abortar) e pressione Enter';
        cmdIn.value = ':';
        cmdIn.focus();
        cmdIn.setSelectionRange(1, 1);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        const start = ta.selectionStart ?? ta.value.length;
        const end = ta.selectionEnd ?? ta.value.length;
        ta.value = ta.value.slice(0, start) + '  ' + ta.value.slice(end);
        ta.setSelectionRange(start + 2, start + 2);
      }
    });

    cmdIn.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        cmdIn.value = '';
        statusText.style.color = '';
        statusText.textContent = '-- INSERT --  (Esc → digite :wq e Enter · :q! aborta · Ctrl+S congela XOFF!)';
        ta.focus();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        const v = cmdIn.value.trim();
        if (v === ':wq' || v === ':wq!' || v === ':x') {
          suppressEnterOnce();
          saveAndExit();
        } else if (v === ':w') {
          simRef.saveEditorContent(filePath, ta.value);
          cmdIn.value = '';
          statusText.style.color = '#86efac';
          statusText.textContent = `"${filePath}" gravado (:w). Digite :q para sair ou Esc para continuar editando.`;
          if (onCommandCallback) onCommandCallback('__editor_saved__');
        } else if (v === ':q!' || v === ':q') {
          suppressEnterOnce();
          abortExit();
        } else {
          if (window.PG2.SoundFX) window.PG2.SoundFX.error();
          statusText.style.color = '#fca5a5';
          statusText.textContent = `E492: Not an editor command: ${v}  (use :wq, :x, :w ou :q!)`;
        }
      }
    });

    overlay.querySelector('#vimSaveBtn').addEventListener('click', () => saveAndExit());
    overlay.querySelector('#vimAbortBtn').addEventListener('click', () => abortExit());
    if (tplBtn) {
      tplBtn.addEventListener('click', () => {
        const tpl = FILE_TEMPLATES[filePath];
        if (tpl) {
          ta.value = tpl;
        } else if (filePath === '/etc/fstab' && simRef) {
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
    }

    requestAnimationFrame(() => ta.focus());
  }

  /* ---- Overlay 3: GNU less / more Pager (Ported from v1) ---- */
  function openLessPager(content, title = 'arquivo', pagerMode = 'less') {
    const termArea = areaEl();
    if (!termArea) return;
    resetInteractiveState();

    const lines = String(content || '').split('\n');
    let currentLine = 0;
    let linesPerPage = 16;
    let searchTerm = '';
    const isMore = pagerMode === 'more';

    const overlay = document.createElement('div');
    overlay.id = 'lessPagerOverlay';
    overlay.className = 'less-overlay';
    overlay.tabIndex = 0;
    overlay.innerHTML = `
      <div class="less-body" id="lessBody"></div>
      <form class="less-search-bar hidden" id="lessSearchForm">
        <span class="less-search-slash">/</span>
        <input type="text" class="less-search-input" id="lessSearchInput" placeholder="Buscar (Enter) ou Esc para cancelar..." autocomplete="off" />
      </form>
      <div class="less-footer">
        <span class="less-status" id="lessStatus"></span>
        <div class="less-controls">
          ${!isMore ? '<button type="button" class="less-btn" id="lessSearchBtn" title="Buscar (/)">/</button>' : ''}
          <button type="button" class="less-btn" id="lessUpBtn">▲</button>
          <button type="button" class="less-btn" id="lessDownBtn">▼</button>
          <button type="button" class="less-btn" id="lessPgUpBtn">PgUp</button>
          <button type="button" class="less-btn" id="lessPgDnBtn">PgDn</button>
          <button type="button" class="less-btn less-btn-exit" id="lessExitBtn">Sair (q)</button>
        </div>
      </div>
    `;
    termArea.appendChild(overlay);

    const bodyEl = overlay.querySelector('#lessBody');
    const statusEl = overlay.querySelector('#lessStatus');
    const searchForm = overlay.querySelector('#lessSearchForm');
    const searchInput = overlay.querySelector('#lessSearchInput');
    const searchBtn = overlay.querySelector('#lessSearchBtn');
    const upBtn = overlay.querySelector('#lessUpBtn');
    const downBtn = overlay.querySelector('#lessDownBtn');
    const pgUpBtn = overlay.querySelector('#lessPgUpBtn');
    const pgDnBtn = overlay.querySelector('#lessPgDnBtn');
    const exitBtn = overlay.querySelector('#lessExitBtn');

    if (isMore) {
      upBtn.style.display = 'none';
      pgUpBtn.style.display = 'none';
    }

    const computeLinesPerPage = () => {
      const styles = window.getComputedStyle(bodyEl);
      const lineH = parseFloat(styles.lineHeight) || 20.5;
      const avail = Math.max(80, (bodyEl.clientHeight || 340) - 24);
      linesPerPage = Math.max(4, Math.floor(avail / lineH));
    };

    const render = () => {
      computeLinesPerPage();
      const maxStart = Math.max(0, lines.length - linesPerPage);
      if (currentLine > maxStart) currentLine = maxStart;
      const visible = lines.slice(currentLine, currentLine + linesPerPage);
      bodyEl.innerHTML = visible.map((l) => {
        const safe = escapeHtml(l);
        if (!searchTerm) return safe;
        const escTerm = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return safe.replace(new RegExp(`(${escTerm})`, 'gi'), '<mark>$1</mark>');
      }).join('<br>') || '&nbsp;';
      const isEnd = currentLine + linesPerPage >= lines.length;
      if (isMore) {
        const pct = lines.length > 0 ? Math.min(100, Math.round(((currentLine + linesPerPage) / lines.length) * 100)) : 100;
        statusEl.textContent = isEnd
          ? `${title} --Fim-- (q para sair)`
          : `--Mais--(${pct}%) [Espaço: próxima · q: sair]`;
      } else {
        statusEl.textContent = isEnd
          ? `${title} (END · q sair · / buscar)`
          : `${title} (${currentLine + 1}-${Math.min(lines.length, currentLine + linesPerPage)}/${lines.length} · q sair · / buscar)`;
      }
    };

    const openSearch = () => {
      if (isMore) return;
      searchForm.classList.remove('hidden');
      searchInput.value = searchTerm;
      searchInput.focus();
      searchInput.select();
    };

    const closeSearch = () => {
      searchForm.classList.add('hidden');
      overlay.focus();
    };

    const onResize = () => render();
    window.addEventListener('resize', onResize);

    const closePager = () => {
      window.removeEventListener('resize', onResize);
      if (_lessKeyCleanup) { _lessKeyCleanup(); _lessKeyCleanup = null; }
      overlay.remove();
      requestAnimationFrame(() => focusInput());
    };

    _lessKeyCleanup = () => window.removeEventListener('resize', onResize);

    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      searchTerm = searchInput.value.trim();
      if (searchTerm) {
        const startFrom = currentLine + 1 < lines.length ? currentLine + 1 : 0;
        let idx = lines.findIndex((l, i) => i >= startFrom && l.toLowerCase().includes(searchTerm.toLowerCase()));
        if (idx === -1) idx = lines.findIndex((l) => l.toLowerCase().includes(searchTerm.toLowerCase()));
        if (idx !== -1) currentLine = idx;
      }
      closeSearch();
      render();
    });
    searchInput.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); closeSearch(); }
    });
    if (searchBtn) searchBtn.addEventListener('click', openSearch);

    overlay.addEventListener('keydown', (e) => {
      if (!searchForm.classList.contains('hidden')) return;
      const k = e.key.toLowerCase();
      if (k === 'q' || e.key === 'Escape' || (e.ctrlKey && k === 'c')) {
        e.preventDefault(); e.stopPropagation();
        if (k === 'q') suppressCharOnce('q');
        closePager();
      } else if (!isMore && e.key === '/') {
        e.preventDefault(); openSearch();
      } else if (k === 'j' || e.key === 'ArrowDown' || (isMore && e.key === 'Enter')) {
        e.preventDefault();
        if (currentLine + 1 < lines.length) { currentLine += 1; render(); }
      } else if (!isMore && (k === 'k' || e.key === 'ArrowUp')) {
        e.preventDefault();
        if (currentLine > 0) { currentLine -= 1; render(); }
      } else if (e.key === ' ' || e.key === 'PageDown') {
        e.preventDefault();
        currentLine = Math.min(Math.max(0, lines.length - linesPerPage), currentLine + linesPerPage);
        render();
      } else if (!isMore && (k === 'b' || e.key === 'PageUp')) {
        e.preventDefault();
        currentLine = Math.max(0, currentLine - linesPerPage);
        render();
      } else if (!isMore && k === 'g' && !e.shiftKey) {
        e.preventDefault(); currentLine = 0; render();
      } else if (!isMore && k === 'g' && e.shiftKey) {
        e.preventDefault(); currentLine = Math.max(0, lines.length - linesPerPage); render();
      }
    });

    upBtn.addEventListener('click', () => { if (currentLine > 0) { currentLine -= 1; render(); } overlay.focus(); });
    downBtn.addEventListener('click', () => { if (currentLine + 1 < lines.length) { currentLine += 1; render(); } overlay.focus(); });
    pgUpBtn.addEventListener('click', () => { currentLine = Math.max(0, currentLine - linesPerPage); render(); overlay.focus(); });
    pgDnBtn.addEventListener('click', () => { currentLine = Math.min(Math.max(0, lines.length - linesPerPage), currentLine + linesPerPage); render(); overlay.focus(); });
    exitBtn.addEventListener('click', closePager);

    render();
    overlay.focus();
  }

  /* ---- Interactive GRUB Modal (M68 — rd.break) ---- */
  function openGrubModal() {
    const modal = document.getElementById('grub-modal');
    if (!modal) return;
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
    const rTitle = document.getElementById('reboot-title');
    const res = simRef.simulateReboot();

    overlay.classList.remove('hidden');
    rTitle.textContent = `Reiniciando ${simRef.host} (Testando Persistência RHEL 10)...`;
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
          focusInput();
        }, 380);
      }
    }, 85);
  }

  /* ---- Command Execution ---- */
  function executeCommand(rawCmd, opts = {}) {
    if (!simRef) return;
    const cmd = (rawCmd || '').trim();
    const promptStr = simRef.getPrompt();
    appendCommandEcho(promptStr, rawCmd || '');

    if (!cmd) {
      scrollToBottom();
      return;
    }

    history.push(cmd);
    historyIndex = -1;
    if (window.PG2.SoundFX) window.PG2.SoundFX.keyTick();

    const res = simRef.run(cmd, opts) || { out: '', tone: 'out' };

    if (res.historyCleared) {
      history = [];
      historyIndex = -1;
    }
    if (res.action === 'clear') {
      clear();
      updatePrompt();
      if (onCommandCallback) onCommandCallback(cmd);
      return;
    }
    if (res.action === 'open-nano') {
      openNanoEditor(res.filepath || 'untitled.txt');
      if (onCommandCallback) onCommandCallback(cmd);
      return;
    }
    if (res.action === 'open-vim' || res.action === 'open-editor') {
      openVimEditor(res.editor || 'VIM', res.filepath || 'untitled.txt');
      if (onCommandCallback) onCommandCallback(cmd);
      return;
    }
    if (res.action === 'less') {
      if (res.out) appendOutput(res.out, res.tone || 'out', !!res.rawAnsi);
      openLessPager(res.content || res.out || '', res.title || 'arquivo', res.pagerMode || 'less');
      updatePrompt();
      if (onCommandCallback) onCommandCallback(cmd);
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

    if (res.out) appendOutput(res.out, res.tone || 'out', !!res.rawAnsi);
    updatePrompt();
    scrollToBottom();
    if (onCommandCallback) onCommandCallback(cmd);
  }

  function submitCurrentInput() {
    const inp = inEl();
    if (!inp) return;
    const val = inp.value;
    inp.value = '';
    resizeInput();
    historyIndex = -1;
    hideChips();
    executeCommand(val);
  }

  /* ---- Keyboard Handler (v1 GNU Readline + Reverse Search + XOFF/XON) ---- */
  function handleKeyDown(e) {
    const inp = inEl();
    if (!inp) return;

    // XOFF freeze in bash prompt (Ctrl+S -> Ctrl+Q unfreeze)
    if (shellFrozen) {
      if (e.ctrlKey && e.key.toLowerCase() === 'q') {
        e.preventDefault();
        shellFrozen = false;
        appendOutput('▶ XON (Ctrl+Q): terminal destravado.', 'ok');
      } else {
        e.preventDefault();
      }
      return;
    }

    // Reverse history search (Ctrl+R)
    if (isReverseSearch) {
      const k = e.key.toLowerCase();
      if (e.ctrlKey && k === 'r') {
        e.preventDefault();
        const start = reverseSearchIndex > 0 ? reverseSearchIndex - 1 : history.length - 1;
        let foundIdx = -1;
        for (let i = start; i >= 0; i--) {
          if (history[i].includes(reverseSearchQuery)) { foundIdx = i; break; }
        }
        if (foundIdx !== -1) {
          reverseSearchIndex = foundIdx;
          reverseSearchMatch = history[foundIdx];
          inp.value = reverseSearchMatch;
        }
        updatePrompt();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        reverseSearchQuery = reverseSearchQuery.slice(0, -1);
        let found = ''; let foundIdx = -1;
        if (reverseSearchQuery) {
          for (let i = history.length - 1; i >= 0; i--) {
            if (history[i].includes(reverseSearchQuery)) { found = history[i]; foundIdx = i; break; }
          }
        }
        reverseSearchMatch = found; reverseSearchIndex = foundIdx;
        inp.value = found;
        updatePrompt();
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        suppressEnterOnce();
        const toExec = reverseSearchMatch || reverseSearchQuery;
        isReverseSearch = false;
        updatePrompt();
        inp.value = '';
        executeCommand(toExec);
        return;
      }
      if (e.key === 'Escape' || (e.ctrlKey && (k === 'c' || k === 'g'))) {
        e.preventDefault();
        isReverseSearch = false;
        inp.value = preSearchInput;
        updatePrompt();
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'Tab') {
        e.preventDefault();
        isReverseSearch = false;
        inp.value = reverseSearchMatch || preSearchInput;
        updatePrompt();
        return;
      }
      if (!e.ctrlKey && !e.altKey && !e.metaKey && e.key.length === 1) {
        e.preventDefault();
        reverseSearchQuery += e.key;
        let found = ''; let foundIdx = -1;
        for (let i = history.length - 1; i >= 0; i--) {
          if (history[i].includes(reverseSearchQuery)) { found = history[i]; foundIdx = i; break; }
        }
        reverseSearchMatch = found; reverseSearchIndex = foundIdx;
        inp.value = found;
        updatePrompt();
      }
      return;
    }

    if (e.key !== 'Tab') tabPressCount = 0;

    // Ctrl Readline shortcuts
    if (e.ctrlKey && !e.altKey && !e.metaKey) {
      const k = e.key.toLowerCase();
      if (k === 's') {
        e.preventDefault();
        shellFrozen = true;
        appendOutput('⏸ XOFF (Ctrl+S): saída do terminal pausada (igual ao Linux real!). Pressione Ctrl+Q para destravar.', 'warn');
        return;
      }
      if (k === 'r') {
        e.preventDefault();
        isReverseSearch = true;
        reverseSearchQuery = '';
        preSearchInput = inp.value;
        reverseSearchMatch = '';
        reverseSearchIndex = -1;
        inp.value = '';
        hideChips();
        updatePrompt();
        return;
      }
      if (k === 'c') {
        const hasSel = inp.selectionStart !== inp.selectionEnd || (window.getSelection && window.getSelection().toString());
        if (!hasSel) {
          e.preventDefault();
          appendCommandEcho(simRef ? simRef.getPrompt() : '[root@node1 ~]# ', inp.value + '^C');
          inp.value = '';
          resizeInput();
          historyIndex = -1;
          hideChips();
          return;
        }
      }
      if (k === 'l') { e.preventDefault(); clear(); return; }
      if (k === 'u') {
        e.preventDefault();
        const pos = inp.selectionStart ?? inp.value.length;
        inp.value = pos > 0 ? inp.value.slice(pos) : '';
        inp.setSelectionRange(0, 0);
        updateCompletionChips();
        return;
      }
      if (k === 'k') {
        e.preventDefault();
        const pos = inp.selectionStart ?? inp.value.length;
        inp.value = inp.value.slice(0, pos);
        inp.setSelectionRange(pos, pos);
        updateCompletionChips();
        return;
      }
      if (k === 'w') {
        e.preventDefault();
        const pos = inp.selectionStart ?? inp.value.length;
        const trimmed = inp.value.slice(0, pos).replace(/\S+\s*$/, '');
        inp.value = trimmed + inp.value.slice(pos);
        inp.setSelectionRange(trimmed.length, trimmed.length);
        updateCompletionChips();
        return;
      }
      if (k === 'a') { e.preventDefault(); inp.setSelectionRange(0, 0); return; }
      if (k === 'e') { e.preventDefault(); const l = inp.value.length; inp.setSelectionRange(l, l); return; }
    }

    // Atalho 'n'/'N' no prompt vazio para próxima missão concluída
    if ((e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.altKey && !e.metaKey && inp.value.trim() === '' && onNextRequested) {
      if (onNextRequested()) {
        e.preventDefault();
        e.stopPropagation();
        suppressCharOnce('n');
        inp.value = '';
        resizeInput();
        return;
      }
    }

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      suppressEnterOnce();
      submitCurrentInput();
    } else if (e.key === 'Enter' && e.shiftKey) {
      clearSuppressedEnter();
      setTimeout(resizeInput, 0);
    } else if (e.key === 'ArrowUp') {
      const pos = inp.selectionStart ?? 0;
      if (!inp.value.includes('\n') || inp.value.lastIndexOf('\n', pos - 1) === -1) {
        e.preventDefault();
        navigateHistory(-1);
        resizeInput();
      }
    } else if (e.key === 'ArrowDown') {
      const pos = inp.selectionStart ?? inp.value.length;
      if (!inp.value.includes('\n') || inp.value.indexOf('\n', pos) === -1) {
        e.preventDefault();
        navigateHistory(1);
        resizeInput();
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      triggerTabCompletion();
    } else if (e.key === 'Escape') {
      hideChips();
    }
  }

  function init(sim, onCmd) {
    simRef = sim;
    onCommandCallback = onCmd;

    const area = areaEl();
    const inp = inEl();

    area?.addEventListener('click', (e) => {
      if (window.getSelection && window.getSelection().toString().length > 0) return;
      if (e.target.closest('button')) return;
      if (document.getElementById('nanoEditorOverlay')) {
        document.getElementById('nanoTextarea')?.focus();
        return;
      }
      if (document.getElementById('vimEditorOverlay')) {
        if (!e.target.closest('#vimCmdInput')) document.getElementById('vimTextarea')?.focus();
        return;
      }
      if (document.getElementById('lessPagerOverlay')) {
        document.getElementById('lessPagerOverlay')?.focus();
        return;
      }
      inp?.focus();
    });

    if (inp) {
      inp.addEventListener('keydown', handleKeyDown);
      inp.addEventListener('keypress', (e) => {
        if (_suppressEnterInsert && (e.key === 'Enter' || e.charCode === 13)) { e.preventDefault(); return; }
        if (_suppressNextChar && e.key && e.key.toLowerCase() === _suppressNextChar) e.preventDefault();
      });
      inp.addEventListener('beforeinput', (e) => {
        if (_suppressEnterInsert && (e.inputType === 'insertLineBreak' || e.data === '\n' || e.data === '\r')) { e.preventDefault(); return; }
        if (_suppressNextChar && e.data && e.data.toLowerCase() === _suppressNextChar) {
          e.preventDefault();
          clearSuppressedChar();
        }
      });
      inp.addEventListener('keyup', (e) => {
        if (e.key === 'Enter') clearSuppressedEnter();
        if (_suppressNextChar && e.key && e.key.toLowerCase() === _suppressNextChar) clearSuppressedChar();
      });
      inp.addEventListener('input', () => {
        if (_suppressEnterInsert && inp.value === '\n') { inp.value = ''; clearSuppressedEnter(); }
        else if (_suppressNextChar && inp.value.toLowerCase() === _suppressNextChar) { inp.value = ''; clearSuppressedChar(); }
        resizeInput();
        updateCompletionChips();
      });
      inp.addEventListener('paste', () => setTimeout(resizeInput, 0));
    }

    document.getElementById('btn-tab-complete')?.addEventListener('click', (e) => {
      e.preventDefault();
      triggerTabCompletion();
      focusInput();
    });
    document.getElementById('btn-enter-run')?.addEventListener('click', (e) => {
      e.preventDefault();
      submitCurrentInput();
      focusInput();
    });
    document.getElementById('btn-term-clear')?.addEventListener('click', () => { clear(); focusInput(); });
    document.getElementById('btn-term-help')?.addEventListener('click', () => executeCommand('help'));
    document.getElementById('btn-reboot-vm')?.addEventListener('click', () => executeCommand('reboot'));

    // GRUB Modal events (M68)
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
      focusInput();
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
    resetInteractiveState,
    setOnNextRequested,
    focusInput,
    triggerSuccessPulse,
  };
})();
