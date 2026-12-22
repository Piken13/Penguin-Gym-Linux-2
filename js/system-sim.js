/* =====================================================================
   SYSTEM SIMULATOR — MOTOR RHEL 10 + JBOSS + LVM + REBOOT PERSISTENCE
   ===================================================================== */
window.PG2 = window.PG2 || {};

(function () {
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  class SystemSim {
    constructor() {
      this.resetForLesson(null);
    }

    resetForLesson(lesson) {
      const sc = (lesson && lesson.scenario) ? deepClone(lesson.scenario) : {};
      this.lesson = lesson;
      this.host = sc.host || 'node1';
      this.currentUser = sc.user || 'root';
      this.cwd = sc.cwd || (this.currentUser === 'root' ? '/root' : `/home/${this.currentUser}`);
      this._scenarioVfsMeta = sc.vfsMeta || {};
      this._scenarioExtraDirs = sc.extraDirs || [];
      this.cmdHistory = [];
      this.rootPassword = 'oldpassword';

      // Disks & LVM
      this.disks = sc.disks || [
        {
          name: '/dev/sda', size: '20G', table: 'GPT',
          parts: [
            { name: '/dev/sda1', size: '19G', type: 'Linux filesystem', fs: 'xfs', mount: '/', uuid: 'a1b2-root-0001' },
            { name: '/dev/sda2', size: '1G', type: 'Linux swap', fs: 'swap', swapActive: true, uuid: 'a1b2-swap-0002' },
          ],
        },
      ];
      this.pvs = sc.pvs || [];
      this.vgs = sc.vgs || {};
      this.lvs = sc.lvs || {};

      // Filesystem & Configs
      const baseFstab = [
        '# /etc/fstab — gerado pelo instalador RHEL 10',
        'UUID=a1b2-root-0001  /     xfs   defaults  0 0',
        'UUID=a1b2-swap-0002  none  swap  defaults  0 0',
      ];
      if (sc.extraFstab) baseFstab.push(...sc.extraFstab);

      this.files = Object.assign({
        '/etc/redhat-release': 'Red Hat Enterprise Linux release 10.0 (Coughlan)\n',
        '/etc/os-release': 'NAME="Red Hat Enterprise Linux"\nVERSION="10.0 (Coughlan)"\nID="rhel"\nVERSION_ID="10.0"\nPLATFORM_ID="platform:el10"\nPRETTY_NAME="Red Hat Enterprise Linux 10.0 (Coughlan)"\n',
        '/etc/hosts': '127.0.0.1   localhost localhost.localdomain\n10.129.203.120 node1.lab.example.com node1\n',
        '/etc/fstab': baseFstab.join('\n') + '\n',
        '/etc/shells': '/bin/sh\n/bin/bash\n/usr/bin/sh\n/usr/bin/bash\n/sbin/nologin\n/usr/sbin/nologin\n',
        '/etc/selinux/config': '# This file controls the state of SELinux on the system.\nSELINUX=enforcing\nSELINUXTYPE=targeted\n',
        '/etc/systemd/journald.conf': '[Journal]\n#Storage=auto\n#SystemMaxUse=\n',
        '/etc/auto.master': '# /etc/auto.master — mapa mestre autofs\n/misc   /etc/auto.misc\n+dir:/etc/auto.master.d\n',
        '/etc/chrony.conf': 'pool 2.rhel.pool.ntp.org iburst\ndriftfile /var/lib/chrony/drift\n',
        '/etc/cron.deny': '',
        '/etc/resolv.conf': 'search lab.example.com\nnameserver 10.129.203.112\n',
        '/proc/cpuinfo': 'processor\t: 0\nvendor_id\t: GenuineIntel\nmodel name\t: Intel(R) Xeon(R) Gold 6338 CPU @ 2.00GHz\ncpu MHz\t\t: 2000.000\ncpu cores\t: 4\nflags\t\t: fpu vme de pse tsc msr pae mce cx8 apic sep mtrr pge vmx\n(Exibindo core 0 de 4 vCPUs ativas no RHEL 10)\n',
        '/proc/meminfo': 'MemTotal:        7969176 kB\nMemFree:         2204120 kB\nMemAvailable:    4182400 kB\nBuffers:          120400 kB\nCached:          1840000 kB\nSwapTotal:       1048576 kB\nSwapFree:        1005120 kB\n',
        '/proc/version': 'Linux version 6.12.0-55.el10.x86_64 (mockbuild@x86-64-01.build.eng.rdu2.redhat.com) (gcc (GCC) 14.2.1 (Red Hat 14.2.1-3)) #1 SMP PREEMPT_DYNAMIC\n',
        '/proc/mounts': '/dev/sda1 / xfs rw,seclabel,relatime 0 0\nproc /proc proc rw,nosuid,nodev,noexec,relatime 0 0\nsysfs /sys sysfs rw,seclabel,nosuid,nodev,noexec 0 0\n',
        '/proc/swaps': 'Filename\t\tType\t\tSize\t\tUsed\tPriority\n/dev/sda2               partition\t1048572\t\t43008\t-2\n',
        '/proc/net/dev': 'Inter-|   Receive                                                |  Transmit\n face |bytes    packets errs drop fifo frame compressed multicast|bytes    packets errs drop\n    lo: 4821900   12400    0    0    0     0          0         0  4821900   12400    0    0\n  eth0: 984210400  812400    0    0    0     0          0      1420 412890100  520140    0    0\n',
        '/proc/interrupts': '           CPU0       CPU1       CPU2       CPU3\n  0:         42          0          0          0   IO-APIC   2-edge      timer\n 24:      18420      19110      17890      18040   PCI-MSI   virtio0-input\n 25:      94210      91880      95100      93400   PCI-MSI   virtio1-req\n',
        '/proc/sys/net/ipv4/ip_forward': '0\n',
        '/var/log/messages': 'Dec 17 11:50:01 node1 systemd[1]: Started OpenSSH server daemon.\nDec 17 11:52:14 node1 kernel: virtio_net eth0: link up 1000Mb/s Full Duplex\nDec 17 11:55:02 node1 app[4821]: ERROR Connection timeout to db-prod:5432\nDec 17 11:56:00 node1 app[4821]: INFO Connection restored\n',
        '/opt/jboss/standalone/deployments/app-vendas.war.failed':
          '{"WFLYCTL0080: Failed services" => {"jboss.undertow.deployment.default-server.default-host./vendas" => "java.sql.SQLException: Timeout waiting for idle connection in VendasDS pool (max-pool-size=20 exhausted)"}}\n',
        '/opt/jboss/standalone/log/server.log':
          '2026-12-16 02:58:11,402 WARN  [org.jboss.jca.core.connectionmanager.pool.strategy.OnePool] IJ000604: Throwable while attempting to get a new connection: VendasDS\n2026-12-16 02:59:44,819 ERROR [io.undertow.request] UT005023: Exception handling request to /vendas/checkout: HTTP 503 Pool Exhausted\n',
        '/usr/share/dict/words': 'rich\nwhich\nsandwich\nlinux\nkernel\nstitch\nbenchmark\nchrony\n',
      }, sc.files || {});

      this.execFiles = new Set(['/opt/scripts/carga.sh', '/opt/scripts/etl.sh', '/opt/scripts/relatorio.sh']);
      this.fileModes = {};
      this.dirMeta = {};
      this.acls = {};
      this.fileAttrs = Object.assign({}, sc.fileAttrs || {});
      this.links = Object.assign({}, sc.links || {});
      this.isoMounted = !!sc.isoMounted;
      this.isoBusy = !!sc.isoBusy;
      this.atJobs = sc.atJobs ? [...sc.atJobs] : [];

      // Services, Timers, Cron, Background
      this.services = Object.assign({
        sshd: { active: true, enabled: true },
        NetworkManager: { active: true, enabled: true },
        firewalld: { active: true, enabled: true },
        crond: { active: true, enabled: true },
        atd: { active: true, enabled: true },
        chronyd: { active: true, enabled: true },
        tuned: { active: true, enabled: true },
        autofs: { active: false, enabled: false },
        httpd: { active: false, enabled: false },
        'jboss-eap': { active: sc.host === 'prod-jboss01', enabled: sc.host === 'prod-jboss01' },
      }, sc.services || {});

      this.timers = sc.timers || {};
      this.crontabs = Object.assign({ root: '' }, sc.crontabs || {});
      this.bgJobs = sc.bgJobs || [];
      this.tmuxSessions = sc.tmuxSessions || [];
      this.runawayCronProcs = sc.runawayCronProcs || 0;

      // SELinux, Firewall, Network, Packages
      this.selinuxMode = sc.selinuxMode || 'Enforcing';
      this.selinuxConfigMode = sc.selinuxConfigMode || 'enforcing';
      this.selinuxHttpPorts = sc.selinuxHttpPorts ? [...sc.selinuxHttpPorts] : [80, 443, 8008, 8080];
      this.selinuxBooleans = Object.assign({
        httpd_can_network_connect: false,
        httpd_enable_homedirs: false,
        httpd_use_nfs: false,
      }, sc.selinuxBooleans || {});
      this.selinuxFcontexts = Object.assign({}, sc.selinuxFcontexts || {});
      this.firewallPorts = sc.firewallPorts ? [...sc.firewallPorts] : ['22/tcp'];
      this.htmlContextBroken = !!sc.htmlContextBroken;
      this.journalPersistent = !!sc.journalPersistent;
      this.nfsMounts = sc.nfsMounts ? [...sc.nfsMounts] : [];
      this.vfatMounts = sc.vfatMounts ? [...sc.vfatMounts] : [];
      this.fstabBroken = !!sc.fstabBroken;
      this.procNice = Object.assign({ 4821: 0, 5120: 0 }, sc.procNice || {});
      this.network = Object.assign({
        iface: 'ens192',
        ip: this.host === 'node2' ? '10.129.203.121/24' : '10.129.203.120/24',
        gw: '10.129.203.112',
        ipv6: this.host === 'node2' ? 'fd00:10:129::121/64' : 'fd00:10:129::120/64',
        gw6: 'fd00:10:129::1',
        dns: '10.129.203.112',
        search: 'lab.example.com',
        method: 'manual',
        method6: 'manual',
        autoconnect: true,
      }, sc.network || {});
      this.reposReady = sc.reposReady !== undefined ? sc.reposReady : true;
      this.packagesInstalled = sc.packagesInstalled ? [...sc.packagesInstalled] : ['chrony', 'cronie', 'tuned', 'httpd'];
      this.tunedProfile = sc.tunedProfile || 'virtual-guest';
      this.tunedRecommended = sc.tunedRecommended || 'virtual-guest';
      this.defaultTarget = sc.defaultTarget || 'multi-user.target';

      // Users, Groups, Flatpak
      this.groups = Object.assign({ root: 0, wheel: 10 }, sc.groups || {});
      this.users = Object.assign({
        root: { uid: 0, gid: 0, groups: ['root'], shell: '/bin/bash', home: '/root' },
      }, sc.user === 'aluno' ? { aluno: { uid: 1000, gid: 1000, groups: ['aluno'], shell: '/bin/bash', home: '/home/aluno' } } : {}, sc.users || {});
      this.flatpak = sc.flatpak || { userRemotes: {}, userApps: [], systemApps: [] };

      // Production Metrics & JBoss
      this.metrics = Object.assign({
        vcpus: 4,
        load1: 0.45, load5: 0.38, load15: 0.31,
        cpuUs: 12, cpuSy: 3, cpuWa: 1,
        dStateProcs: 0,
        memUsedPct: 44, swapUsedPct: 4,
        diskPct: 38, inodePct: 14,
        swapSi: 0, swapSo: 0,
        jbossHeapPct: 54, jbossFgc: 2, jbossFds: 240,
        oomEvent: false,
      }, sc.metrics || {});

      this.ghostLogOpen = !!sc.ghostLogOpen;
      this.inodesFull = !!sc.inodesFull;
      this.jbossDeployState = sc.jbossDeployState || 'deployed';
      this.grubChallenge = !!sc.grubChallenge;

      // Flags tracked for live checklist verification
      this.flags = {
        partprobed: {},
        daemonReloaded: false,
        rebootCount: 0,
        unmounted: {},
        fsckDone: {},
        autofsMounted: false,
        snapshotCreated: false,
        snapshotRemoved: false,
        dfiAfterClean: false,
        chronyRestarted: false,
        chronySynced: false,
        inEmergencyShell: false,
        autorelabelSet: false,
        grubCompleted: false,
        findUserDone: false,
        findSizeDone: false,
        threadDumpCollected: false,
        fwReloaded: sc.fwReloaded !== undefined ? !!sc.fwReloaded : (sc.firewallPorts || []).includes('82/tcp'),
        curl82Ok: false,
        nmUp: false,
        sshKeyGenerated: false,
        switchedToStudent: false,
        uptimeAfterFix: false,
        isoMountedOnce: false,
        fuserKilledIso: false,
        sighupSent: false,
        rsyncDone: false,
        rsyncDryRun: false,
        dos2unixDone: false,
        shutdownScheduled: false,
        shutdownCancelled: false,
        sshCopyIdDone: false,
        sysrootReady: false,
        johnCreatedUmaskTest: false,
        usedEditor: {},
        usedAnyEditor: false,
        usedPermissiveDiag: false,
        selinuxBoolPersisted: {},
        mountATested: false,
        logrotateDryRun: false,
        udevSettled: false,
        ddLabDone: false,
        sedBackupDone: false,
        findPrintSimulated: false,
        fuserChecked: false,
        nfsMountedOnce: false,
        vfatMountedOnce: false,
        journalRestarted: false,
        sysctlApplied: false,
      };

      this._currentOpts = {};
      this._vfsSyncedPaths = new Set();
      this.originalAppLog = this.files['/home/aluno/lab/entrada/app.log'] || null;
      this.initBashEngine();
    }

    initBashEngine() {
      if (!window.PG2.VirtualFS || !window.PG2.CommandEngine) {
        this.vfs = null;
        this.bash = null;
        return;
      }
      this.vfs = new window.PG2.VirtualFS();
      this.bash = new window.PG2.CommandEngine(
        this.vfs,
        null,
        null,
        null,
        window.PG2.MAN_PAGES || {},
        null
      );
      this.vfs.activeUser = this.currentUser;
      this.vfs.sudoMode = (this.currentUser === 'root');
      this.vfs.currentPath = this.cwd || '/root';
      this.vfs.oldPath = this.cwd || '/root';
      this.bash.envVars.USER = this.currentUser;
      this.bash.envVars.LOGNAME = this.currentUser;
      this.bash.envVars.HOME = this.currentUser === 'root' ? '/root' : `/home/${this.currentUser}`;
      this.bash.envVars.HOSTNAME = this.host;
      this.bash.envVars.PS1 = '[\\u@\\h \\W]\\$ ';
      Object.assign(this.bash.shellVars, this.bash.envVars);

      const prevSudo = this.vfs.sudoMode;
      this.vfs.sudoMode = true;
      try {
        const dirs = [
          '/root', '/tmp', '/etc/selinux', '/etc/systemd/system', '/etc/yum.repos.d',
          '/etc/sudoers.d', '/etc/logrotate.d', '/etc/auto.master.d', '/etc/httpd/conf',
          '/var/log', '/var/www/html', '/usr/local/bin', '/usr/share/dict',
          '/opt/jboss/standalone/deployments', '/opt/jboss/standalone/log', '/opt/jboss/bin',
          '/opt/scripts', '/mnt/shares', '/mnt/shared_tmp', '/mnt/qa', '/mnt/iso', '/rhome',
        ];
        for (const d of [...dirs, ...(this._scenarioExtraDirs || [])]) {
          if (!this.vfs.getNode(d)) {
            try { this.vfs.createDirectory(d, true); } catch {}
          }
          if (d.startsWith('/home/aluno')) {
            const dn = this.vfs.getNode(d);
            if (dn) { dn.owner = 'aluno'; dn.group = 'aluno'; dn.permissions = 'rwxr-xr-x'; }
          }
        }
      } finally {
        this.vfs.sudoMode = prevSudo;
      }
      this.syncFilesToVfs();
      this.applyScenarioVfsMeta();
      if (this.bash && typeof this.bash.buildLocateSnapshot === 'function') {
        this.vfs.locateDb = this.bash.buildLocateSnapshot();
      }
    }

    applyScenarioVfsMeta() {
      if (!this.vfs) return;
      const prevSudo = this.vfs.sudoMode;
      this.vfs.sudoMode = true;
      try {
        // Ensure /home/aluno subtree is owned by aluno so non-root commands work naturally
        const fixOwner = (node, fullPath) => {
          if (!node) return;
          if (fullPath.startsWith('/home/aluno')) {
            if (!node._metaOwnerLocked) {
              node.owner = 'aluno';
              node.group = 'aluno';
            }
          }
          if (node.type === 'directory' && node.children) {
            for (const [nm, ch] of Object.entries(node.children)) {
              fixOwner(ch, `${fullPath}/${nm}`);
            }
          }
        };
        const alunoHome = this.vfs.getNode('/home/aluno');
        if (alunoHome) fixOwner(alunoHome, '/home/aluno');

        for (const [pathStr, meta] of Object.entries(this._scenarioVfsMeta || {})) {
          const n = this.vfs.getNode(pathStr);
          if (!n || !meta) continue;
          if (meta.size !== undefined) n.size = meta.size;
          if (meta.mtimeDaysAgo !== undefined) n.mtimeDaysAgo = meta.mtimeDaysAgo;
          if (meta.owner) { n.owner = meta.owner; n._metaOwnerLocked = true; }
          if (meta.group) n.group = meta.group;
          if (meta.permissions) n.permissions = meta.permissions;
        }
      } finally {
        this.vfs.sudoMode = prevSudo;
      }
    }

    hasVfsDir(pathStr) {
      if (!this.vfs) return false;
      const n = this.vfs.getNode(pathStr);
      return !!(n && n.type === 'directory');
    }

    hasVfsFile(pathStr) {
      if (!this.vfs) return false;
      const n = this.vfs.getNode(pathStr);
      return !!(n && n.type === 'file');
    }

    syncFileToVfs(path, content) {
      if (!this.vfs || !path || typeof path !== 'string' || !path.startsWith('/')) return;
      const prevSudo = this.vfs.sudoMode;
      this.vfs.sudoMode = true;
      try {
        const parts = path.split('/').filter(Boolean);
        if (parts.length > 1) {
          const parent = '/' + parts.slice(0, -1).join('/');
          if (!this.vfs.getNode(parent)) {
            try { this.vfs.createDirectory(parent, true); } catch {}
          }
        }
        const existing = this.vfs.getNode(path);
        const text = typeof content === 'string' ? content : String(content ?? '');
        if (!existing || existing.type === 'file') {
          const keepMeta = existing ? { size: existing.size, mtimeDaysAgo: existing.mtimeDaysAgo, owner: existing.owner, group: existing.group, _metaOwnerLocked: existing._metaOwnerLocked } : null;
          const unchanged = existing && existing.content === text;
          if (!unchanged) {
            this.vfs.writeFile(path, text);
            const updated = this.vfs.getNode(path);
            if (updated && path.startsWith('/home/aluno') && !(keepMeta && keepMeta._metaOwnerLocked)) {
              updated.owner = 'aluno';
              updated.group = 'aluno';
            }
          }
          if (existing && unchanged && keepMeta && keepMeta.size !== undefined) {
            existing.size = keepMeta.size;
          }
          this._vfsSyncedPaths.add(path);
        }
      } catch {} finally {
        this.vfs.sudoMode = prevSudo;
      }
    }

    syncFilesToVfs() {
      if (!this.vfs) return;
      for (const [k, v] of Object.entries(this.files)) {
        if (k.startsWith('/') && typeof v === 'string') {
          this.syncFileToVfs(k, v);
        }
      }
      this.vfs.currentPath = this.cwd || '/root';
    }

    syncVfsBackToSim() {
      if (!this.vfs) return;
      if (!this.flags.inEmergencyShell && this.vfs.currentPath) {
        this.cwd = this.vfs.currentPath;
      }
      const seen = new Set();
      const roots = ['/tmp', '/root', '/home', '/etc', '/opt', '/var/log', '/var/www', '/usr/local/bin', '/mnt', '/srv'];
      const walk = (node, fullPath) => {
        if (!node) return;
        if (node.type === 'file') {
          seen.add(fullPath);
          const content = node.content || '';
          if (this.files[fullPath] !== content) {
            this.files[fullPath] = content;
            this.onFileWritten(fullPath, true);
          }
          this._vfsSyncedPaths.add(fullPath);
        } else if (node.type === 'directory' && node.children) {
          for (const [name, child] of Object.entries(node.children)) {
            walk(child, fullPath === '/' ? '/' + name : `${fullPath}/${name}`);
          }
        }
      };
      const prevSudo = this.vfs.sudoMode;
      this.vfs.sudoMode = true;
      try {
        for (const r of roots) {
          const n = this.vfs.getNode(r);
          if (n) walk(n, r);
        }
      } finally {
        this.vfs.sudoMode = prevSudo;
      }
      for (const p of Array.from(this._vfsSyncedPaths)) {
        if (!seen.has(p) && roots.some((r) => p.startsWith(r + '/'))) {
          if (p in this.files && !p.startsWith('/proc/')) {
            delete this.files[p];
          }
          this._vfsSyncedPaths.delete(p);
        }
      }
    }

    getCompletions(partial) {
      if (!this.vfs) return [];
      this.vfs.currentPath = this.cwd || '/root';
      try { return this.vfs.getCompletions(partial); } catch { return []; }
    }

    resolveVfsPath(p) {
      if (!p) return this.cwd || '/root';
      if (this.vfs && typeof this.vfs.resolvePath === 'function') {
        this.vfs.currentPath = this.cwd || '/root';
        return this.vfs.resolvePath(p);
      }
      return p.startsWith('/') ? p : `${this.cwd === '/' ? '' : this.cwd}/${p}`;
    }

    runViaBash(cmd) {
      if (!this.bash || !this.vfs) {
        return {
          out: `bash: ${cmd.split(/\s+/)[0]}: command not found`,
          tone: 'err',
        };
      }
      this.syncFilesToVfs();
      this.vfs.sudoMode = (this.currentUser === 'root');
      this.vfs.currentPath = this.cwd || '/root';
      this.bash.envVars.USER = this.currentUser;
      this.bash.envVars.LOGNAME = this.currentUser;
      this.bash.envVars.HOSTNAME = this.host;
      this.bash.envVars.HOME = this.currentUser === 'root' ? '/root' : `/home/${this.currentUser}`;
      this.bash.shellVars.USER = this.bash.envVars.USER;
      this.bash.shellVars.HOME = this.bash.envVars.HOME;

      const res = this.bash.executeLine(cmd) || { output: '', code: 0 };
      this.syncVfsBackToSim();

      if (res.action === 'clear') return { action: 'clear', out: '', tone: 'out' };
      if (res.action === 'reset_env') return { out: 'Use o botão "Reset" acima do terminal para restaurar esta missão.', tone: 'info' };
      if (res.action === 'nano') {
        const fp = this.resolveVfsPath(res.filePath || 'untitled.txt');
        return { action: 'open-nano', editor: 'NANO', filepath: fp };
      }
      if (res.action === 'vim') {
        const fp = this.resolveVfsPath(res.filePath || 'untitled.txt');
        return { action: 'open-vim', editor: (res.editorMode || 'vim').toUpperCase(), filepath: fp };
      }
      if (res.action === 'less') {
        if (this._currentOpts && this._currentOpts.nonInteractive) {
          return { out: res.output || res.content || '', tone: res.type === 'error' ? 'err' : 'out' };
        }
        return {
          action: 'less',
          content: res.content || res.output || '',
          title: res.title || 'arquivo',
          pagerMode: res.pagerMode || 'less',
          out: res.code !== 0 ? (res.output || '') : '',
          tone: res.type === 'error' ? 'err' : 'out',
        };
      }

      const tone = res.type === 'error' || (res.code && res.code !== 0) ? 'err' : 'out';
      return {
        out: res.output || '',
        tone,
        historyCleared: !!res.historyCleared,
        rawAnsi: true,
      };
    }

    logErr(key, category, label, tip) {
      if (window.PG2.State && window.PG2.State.recordError) {
        window.PG2.State.recordError(key, category, label, tip);
      }
    }

    /* ---------- Helpers for Lesson Step Checks ---------- */
    cmdMatched(regex) {
      return this.cmdHistory.some((c) => regex.test(c));
    }

    getPart(dev) {
      for (const d of this.disks) {
        for (const p of d.parts) {
          if (p.name === dev) return p;
        }
      }
      return null;
    }

    hasPartition(dev) {
      return !!this.getPart(dev);
    }

    getActiveSwaps() {
      const list = [];
      for (const d of this.disks) {
        for (const p of d.parts) {
          if (p.fs === 'swap' && p.swapActive) list.push(p);
        }
      }
      return list;
    }

    fstabHasUuidFor(devPath) {
      const p = this.getPart(devPath);
      const lv = this.lvs[devPath];
      const uuid = (p && p.uuid) || (lv && lv.uuid);
      const text = this.files['/etc/fstab'] || '';
      if (uuid && text.includes(`UUID=${uuid}`)) return true;
      // Also allow generic UUID= with matching mountpoint/swap
      if (p && p.fs === 'swap') {
        const swapLines = text.split('\n').filter((l) => /^\s*UUID=\S+\s+(none|swap)\s+swap\b/.test(l));
        return swapLines.length >= 2;
      }
      if (p && p.fs && p.fs !== 'swap') {
        const rx = new RegExp(`^\\s*UUID=\\S+\\s+\\/\\S+\\s+${p.fs}\\b`, 'm');
        return rx.test(text);
      }
      if (lv && lv.mount) {
        const rx = new RegExp(`^\\s*UUID=\\S+\\s+${lv.mount.replace(/\//g, '\\/')}\\s+`, 'm');
        return rx.test(text);
      }
      return false;
    }

    getPrompt() {
      if (this.flags.inEmergencyShell) return this.flags.sysrootReady ? 'sh-5.2# ' : 'switch_root:/# ';
      if (this.bash && this.vfs) {
        this.vfs.currentPath = this.cwd || '/root';
        this.vfs.sudoMode = (this.currentUser === 'root');
        this.bash.envVars.USER = this.currentUser;
        this.bash.envVars.HOSTNAME = this.host;
        this.bash.envVars.HOME = this.currentUser === 'root' ? '/root' : `/home/${this.currentUser}`;
        return this.bash.formatPrompt();
      }
      const shortHost = this.host.split('.')[0];
      const dir = this.cwd === '/root' || this.cwd === `/home/${this.currentUser}` ? '~' : this.cwd.split('/').pop() || '/';
      const sym = this.currentUser === 'root' ? '#' : '$';
      return `[${this.currentUser}@${shortHost} ${dir}]${sym} `;
    }

    /* ---------- Interactive GRUB Callback ---------- */
    enterEmergencyFromGrub(kernelLine) {
      const hasInit = /init=\/bin\/bash/.test(kernelLine) && /\brw\b/.test(kernelLine);
      const hasRdBreak = /\brd\.break\b/.test(kernelLine);
      if (!hasInit && !hasRdBreak) {
        this.logErr('grub-param', 'Boot', 'Parâmetro GRUB inválido no reset de senha root', 'Use rd.break (oficial Red Hat) ou troque ro por rw init=/bin/bash.');
        return { ok: false, msg: 'Parâmetro inválido! Adicione "rd.break" (caminho oficial Red Hat) ou troque "ro" por "rw init=/bin/bash".' };
      }
      this.flags.inEmergencyShell = true;
      this.flags.sysrootReady = hasInit; // rd.break requer mount -o remount,rw /sysroot && chroot /sysroot!
      this.currentUser = 'root';
      this.cwd = '/';
      return {
        ok: true,
        output: hasRdBreak
          ? '✅ Boot interrompido no initramfs com rd.break (método oficial Red Hat)!\nPróximos passos:\n  1) mount -o remount,rw /sysroot\n  2) chroot /sysroot\n  3) passwd root (ou echo "..." | passwd --stdin root)\n  4) touch /.autorelabel\n  5) exit / reboot'
          : '✅ Inicializando kernel com rw init=/bin/bash (atalho aceito!).\nRaiz (/) já está montada em rw. Próximo passo: passwd, touch /.autorelabel e exec /sbin/init.',
      };
    }

    /* ---------- Real Reboot Simulation ---------- */
    simulateReboot() {
      const logs = [];
      let allOk = true;
      logs.push('[  OK  ] Stopped target Multi-User System.');
      logs.push('[  OK  ] Unmounted local filesystems.');
      logs.push('--- Booting Red Hat Enterprise Linux 10.0 (6.12.0-55.el10.x86_64) ---');

      // 1. Validate /etc/fstab mounts & swaps
      const fstabLines = (this.files['/etc/fstab'] || '')
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !l.startsWith('#'));

      // Reset non-root mounts & secondary swaps before re-mounting from fstab
      for (const d of this.disks) {
        for (const p of d.parts) {
          if (p.fs === 'swap' && p.name !== '/dev/sda2') {
            p.swapActive = false;
          }
        }
      }
      Object.values(this.lvs).forEach((lv) => {
        if (!lv.isSnapshot) lv.mounted = false;
      });

      for (const line of fstabLines) {
        const cols = line.split(/\s+/);
        if (cols.length < 4) {
          logs.push(`[FAILED] Linha malformada no /etc/fstab: "${line}" -> EMERGENCY MODE!`);
          allOk = false;
          continue;
        }
        const [src, mnt, fstype] = cols;
        if (src.startsWith('/dev/sd') && src !== '/dev/sda1' && src !== '/dev/sda2') {
          this.logErr('fstab-dev', 'Persistência', 'Usou /dev/sdX1 no /etc/fstab em vez de UUID=', 'Sempre pegue o UUID com blkid e escreva UUID=... no /etc/fstab.');
          logs.push(`[ WARN ] ${src} usa nome de device em vez de UUID= no /etc/fstab (arriscado no RHCSA!).`);
        }
        if (fstype === 'swap') {
          for (const d of this.disks) {
            for (const p of d.parts) {
              if (p.fs === 'swap' && (src === `UUID=${p.uuid}` || src === p.name || (p.name === '/dev/sdb1' && src.startsWith('UUID=')))) {
                p.swapActive = true;
                logs.push(`[  OK  ] Activated swap ${p.name} (${src}).`);
              }
            }
          }
        } else if (mnt !== '/') {
          let matchedLv = null;
          Object.entries(this.lvs).forEach(([path, lv]) => {
            if (!lv.isSnapshot && (src === `UUID=${lv.uuid}` || src === path || (lv.mount === mnt && src.startsWith('UUID=')))) {
              matchedLv = lv;
            }
          });
          if (matchedLv) {
            matchedLv.mounted = true;
            logs.push(`[  OK  ] Mounted ${mnt} (${matchedLv.fs}, ${src}).`);
          } else {
            for (const d of this.disks) {
              for (const p of d.parts) {
                if (p.fs && p.fs !== 'swap' && (src === `UUID=${p.uuid}` || src === p.name || (p.name === '/dev/sdb1' && src.startsWith('UUID=')))) {
                  p.mount = mnt;
                  logs.push(`[  OK  ] Mounted ${mnt} (${p.fs}, ${src}).`);
                }
              }
            }
          }
        }
      }

      // 2. Services persistence (ONLY enabled services survive!)
      Object.entries(this.services).forEach(([name, st]) => {
        if (st.enabled) {
          st.active = true;
          logs.push(`[  OK  ] Started ${name}.service (enabled).`);
        } else if (st.active) {
          st.active = false;
          logs.push(`[ WARN ] ${name}.service estava apenas started (NÃO enabled) -> ficou INACTIVE após reboot!`);
        }
      });

      // 3. Timers persistence
      Object.entries(this.timers).forEach(([name, st]) => {
        if (st.enabled) {
          st.active = true;
          logs.push(`[  OK  ] Started ${name} (enabled).`);
        } else {
          st.active = false;
          logs.push(`[ WARN ] ${name} não estava enabled -> ficou INACTIVE após reboot!`);
        }
      });

      // 4. SELinux check
      if (this.selinuxMode !== 'Enforcing') {
        logs.push('[ WARN ] SELinux voltou para Enforcing após reboot (setenforce 0 não persiste e é proibido!).');
        this.selinuxMode = 'Enforcing';
      } else {
        logs.push('[  OK  ] SELinux status: Enforcing.');
      }

      // 5. Return to root user cleanly
      this.currentUser = 'root';
      this.cwd = '/root';
      this.flags.rebootCount += 1;

      logs.push(`[  OK  ] Reached target ${this.defaultTarget}.`);
      logs.push(`Login pronto em ${this.host} (Persistência verificada!).`);
      return { ok: allOk, logs };
    }

    /* ---------- Execute Shell Command ---------- */
    run(rawInput, opts = {}) {
      this._currentOpts = opts || {};
      const cmd = rawInput.trim();
      if (!cmd) return { out: '', tone: 'out' };
      this.cmdHistory.push(cmd);

      // ---- TRILHA AVALIAÇÃO 04/01 (S1-01..S1-14): SHELL BASH REAL COMPLETO ----
      if (this.lesson && this.lesson.track === 'exam04') {
        if (/^(?:sudo\s+)?(apt|apt-get|dpkg|ufw|aptitude)\b/.test(cmd)) {
          const badCmd = cmd.replace(/^sudo\s+/, '').split(/\s+/)[0];
          this.logErr('debian-cmd', 'Distro RHEL', `Tentou usar "${badCmd}" no ambiente RHEL 10`, 'No Red Hat use dnf/rpm e firewall-cmd.');
          return { out: `bash: ${badCmd}: command not found (ambiente Red Hat Enterprise Linux 10)`, tone: 'err' };
        }
        if (/^(dd\s+.*of=\/dev\/(sda|vda)|rm\s+-[a-zA-Z]*r[a-zA-Z]*f[a-zA-Z]*\s+\/(\s*$|etc\b|var\b|usr\b|boot\b))/.test(cmd)) {
          this.logErr('destructive-host-target', 'Destrutivo', `Comando destrutivo bloqueado: "${cmd}"`, 'Nunca rode rm -rf em / ou pastas do sistema.');
          return { out: '🛑 BLOQUEIO DE SEGURANÇA DO SANDBOX: alvo crítico do sistema protegido.', tone: 'err' };
        }
        if (/^man\s+/.test(cmd)) {
          const key = cmd.replace(/^man\s+(?:\d+\s+)?/, '').trim();
          const page = window.PG2.MAN_PAGES[key];
          if (page) {
            if (this._currentOpts.nonInteractive) return { out: page, tone: 'info' };
            return { action: 'less', content: page, title: `man ${key}`, pagerMode: 'less', out: '', tone: 'info' };
          }
          return { out: `Nenhuma página de manual para '${key}'. Tente: man ls, man find, man grep, man awk, man sed, man sort, man uniq, man cut, man wc, man tee`, tone: 'warn' };
        }
        if (/\s--help\b/.test(cmd) && !cmd.includes('|') && !cmd.includes('>')) {
          const base = cmd.split(/\s+/)[0];
          const page = window.PG2.MAN_PAGES[base];
          return {
            out: page ? `Uso rápido (${base} --help):\n${page}` : `Usage: ${base} [OPTION]... [FILE]...\nUse 'man ${base}' para ver opções e exemplos.`,
            tone: 'info',
          };
        }
        if (/^(vim|vi|nano)(?:\s+(\S+))?$/.test(cmd)) {
          const m = cmd.match(/^(vim|vi|nano)(?:\s+(\S+))?$/);
          this.flags.usedAnyEditor = true;
          const fp = this.resolveVfsPath((m && m[2]) || 'untitled.txt');
          if (this._currentOpts.nonInteractive) return { out: `${m[1].toUpperCase()} aberto em ${fp} (modo demo).`, tone: 'info' };
          return m[1] === 'nano'
            ? { action: 'open-nano', editor: 'NANO', filepath: fp }
            : { action: 'open-vim', editor: m[1].toUpperCase(), filepath: fp };
        }
        if (/^tail\s+.*-f\b/.test(cmd)) {
          const tokens = cmd.trim().split(/\s+/);
          const f = tokens[tokens.length - 1];
          const resolved = this.resolveVfsPath(f);
          const node = this.vfs ? this.vfs.getNode(resolved) : null;
          const raw = node && node.type === 'file' ? (node.content || '') : this.files[resolved];
          if (raw === undefined) return { out: `tail: cannot open '${f}': No such file or directory`, tone: 'err' };
          const lines = raw.trimEnd().split('\n').slice(-6).join('\n');
          return { out: `${lines}\n--- (acompanhando ${f} em tempo real · Ctrl+C para sair) ---`, tone: 'ok' };
        }
        if (cmd === 'help' || cmd === '?') {
          return {
            out: 'Comandos principais da Avaliação 04/01 (Semana 01 Linux):\n' +
              '  FHS & Nav:   pwd, cd, cd -, cd ~, ls -lahR, tree\n' +
              '  Arquivos:    mkdir -p, touch, cp -r, cp -p, mv, rm -ri, rmdir\n' +
              '  Busca:       find (-name/-iname/-type/-size/-mtime/-user/-exec), locate (-i), updatedb\n' +
              '  Leitura:     cat, less, head -n, tail -n, tail -f, wc -l\n' +
              '  Filtros:     grep (-i/-v/-n/-c/-r/-E/-A/-B), awk (-F, $1..$NF, NR, &&), sed, sort (-n/-r/-k), uniq -c, cut -d -f\n' +
              '  Fluxo:       >, >>, 2>, 2>&1, &>, /dev/null, |, tee\n' +
              '  Ajuda:       man <comando>, <comando> --help',
            tone: 'info',
          };
        }
        return this.runViaBash(cmd);
      }

      const isBashCompound = /^(for|while|until|if|case)\b/.test(cmd) || (cmd.includes('\n') && !cmd.includes('<<'));
      if (isBashCompound) {
        return this.runViaBash(cmd);
      }

      // Handle chained commands with && or ; (but NOT inside heredoc, quotes, awk, sed, echo or find -exec \;)
      if (!cmd.includes('<<') && !cmd.includes('-exec') && !cmd.includes('awk') && !cmd.includes('sed ') && !cmd.includes('echo ') && (cmd.includes(' && ') || cmd.includes(' ; '))) {
        const parts = cmd.split(/\s*(?:&&|;)\s*/);
        const outputs = [];
        let lastTone = 'ok';
        for (const p of parts) {
          if (!p.trim()) continue;
          const res = this.runSingle(p.trim());
          if (res.action) return res; // open modal etc.
          if (res.out) outputs.push(res.out);
          if (res.tone === 'err') { lastTone = 'err'; break; }
          if (res.tone) lastTone = res.tone;
        }
        return { out: outputs.join('\n'), tone: lastTone };
      }

      return this.runSingle(cmd);
    }

    runSingle(cmd) {
      // Emergency shell commands (Q15 GRUB)
      if (this.flags.inEmergencyShell) {
        if (/^mount\s+-o\s+remount,rw\s+\/sysroot/.test(cmd)) {
          this.flags.sysrootRemounted = true;
          return { out: '/sysroot remontado em modo leitura/escrita (rw). Agora rode: chroot /sysroot', tone: 'ok' };
        }
        if (/^chroot\s+\/sysroot/.test(cmd)) {
          this.flags.sysrootReady = true;
          return { out: 'Ambiente chroot /sysroot ativo (sh-5.2#). Agora altere a senha root (passwd) e rode touch /.autorelabel.', tone: 'ok' };
        }
        if (/^passwd(\s+root)?$/.test(cmd)) {
          if (!this.flags.sysrootReady) {
            this.logErr('grub-ro', 'Boot', 'Tentou passwd antes de remount,rw /sysroot e chroot /sysroot', 'No rd.break, rode mount -o remount,rw /sysroot e chroot /sysroot primeiro.');
            return { out: '❌ /sysroot ainda está somente leitura (ro)! Rode primeiro: mount -o remount,rw /sysroot && chroot /sysroot', tone: 'err' };
          }
          this.rootPassword = 'compedel@777';
          return { out: 'Changing password for user root.\nNew password: ***********\nRetype new password: ***********\npasswd: all authentication tokens updated successfully (compedel@777).', tone: 'ok' };
        }
        if (/echo\s+["']?([^"'\s]+)["']?\s*\|\s*passwd\s+--stdin\s+root/.test(cmd)) {
          if (!this.flags.sysrootReady) {
            this.logErr('grub-ro', 'Boot', 'Tentou passwd antes de remount,rw /sysroot e chroot /sysroot', 'No rd.break, rode mount -o remount,rw /sysroot e chroot /sysroot primeiro.');
            return { out: '❌ /sysroot ainda está somente leitura (ro)! Rode primeiro: mount -o remount,rw /sysroot && chroot /sysroot', tone: 'err' };
          }
          const m = cmd.match(/echo\s+["']?([^"'\s]+)["']?\s*\|\s*passwd\s+--stdin\s+root/);
          this.rootPassword = m[1];
          return { out: `Changing password for user root.\npasswd: all authentication tokens updated successfully.`, tone: 'ok' };
        }
        if (/^touch\s+\/\.autorelabel/.test(cmd)) {
          this.flags.autorelabelSet = true;
          return { out: 'Arquivo /.autorelabel criado! O SELinux re-etiquetará /etc/shadow no próximo boot.', tone: 'ok' };
        }
        if (/^(exec\s+\/sbin\/init|reboot(\s+-f)?|sync;.*reboot)/.test(cmd)) {
          if (!this.flags.autorelabelSet) {
            this.logErr('grub-relabel', 'Segurança', 'Reiniciou após reset de senha SEM touch /.autorelabel', 'Sempre crie touch /.autorelabel antes de reiniciar para o SELinux aceitar /etc/shadow.');
            return {
              out: '❌ ERRO CRÍTICO DE SELINUX!\nVocê reiniciou SEM criar /.autorelabel!\nApós o boot, o contexto de /etc/shadow está inválido e o login root FALHA.\nRode: touch /.autorelabel  e depois  reboot (ou exec /sbin/init)',
              tone: 'err',
            };
          }
          this.flags.inEmergencyShell = false;
          this.flags.grubCompleted = true;
          this.flags.rebootCount += 1;
          return {
            out: '*** Warning -- SELinux targeted policy relabel is required.\n*** Relabeling could take a very long time... 100% DONE!\n[  OK  ] Sistema reiniciado com sucesso!\n[  OK  ] Login root validado com a nova senha (SELinux Enforcing).',
            tone: 'ok',
          };
        }
        if (/^exit$/.test(cmd)) {
          return { out: 'Saindo do chroot. Agora finalize com: reboot  ou  exec /sbin/init', tone: 'info' };
        }
      }

      // Special Demo helpers for Q15 GRUB
      if (cmd === 'grub-sim-rdbreak') {
        this.flags.inEmergencyShell = true;
        this.flags.sysrootReady = false;
        return { out: 'GRUB editado com rd.break -> Ctrl+X -> Initramfs (switch_root:/#).', tone: 'ok' };
      }
      if (cmd === 'grub-sim-edit') {
        this.flags.inEmergencyShell = true;
        this.flags.sysrootReady = true;
        return { out: 'GRUB editado com rw init=/bin/bash -> Ctrl+X -> Shell de emergência root ativo (sh-5.2#).', tone: 'ok' };
      }

      // ---- RED HAT (RHEL 10) GUARD: BLOCK DEBIAN/UBUNTU COMMANDS ----
      if (/^(?:sudo\s+)?(apt|apt-get|dpkg|ufw|aptitude)\b/.test(cmd)) {
        const badCmd = cmd.replace(/^sudo\s+/, '').split(/\s+/)[0];
        this.logErr('debian-cmd', 'Distro RHEL', `Tentou usar "${badCmd}" (Debian/Ubuntu) no RHEL 10`, 'No Red Hat use dnf/rpm para pacotes e firewall-cmd para firewall.');
        return {
          out: `bash: ${badCmd}: command not found\n🎩 VOCÊ ESTÁ NO RED HAT ENTERPRISE LINUX 10 (RHEL 10 — PROVA RHCSA)!\nEsqueça comandos Debian/Ubuntu aqui:\n  • Pacotes/Repos: use 'dnf' (install, provides, search, repolist) e 'rpm' (-qa, -qi, -qc, -qf, -V)\n  • Firewall: use 'firewall-cmd' (--permanent --add-port / --add-service + --reload)\n  • Apache: o pacote e serviço chamam 'httpd' (não apache2)!`,
          tone: 'err',
        };
      }

      // ---- SAFETY GUARD: BLOCK DESTRUCTIVE TARGETS ON SYSTEM DISK / ROOT ----
      if (/^(dd\s+.*of=\/dev\/(sda|vda|nvme0n1)|(?:mkfs\.\w+|fdisk|parted|wipefs)\s+\/dev\/(sda|vda)\b|rm\s+-[a-zA-Z]*r[a-zA-Z]*f[a-zA-Z]*\s+\/(\s*$|etc\b|var\b|usr\b|boot\b))/.test(cmd)) {
        this.logErr('destructive-host-target', 'Destrutivo', `Comando destrutivo bloqueado contra disco/diretório crítico: "${cmd}"`, 'Em laboratório e produção, restrinja dd/mkfs/parted/rm exclusivamente a discos ou diretórios descartáveis (/dev/vdb, /dev/sdb, /tmp/lab).');
        return {
          out: `🛑 BLOQUEIO DE SEGURANÇA DO SANDBOX!\nO alvo especificado pertence ao disco do SO ou diretório crítico do sistema.\nUse apenas dispositivos descartáveis do cenário (ex: /dev/sdb, /dev/vdb, /tmp/lab.img).`,
          tone: 'err',
        };
      }

      // ---- GENERIC --help SUPPORT ----
      if (/\s--help\b/.test(cmd)) {
        const base = cmd.split(/\s+/)[0];
        const page = window.PG2.MAN_PAGES[base];
        return {
          out: page ? `Uso rápido (${base} --help):\n${page}` : `Usage: ${base} [OPTION]... [FILE]...\nAjuda resumida exibida via --help (RHEL 10). Para detalhes completos, use 'man ${base}'.`,
          tone: 'info',
        };
      }

      // ---- INFO & /usr/share/doc ----
      if (/^info\s+(\S+)/.test(cmd)) {
        const topic = cmd.match(/^info\s+(\S+)/)[1];
        return {
          out: `File: ${topic}.info,  Node: Top  (Documentação local GNU Info — RHEL 10)\nUse 'man ${topic}' ou explore exemplos em /usr/share/doc/${topic}/.`,
          tone: 'info',
        };
      }
      if (/^ls\s+.*\/usr\/share\/doc/.test(cmd)) {
        return {
          out: 'chrony-4.5/  coreutils-9.5/  httpd-2.4.62/  lvm2-2.03/  openssh-9.9/  selinux-policy/  systemd-256/\nDica: leia READMEs e exemplos oficiais offline dentro de /usr/share/doc/.',
          tone: 'out',
        };
      }

      // ---- VISUDO -f (SAFE EDITOR + SYNTAX VALIDATION + 0440) ----
      if (/^visudo\s+-f\s+(\S+)/.test(cmd)) {
        const target = cmd.match(/^visudo\s+-f\s+(\S+)/)[1];
        this.fileModes[target] = '0440';
        return this._currentOpts.nonInteractive ? { out: `Editor VISUDO aberto para ${target} (modo demo).`, tone: 'info' } : { action: 'open-vim', editor: 'VISUDO', filepath: target };
      }

      // ---- SAFE CRONTAB APPEND: (crontab -l; echo "...") | crontab - ----
      if (/^\(\s*crontab\s+-l.*echo\s+(.+?)\s*\)\s*\|\s*crontab\s+(?:-u\s+(\S+)\s+)?-/.test(cmd)) {
        const m = cmd.match(/echo\s+(.+?)\s*\)\s*\|\s*crontab\s+(?:-u\s+(\S+)\s+)?-/);
        const line = m[1].replace(/^["']|["']$/g, '').trim();
        const u = m[2] || this.currentUser;
        const prev = (this.crontabs[u] || '').trimEnd();
        this.crontabs[u] = (prev ? prev + '\n' : '') + line + '\n';
        return { out: `✅ Crontab de '${u}' atualizado PRESERVANDO os jobs anteriores!`, tone: 'ok' };
      }

      // ---- NICE / RENICE / PS NI ----
      if (/^nice\s+-n\s+(-?\d+)\s+(.+)/.test(cmd)) {
        const m = cmd.match(/^nice\s+-n\s+(-?\d+)\s+(.+)/);
        const ni = Math.max(-20, Math.min(19, parseInt(m[1], 10)));
        const pid = 6100 + Object.keys(this.procNice).length;
        this.procNice[pid] = ni;
        this.bgJobs.push({ id: this.bgJobs.length + 1, pid, cmd: m[2].replace(/\s*&$/, ''), state: 'Running', nohup: false, nice: ni });
        return { out: `[${this.bgJobs.length}] ${pid}  (iniciado com niceness NI=${ni}; não impõe teto rígido de CPU, apenas peso no agendador)`, tone: 'ok' };
      }
      if (/^renice\s+(?:-n\s+)?(-?\d+)\s+-p\s+(\d+)/.test(cmd)) {
        const m = cmd.match(/^renice\s+(?:-n\s+)?(-?\d+)\s+-p\s+(\d+)/);
        const ni = Math.max(-20, Math.min(19, parseInt(m[1], 10)));
        const pid = parseInt(m[2], 10);
        const old = this.procNice[pid] ?? 0;
        this.procNice[pid] = ni;
        return { out: `${pid} (process ID) old priority ${old}, new priority ${ni}`, tone: 'ok' };
      }
      if (/^ps\s+-eo\s+.*ni/.test(cmd)) {
        const lines = ['  PID  NI PRI COMMAND'];
        Object.entries(this.procNice).forEach(([pid, ni]) => {
          lines.push(`${String(pid).padStart(5)} ${String(ni).padStart(3)} ${String(20 + ni).padStart(3)} worker-${pid}`);
        });
        return { out: lines.join('\n'), tone: 'out' };
      }

      // ---- PARTED (GPT CREATE / DELETE) & UDEVADM SETTLE ----
      if (/^udevadm\s+settle\b/.test(cmd)) {
        this.flags.udevSettled = true;
        return { out: 'Eventos udev sincronizados com o kernel.', tone: 'ok' };
      }
      if (/^parted\s+(?:-s\s+)?(\/dev\/\S+)\s+(.+)/.test(cmd)) {
        const m = cmd.match(/^parted\s+(?:-s\s+)?(\/dev\/\S+)\s+(.+)/);
        const dev = m[1], sub = m[2].trim();
        const disk = this.disks.find((d) => d.name === dev);
        if (!disk) return { out: `Error: Could not stat device ${dev} - No such file or directory.`, tone: 'err' };
        if (/^mklabel\s+gpt\b/.test(sub)) {
          disk.table = 'GPT';
          return { out: `Tabela de partições GPT criada em ${dev} (disco descartável de laboratório).`, tone: 'ok' };
        }
        if (/^mkpart\b/.test(sub)) {
          if (disk.table !== 'GPT') disk.table = 'GPT';
          const num = disk.parts.length + 1;
          const pName = `${dev}${num}`;
          const isVfat = /fat|vfat/i.test(sub);
          const pType = isVfat ? 'Microsoft basic data' : 'Linux filesystem';
          disk.parts.push({ name: pName, size: '500M', type: pType, fs: null, mount: null, uuid: `gpt-${num}-${Math.random().toString(16).slice(2, 6)}` });
          return { out: `Partição GPT ${pName} criada em ${dev}. Execute 'udevadm settle' ou 'partprobe ${dev}'.`, tone: 'ok' };
        }
        if (/^rm\s+(\d+)/.test(sub)) {
          const idx = parseInt(sub.match(/^rm\s+(\d+)/)[1], 10) - 1;
          if (!disk.parts[idx]) return { out: `Error: Partition ${idx + 1} doesn't exist.`, tone: 'err' };
          const removed = disk.parts.splice(idx, 1)[0];
          return { out: `Partição ${removed.name} removida de ${dev}.`, tone: 'ok' };
        }
        if (/^print\b/.test(sub)) {
          const rows = [`Model: Virtio Block Device (${dev}) · Partition Table: ${disk.table || 'gpt'}`];
          disk.parts.forEach((p, i) => rows.push(` ${i + 1}   ${p.name}   ${p.size}   ${p.fs || 'unformatted'}   ${p.type}`));
          return { out: rows.join('\n'), tone: 'out' };
        }
      }

      // ---- MKFS.VFAT & VFAT MOUNT ----
      if (/^mkfs\.vfat\s+(?:-[^\s]+\s+)*(\/dev\/\S+)/.test(cmd)) {
        const dev = cmd.match(/(\/dev\/\S+)/)[1];
        const part = this.getPart(dev);
        if (!part) return { out: `mkfs.vfat: ${dev}: No such file or directory`, tone: 'err' };
        part.fs = 'vfat';
        if (!part.uuid) part.uuid = 'VFAT-4A2B';
        return { out: `mkfs.fat 4.2 (RHEL 10)\nFilesystem VFAT criado em ${dev} (UUID=${part.uuid}).`, tone: 'ok' };
      }

      // ---- VGEXTEND (EXPAND FULL VG WITH NEW PV) ----
      if (/^vgextend\s+(\S+)\s+(\/dev\/\S+)/.test(cmd)) {
        const m = cmd.match(/^vgextend\s+(\S+)\s+(\/dev\/\S+)/);
        const vgName = m[1], pvDev = m[2];
        if (!this.vgs[vgName]) return { out: `Volume group "${vgName}" not found.`, tone: 'err' };
        if (!this.pvs.includes(pvDev)) return { out: `Device ${pvDev} not initialized as PV. Run 'pvcreate ${pvDev}' first.`, tone: 'err' };
        this.vgs[vgName].freeMb = (this.vgs[vgName].freeMb || 0) + 2048;
        this.vgs[vgName].sizeMb = (this.vgs[vgName].sizeMb || 0) + 2048;
        if (!this.vgs[vgName].pvs) this.vgs[vgName].pvs = [];
        if (!this.vgs[vgName].pvs.includes(pvDev)) this.vgs[vgName].pvs.push(pvDev);
        return { out: `Volume group "${vgName}" successfully extended (+2048M livres via ${pvDev}).`, tone: 'ok' };
      }

      // ---- SHOWMOUNT & MANUAL NFS MOUNT ----
      if (/^showmount\s+-e\s+(\S+)/.test(cmd)) {
        const srv = cmd.match(/^showmount\s+-e\s+(\S+)/)[1];
        return { out: `Export list for ${srv}:\n/srv/nfs/shared 10.129.203.0/24\n/shares/remote  10.129.203.0/24`, tone: 'out' };
      }
      if (/^mount\s+(?:-t\s+nfs4?\s+)?(\S+:\S+)\s+(\S+)/.test(cmd)) {
        const m = cmd.match(/^mount\s+(?:-t\s+nfs4?\s+)?(\S+:\S+)\s+(\S+)/);
        const src = m[1], dest = m[2];
        if (!this.nfsMounts.find((x) => x.dest === dest)) {
          this.nfsMounts.push({ src, dest });
        }
        this.flags.nfsMountedOnce = true;
        return { out: `Compartilhamento NFS ${src} montado em ${dest} (vers=4.2).`, tone: 'ok' };
      }
      if (/^mount\s+-t\s+vfat\s+(\/dev\/\S+)\s+(\S+)/.test(cmd)) {
        const m = cmd.match(/^mount\s+-t\s+vfat\s+(\/dev\/\S+)\s+(\S+)/);
        const dev = m[1], dest = m[2];
        const part = this.getPart(dev);
        if (!part || part.fs !== 'vfat') return { out: `mount: ${dest}: wrong fs type (formate ${dev} com mkfs.vfat primeiro).`, tone: 'err' };
        part.mount = dest;
        if (!this.vfatMounts.includes(dest)) this.vfatMounts.push(dest);
        this.flags.vfatMountedOnce = true;
        return { out: `Filesystem VFAT ${dev} montado em ${dest}.`, tone: 'ok' };
      }

      // ---- PERSISTENT JOURNAL (M31) & EMERGENCY JOURNALCTL -xb (M67) ----
      if (/^mkdir\s+-p\s+\/var\/log\/journal/.test(cmd)) {
        this.files['/var/log/journal/.dir'] = 'created';
        return { out: 'Diretório /var/log/journal criado. Execute systemd-tmpfiles e reinicie systemd-journald.', tone: 'ok' };
      }
      if (/^systemd-tmpfiles\s+--create\s+--prefix\s+\/var\/log\/journal/.test(cmd)) {
        this.journalPersistent = true;
        return { out: 'Permissões e ACLs do grupo systemd-journal aplicadas em /var/log/journal.', tone: 'ok' };
      }
      if (/^systemctl\s+restart\s+systemd-journald/.test(cmd)) {
        if (this.files['/var/log/journal/.dir'] || (this.files['/etc/systemd/journald.conf'] || '').includes('Storage=persistent')) {
          this.journalPersistent = true;
        }
        this.flags.journalRestarted = true;
        return { out: `systemd-journald reiniciado (${this.journalPersistent ? 'armazenamento PERSISTENTE em /var/log/journal ativo!' : 'atenção: Storage ainda volátil em /run/log/journal'}).`, tone: this.journalPersistent ? 'ok' : 'warn' };
      }
      if (/^journalctl\s+--disk-usage/.test(cmd)) {
        return { out: this.journalPersistent ? 'Archived and active journals take up 16.0M in the file system (/var/log/journal — PERSISTENTE).' : 'Archived and active journals take up 8.0M in the file system (/run/log/journal — VOLÁTIL, some no reboot!).', tone: this.journalPersistent ? 'ok' : 'warn' };
      }
      if (/^journalctl\s+-xb\b/.test(cmd)) {
        if (this.fstabBroken) {
          return { out: 'Dec 17 10:01:02 node1 systemd[1]: Timed out waiting for device /dev/disk/by-uuid/DEAD-BEEF-9999.\nDec 17 10:01:02 node1 systemd[1]: Dependency failed for /mnt/quebrado.\nDec 17 10:01:02 node1 systemd[1]: Dependency failed for Local File Systems.\nDec 17 10:01:02 node1 systemd[1]: You are in emergency mode. Corrija /etc/fstab e teste com mount -a!', tone: 'err' };
        }
        return { out: 'Dec 17 10:02:11 node1 systemd[1]: Reached target Local File Systems.\nDec 17 10:02:14 node1 systemd[1]: Startup finished cleanly (0 falhas no boot atual).', tone: 'ok' };
      }

      // ---- SELINUX MODES (ENFORCING/PERMISSIVE), BOOLEANS, FCONTEXT & AUSEARCH ----
      if (/^setenforce\s+(0|1|Permissive|Enforcing)$/i.test(cmd)) {
        const val = cmd.split(/\s+/)[1].toLowerCase();
        if (val === '0' || val === 'permissive') {
          this.selinuxMode = 'Permissive';
          this.flags.usedPermissiveDiag = true;
          return { out: 'SELinux alterado TEMPORARIAMENTE para Permissive (apenas diagnóstico de AVC!). Lembre-se de corrigir a regra e voltar para Enforcing com setenforce 1.', tone: 'warn' };
        }
        this.selinuxMode = 'Enforcing';
        return { out: 'SELinux retornado para Enforcing (proteção ativa!).', tone: 'ok' };
      }
      if (/^getsebool\s+/.test(cmd)) {
        const arg = cmd.replace(/^getsebool\s+/, '').trim();
        if (arg.startsWith('-a')) {
          const filterM = arg.match(/\|\s*grep\s+(?:-i\s+)?(\S+)/);
          const needle = filterM ? filterM[1].toLowerCase() : '';
          const lines = Object.entries(this.selinuxBooleans)
            .filter(([k]) => !needle || k.toLowerCase().includes(needle))
            .map(([k, v]) => `${k} --> ${v ? 'on' : 'off'}`);
          return { out: lines.join('\n') || '(nenhum boolean encontrado)', tone: 'out' };
        }
        const key = arg.split(/\s+/)[0];
        if (key in this.selinuxBooleans) {
          return { out: `${key} --> ${this.selinuxBooleans[key] ? 'on' : 'off'}`, tone: 'out' };
        }
        return { out: `Error getting active value for ${key}`, tone: 'err' };
      }
      if (/^setsebool\s+/.test(cmd)) {
        const persist = /\s-P\b/.test(cmd);
        const parts = cmd.replace(/^setsebool\s+(?:-P\s+)?/, '').trim().split(/\s+/);
        const key = parts[0], val = parts[1];
        if (!key || !/^(on|off|1|0)$/.test(val || '')) {
          return { out: 'Uso: setsebool -P <boolean> <on|off>', tone: 'err' };
        }
        const on = val === 'on' || val === '1';
        this.selinuxBooleans[key] = on;
        if (persist) {
          this.flags.selinuxBoolPersisted[key] = on;
          return { out: `Boolean '${key}' definido como '${on ? 'on' : 'off'}' PERSISTENTEMENTE (-P).`, tone: 'ok' };
        }
        this.logErr('selinux-bool-volatile', 'Persistência', `Executou setsebool ${key} sem -P`, 'Sem a flag -P, a mudança do boolean SELinux some após o reboot!');
        return { out: `⚠️ Boolean '${key}' definido como '${on ? 'on' : 'off'}' APENAS EM RUNTIME (sem -P — será perdido no reboot!).`, tone: 'warn' };
      }
      if (/^ausearch\s+-m\s+AVC/i.test(cmd)) {
        return { out: `type=AVC msg=audit(1797533400.112:419): avc:  denied  { name_connect } for  pid=4912 comm="httpd" dest=8080 scontext=system_u:system_r:httpd_t:s0 tcontext=system_u:object_r:http_cache_port_t:s0 tclass=tcp_socket permissive=${this.selinuxMode === 'Permissive' ? 1 : 0}`, tone: 'warn' };
      }
      if (/^semanage\s+fcontext\s+-[am]\s+-t\s+(\S+)\s+["']?([^"'\s]+)["']?/.test(cmd)) {
        const m = cmd.match(/^semanage\s+fcontext\s+-[am]\s+-t\s+(\S+)\s+["']?([^"'\s]+)["']?/);
        this.selinuxFcontexts[m[2]] = m[1];
        return { out: `Regra persistente fcontext registrada: ${m[2]} -> ${m[1]}. Agora aplique no disco com 'restorecon -Rv <diretório>'.`, tone: 'ok' };
      }

      // ---- IPV6 SUPPORT IN IP / PING / NMCLI ----
      if (/^ip\s+-6\s+(addr|a)\b/.test(cmd)) {
        return { out: `2: ${this.network.iface || 'ens192'}: <BROADCAST,MULTICAST,UP,LOWER_UP>\n    inet6 ${this.network.ipv6 || 'fd00:10:129::120/64'} scope global noprefixroute\n    inet6 fe80::5054:ff:fe12:3456/64 scope link`, tone: 'out' };
      }
      if (/^ip\s+-6\s+(route|r)\b/.test(cmd)) {
        return { out: `fd00:10:129::/64 dev ${this.network.iface || 'ens192'} proto kernel metric 100\ndefault via ${this.network.gw6 || 'fd00:10:129::1'} dev ${this.network.iface || 'ens192'} proto static metric 100`, tone: 'out' };
      }
      if (/^ping\s+-6\s+|^ping6\s+/.test(cmd)) {
        const target = cmd.split(/\s+/).pop();
        return { out: `PING ${target} (${target}) 56 data bytes\n64 bytes from ${target}: icmp_seq=1 ttl=64 time=0.38 ms\n--- ${target} ping statistics ---\n1 packets transmitted, 1 received, 0% packet loss`, tone: 'ok' };
      }

      // ---- READELF (SAFE STATIC ALTERNATIVE TO LDD) & LOGROTATE -d & ATRM & GPG -d ----
      if (/^readelf\s+-[dhls]+\s+(\S+)/.test(cmd)) {
        const bin = cmd.match(/^readelf\s+-[dhls]+\s+(\S+)/)[1];
        return { out: `Inspeção ESTÁTICA segura (readelf não executa o binário ${bin}!):\n  0x0000000000000001 (NEEDED) Shared library: [libc.so.6]\n  0x0000000000000001 (NEEDED) Shared library: [libssl.so.3]\n  0x0000000000000001 (NEEDED) Shared library: [libappcore.so.1]`, tone: 'ok' };
      }
      if (/^logrotate\s+-d\s+(\S+)/.test(cmd)) {
        const cfg = cmd.match(/^logrotate\s+-d\s+(\S+)/)[1];
        if (!this.files[cfg]) return { out: `error: stat of ${cfg} failed: No such file or directory`, tone: 'err' };
        this.flags.logrotateDryRun = true;
        return { out: `WARNING: logrotate in debug mode (-d) does nothing except printing debug messages!\nreading config file ${cfg}\nconsidering log /var/log/app/app.log\n  log needs rotating -> postrotate script would run safely.`, tone: 'ok' };
      }
      if (/^atrm\s+(\d+)/.test(cmd)) {
        const id = parseInt(cmd.match(/^atrm\s+(\d+)/)[1], 10);
        const before = this.atJobs.length;
        this.atJobs = this.atJobs.filter((j) => j.id !== id);
        return this.atJobs.length < before
          ? { out: `Job 'at' #${id} cancelado e removido da fila.`, tone: 'ok' }
          : { out: `Cannot find jobid ${id}`, tone: 'err' };
      }
      if (/^gpg\s+-d\s+(\S+)/.test(cmd)) {
        const f = cmd.match(/^gpg\s+-d\s+(\S+)/)[1];
        const orig = f.replace(/\.gpg$/, '');
        if (!this.files[f] && !this.files[orig]) return { out: `gpg: can't open '${f}': No such file or directory`, tone: 'err' };
        return { out: `gpg: AES256.CFB encrypted data (senha informada interativamente — fora do histórico!)\n${this.files[orig] || 'DB_PASS=S3nhaSeguraRHEL10'}`, tone: 'ok' };
      }
      if (/^sysctl\s+--system\b/.test(cmd)) {
        this.flags.sysctlApplied = true;
        const confs = Object.keys(this.files).filter((k) => k.startsWith('/etc/sysctl.d/') && k.endsWith('.conf'));
        confs.forEach((c) => {
          if ((this.files[c] || '').includes('ip_forward') && /=\s*1/.test(this.files[c])) {
            this.files['/proc/sys/net/ipv4/ip_forward'] = '1\n';
          }
        });
        return { out: `* Applying ${confs.join(', ') || '/etc/sysctl.d/*.conf'} ...\nnet.ipv4.ip_forward = ${(this.files['/proc/sys/net/ipv4/ip_forward'] || '0').trim()}`, tone: 'ok' };
      }

      // ---- SED -i.bak & ANCHORED COMMENT STRIPPING ----
      if (/^sed\s+-i(?:\.(\S+))?\s+/.test(cmd)) {
        const iMatch = cmd.match(/^sed\s+-i(?:\.(\S+))?\s+(?:-e\s+)?(.+)\s+(\S+)$/);
        if (iMatch) {
          const bakExt = iMatch[1];
          const expr = iMatch[2].trim().replace(/^["']|["']$/g, '');
          const path = iMatch[3];
          if ((this.fileAttrs[path] || '').includes('i')) {
            return { out: `sed: não foi possível alterar ${path}: Operation not permitted (arquivo imutável +i! Use chattr -i).`, tone: 'err' };
          }
          if (!this.files[path]) return { out: `sed: can't read ${path}: No such file or directory`, tone: 'err' };

          if (bakExt) {
            this.files[`${path}.${bakExt}`] = this.files[path];
            if (bakExt === 'bak') this.flags.sedBackupDone = true;
          }

          const anchoredDel = /^\/\^(?:\[\[:space:\]\]|\\s)?\*?#\/d$/.test(expr);
          const unanchoredDel = /^\/#\/d$/.test(expr);
          const subM = expr.match(/^s\/([^/]+)\/([^/]*)\/(g?)$/);

          if (anchoredDel) {
            this.files[path] = this.files[path]
              .split('\n')
              .filter((l) => !/^\s*#/.test(l) && l.trim() !== '')
              .join('\n') + '\n';
            this.onFileWritten(path);
            return {
              out: `${bakExt ? `Backup salvo em ${path}.${bakExt} e ` : ''}linhas comentadas (^# com espaços opcionais) removidas de ${path} preservando comentários inline!`,
              tone: 'ok',
            };
          }
          if (unanchoredDel) {
            this.files[path] = this.files[path]
              .split('\n')
              .filter((l) => !l.includes('#') && l.trim() !== '')
              .join('\n') + '\n';
            this.onFileWritten(path);
            this.logErr('sed-unanchored-comment', 'Sintaxe', 'Usou sed /#/d sem âncora ^, apagando linhas com comentário inline!', 'Sempre ancore no início da linha com ^[[:space:]]*# ao remover linhas comentadas.');
            return {
              out: `⚠️ CUIDADO! A regex '/#/d' sem âncora ^ apagou também linhas válidas que tinham comentário inline! Use '/^[[:space:]]*#/d'${bakExt ? ` (restaure de ${path}.${bakExt})` : ''}.`,
              tone: 'warn',
            };
          }
          if (subM) {
            this.files[path] = this.files[path].replace(new RegExp(subM[1], subM[3] ? 'gm' : 'm'), subM[2]);
            this.onFileWritten(path);
            return { out: `${bakExt ? `Backup salvo em ${path}.${bakExt} e ` : ''}arquivo ${path} atualizado via sed.`, tone: 'ok' };
          }
          if (/^\/\^\$\/d$/.test(expr)) {
            this.files[path] = this.files[path].split('\n').filter((l) => l.trim() !== '').join('\n') + '\n';
            this.onFileWritten(path);
            return { out: `${bakExt ? `Backup salvo em ${path}.${bakExt} e ` : ''}linhas em branco removidas de ${path}.`, tone: 'ok' };
          }
        }
      }

      // ---- HELP & MAN ----
      if (cmd === 'help' || cmd === '?') {
        return {
          out: 'Comandos suportados no Penguin Gym 2 (Red Hat Enterprise Linux 10 + Produção):\n' +
            '  Storage/LVM: lsblk, fdisk, partprobe, mkswap, blkid, swapon, pvcreate, vgcreate, lvcreate, lvresize, lvreduce, lvremove, lvconvert, pvs, vgs, lvs, mkfs.ext4/xfs, mount (-o loop), umount, fuser, e2fsck, resize2fs, df, du, lsof, truncate\n' +
            '  Perf/Boot:   nproc, uptime, vmstat, iostat, pidstat, free, ps (--forest), pstree, kill (-1/-15/-9), strace, dmesg, journalctl, tuned-adm, chronyc, systemctl, reboot\n' +
            '  Scripts:     nohup, jobs, disown, tmux, crontab, at, atq, flock, nice, ionice, find, grep, tar, rsync, sed, tee, tac, chmod, chgrp, lsattr, chattr, ln, stat, cat, echo, vim, nano\n' +
            '  RHEL/JBoss:  rpm (-qa/-qi/-qc/-ql/-qf/-V), dnf (install/provides/repolist), uname, lsmod, modprobe, lspci, lsusb, last, ldd, apropos, whatis, jboss-cli.sh, jstack, jcmd, jstat, openssl, keytool, semanage, restorecon, getenforce, firewall-cmd, curl, nmcli, hostnamectl, ip, ping\n' +
            '  Users/V10:   groupadd, useradd, passwd (-l/-u/--stdin), pwck, grpck, chsh, id, getent, su, visudo, sudo, setfacl, getfacl, chage, ssh-keygen, flatpak\n' +
            '  Dica: digite "man <comando>" ou clique nos chips 📖 man acima do terminal.',
          tone: 'info',
        };
      }

      if (/^man\s+/.test(cmd)) {
        const key = cmd.replace(/^man\s+(?:\d+\s+)?/, '').trim();
        const page = window.PG2.MAN_PAGES[key];
        if (page) {
          if (this._currentOpts.nonInteractive) return { out: page, tone: 'info' };
          return { action: 'less', content: page, title: `man ${key}`, pagerMode: 'less', out: '', tone: 'info' };
        }
        return { out: `Nenhuma entrada de manual para '${key}'. Disponíveis: ${Object.keys(window.PG2.MAN_PAGES).join(', ')}`, tone: 'warn' };
      }

      // ---- REBOOT ----
      if (/^reboot(\s+-f)?$/.test(cmd)) {
        if (this.grubChallenge && !this.flags.grubCompleted) {
          return { action: 'open-grub' };
        }
        return { action: 'reboot' };
      }

      // ---- EDITOR (vim / vi / nano / crontab -e) ----
      if (/^nano(?:\s+(\S+))?$/.test(cmd)) {
        const m = cmd.match(/^nano(?:\s+(\S+))?$/);
        const fp = this.resolveVfsPath((m && m[1]) || 'untitled.txt');
        if (this._currentOpts.nonInteractive) return { out: `GNU nano aberto em ${fp} (modo demo).`, tone: 'info' };
        return { action: 'open-nano', editor: 'NANO', filepath: fp };
      }
      if (/^(vim|vi)(?:\s+(\S+))?$/.test(cmd)) {
        const m = cmd.match(/^(vim|vi)(?:\s+(\S+))?$/);
        const fp = this.resolveVfsPath((m && m[2]) || 'untitled.txt');
        if (this._currentOpts.nonInteractive) return { out: `${m[1].toUpperCase()} aberto em ${fp} (modo demo).`, tone: 'info' };
        return { action: 'open-vim', editor: m[1].toUpperCase(), filepath: fp };
      }
      if (/^crontab\s+-e(?:\s+-u\s+(\S+))?/.test(cmd)) {
        const m = cmd.match(/^crontab\s+-e(?:\s+-u\s+(\S+))?/);
        const targetUser = m[1] || this.currentUser;
        if (this._currentOpts.nonInteractive) return { out: `CRONTAB aberto para ${targetUser} (modo demo).`, tone: 'info' };
        return { action: 'open-vim', editor: 'CRONTAB', filepath: `crontab:${targetUser}` };
      }

      // ---- HEREDOC: cat > /path <<EOF ... EOF ----
      if (/^cat\s*(>>?)\s*(\S+)\s*<<['"]?EOF['"]?\n([\s\S]*?)(?:\nEOF)?$/.test(cmd)) {
        const m = cmd.match(/^cat\s*(>>?)\s*(\S+)\s*<<['"]?EOF['"]?\n([\s\S]*?)(?:\nEOF)?$/);
        const op = m[1], path = m[2], body = m[3] + '\n';
        this.files[path] = op === '>>' ? (this.files[path] || '') + body : body;
        this.onFileWritten(path);
        return { out: `Arquivo gravado: ${path}`, tone: 'ok' };
      }

      // ---- ECHO REDIRECT (> / >>) & PIPE TO CRONTAB / PASSWD ----
      if (/^echo\s+(.+?)\s*\|\s*passwd\s+--stdin\s+(\S+)/.test(cmd)) {
        const m = cmd.match(/^echo\s+["']?(.+?)["']?\s*\|\s*passwd\s+--stdin\s+(\S+)/);
        const pass = m[1].replace(/^["']|["']$/g, '');
        const u = m[2];
        if (!this.users[u]) return { out: `passwd: user '${u}' does not exist`, tone: 'err' };
        this.users[u].password = pass;
        return { out: `Changing password for user ${u}.\npasswd: all authentication tokens updated successfully.`, tone: 'ok' };
      }

      if (/^echo\s+(.+?)\s*\|\s*crontab\s+(?:-u\s+(\S+)\s+)?-/.test(cmd)) {
        const m = cmd.match(/^echo\s+(.+?)\s*\|\s*crontab\s+(?:-u\s+(\S+)\s+)?-/);
        const line = m[1].replace(/^["']|["']$/g, '');
        const u = m[2] || this.currentUser;
        const hadExisting = (this.crontabs[u] || '').trim().length > 0;
        this.crontabs[u] = line + '\n';
        if (hadExisting) {
          this.logErr('cron-overwrite', 'Destrutivo', `Sobrescreveu crontab existente de '${u}' usando echo | crontab -`, 'Nunca use "echo ... | crontab -" para acrescentar um job! Use "crontab -e" ou "(crontab -l; echo ...) | crontab -".');
          return {
            out: `⚠️ PERIGO! 'echo ... | crontab -' SUBSTITUIU a tabela inteira de '${u}' e apagou os jobs anteriores!\nForma segura: use 'crontab -e' ou '(crontab -l; echo "...") | crontab -'.`,
            tone: 'warn',
          };
        }
        return { out: `Crontab de '${u}' gravado (tabela anterior estava vazia; em tabelas com jobs use sempre crontab -e!).`, tone: 'ok' };
      }

      if (/^echo\s+(.+?)\s*\|\s*at\s+(.+)$/.test(cmd)) {
        const m = cmd.match(/^echo\s+(.+?)\s*\|\s*at\s+(.+)$/);
        const jobCmd = m[1].replace(/^["']|["']$/g, '');
        const when = m[2].trim();
        const id = this.atJobs.length + 1;
        this.atJobs.push({ id, when, cmd: jobCmd, user: this.currentUser });
        return {
          out: `warning: commands will be executed using /bin/sh\njob ${id} at Thu Dec 17 11:35:00 2026 (${when} -> ${jobCmd})`,
          tone: 'ok',
        };
      }

      if (/^echo\s+(.+?)\s*(>>?)\s*(\S+)$/.test(cmd)) {
        const m = cmd.match(/^echo\s+(.+?)\s*(>>?)\s*(\S+)$/);
        const text = m[1].replace(/^["']|["']$/g, '') + '\n';
        const op = m[2], path = m[3];
        if ((this.fileAttrs[path] || '').includes('i')) {
          return {
            out: `bash: ${path}: Operation not permitted\n🔒 ARQUIVO IMUTÁVEL (+i)! Nem o root pode alterar.\nVerifique com 'lsattr ${path}' e libere com 'chattr -i ${path}'.`,
            tone: 'err',
          };
        }
        if ((this.fileAttrs[path] || '').includes('a') && op === '>') {
          return {
            out: `bash: ${path}: Operation not permitted (atributo +a append-only permite apenas >>, nunca sobrescrever com >!)`,
            tone: 'err',
          };
        }
        this.files[path] = op === '>>' ? (this.files[path] || '') + text : text;
        this.onFileWritten(path);
        return { out: `Gravado em ${path}.`, tone: 'ok' };
      }

      // ---- SED STREAM FILTER (+ optional | tee <file>) ----
      if (/^sed\s+/.test(cmd)) {
        const teeM = cmd.match(/\|\s*tee\s+(?:-a\s+)?(\S+)/);
        const beforePipe = cmd.split('|')[0].trim();
        const tokens = beforePipe.split(/\s+/);
        const srcPath = tokens[tokens.length - 1];
        const raw = this.files[srcPath];
        if (raw === undefined) {
          return { out: `sed: não foi possível ler ${srcPath}: Arquivo ou diretório inexistente`, tone: 'err' };
        }
        let lines = raw.split('\n');
        const printMatch = beforePipe.match(/-n\s+["']\/([^/]+)\/p["']/);
        if (printMatch) {
          const rx = new RegExp(printMatch[1]);
          lines = lines.filter((l) => rx.test(l));
        } else {
          if (/1d/.test(beforePipe)) lines = lines.slice(1);
          if (/\/\^(?:\[\[:space:\]\]|\\s)?\*?#\/d/.test(beforePipe)) {
            lines = lines.filter((l) => !/^\s*#/.test(l));
          } else if (/\/#\/d/.test(beforePipe)) {
            lines = lines.filter((l) => !l.includes('#'));
          }
          if (/\^\$\/d/.test(beforePipe)) lines = lines.filter((l) => l.trim().length > 0);
        }
        const subM = beforePipe.match(/s\/([^/]+)\/([^/]*)\/g?/);
        let result = lines.join('\n').trim() + '\n';
        if (subM) {
          result = result.replace(new RegExp(subM[1], 'gm'), subM[2]);
        }
        if (teeM) {
          const dest = teeM[1];
          const append = /\btee\s+-a\b/.test(cmd);
          this.files[dest] = append ? (this.files[dest] || '') + result : result;
          return { out: `${result.trimEnd()}\n✅ Saída gravada simultaneamente em ${dest} via tee!`, tone: 'ok' };
        }
        return { out: result.trimEnd() || '(nenhuma linha correspondente)', tone: 'ok' };
      }

      // ---- TRUNCATE / : > LOG ----
      if (/^(truncate\s+-s\s+0|:\s*>|>)\s*(\S+)/.test(cmd)) {
        const m = cmd.match(/^(?:truncate\s+-s\s+0|:\s*>|>)\s*(\S+)/);
        const path = m[1];
        if ((this.fileAttrs[path] || '').includes('i')) {
          return {
            out: `truncate: cannot open '${path}' for writing: Operation not permitted\n🔒 ARQUIVO IMUTÁVEL (+i)! Remova com 'chattr -i ${path}'.`,
            tone: 'err',
          };
        }
        this.files[path] = '';
        if (path.includes('server.log')) {
          this.ghostLogOpen = false;
          this.metrics.diskPct = 24;
          return {
            out: `✅ ${path} truncado para 0 bytes mantendo o inode/FD do JBoss!\nEspaço em /opt/jboss liberado imediatamente (uso caiu de 100% para 24%).`,
            tone: 'ok',
          };
        }
        return { out: `${path} truncado para 0 bytes.`, tone: 'ok' };
      }

      // ---- STORAGE & LVM ----
      if (/^lsblk\b/.test(cmd)) {
        const lines = ['NAME        MAJ:MIN RM  SIZE RO TYPE MOUNTPOINTS  FSTYPE UUID'];
        for (const d of this.disks) {
          lines.push(`${d.name.replace('/dev/', '').padEnd(11)} 8:0    0  ${d.size.padEnd(4)}  0 disk`);
          for (const p of d.parts) {
            const mnt = p.swapActive ? '[SWAP]' : (p.mount || '');
            lines.push(`├─${p.name.replace('/dev/', '').padEnd(9)} 8:1    0  ${p.size.padEnd(4)}  0 part ${mnt.padEnd(12)} ${(p.fs || '').padEnd(6)} ${p.uuid || ''}`);
          }
        }
        Object.values(this.lvs).forEach((lv) => {
          if (!lv.isSnapshot) {
            lines.push(`└─${lv.vg}-${lv.name}`.padEnd(12) + `253:0  0 ${lv.sizeMB}M  0 lvm  ${(lv.mounted ? lv.mount : '').padEnd(12)} ${(lv.fs || '').padEnd(6)} ${lv.uuid || ''}`);
          }
        });
        return { out: lines.join('\n'), tone: 'out' };
      }

      if (/^findmnt\b/.test(cmd)) {
        const lines = ['TARGET      SOURCE         FSTYPE OPTIONS', '/           /dev/sda1      xfs    rw,relatime,seclabel', '├─/proc     proc           proc   rw,nosuid,nodev,noexec', '└─/sys      sysfs          sysfs  rw,seclabel,nosuid'];
        for (const d of this.disks) {
          for (const p of d.parts) {
            if (p.mount && p.mount !== '/') lines.push(`└─${p.mount.padEnd(9)} ${p.name.padEnd(14)} ${(p.fs || 'xfs').padEnd(6)} rw,relatime`);
          }
        }
        Object.entries(this.lvs).forEach(([path, lv]) => {
          if (lv.mounted) lines.push(`└─${lv.mount.padEnd(9)} ${path.padEnd(14)} ${(lv.fs || 'xfs').padEnd(6)} rw,relatime`);
        });
        return { out: lines.join('\n'), tone: 'out' };
      }

      if (/^fdisk\s+(\/dev\/\S+)/.test(cmd)) {
        const dev = cmd.match(/^fdisk\s+(\/dev\/\S+)/)[1];
        const disk = this.disks.find((d) => d.name === dev);
        if (!disk) return { out: `fdisk: cannot open ${dev}: No such file or directory`, tone: 'err' };
        const partName = `${dev}1`;
        if (!disk.parts.find((p) => p.name === partName)) {
          const lid = this.lesson ? this.lesson.id : '';
          const isSwapMission = lid === 'e5-swap' || lid === 'm1-swap';
          const isPartFstab = lid === 'e5-part-fstab';
          disk.table = 'GPT';
          disk.parts.push({
            name: partName,
            size: isSwapMission ? '756M' : isPartFstab ? '2G' : '1000M',
            type: isSwapMission ? 'Linux swap (GPT 19)' : isPartFstab ? 'Linux filesystem (GPT 20)' : 'Linux LVM (GPT 44)',
            fs: '',
            uuid: isSwapMission ? '9f8e-swap-sdb1' : isPartFstab ? '8a1c-xfs-sdb1' : 'd7e8-lvm-sdc1',
          });
        }
        return {
          out: `fdisk (${dev}): Tabela GPT configurada -> Partição ${partName} criada e gravada (w).\n⚠️ LEMBRETE RHCSA: rode agora 'partprobe ${dev}' para o kernel reconhecer ${partName}!`,
          tone: 'ok',
        };
      }

      if (/^partprobe(?:\s+(\/dev\/\S+))?/.test(cmd)) {
        const m = cmd.match(/^partprobe(?:\s+(\/dev\/\S+))?/);
        const dev = m[1] || '/dev/sdb';
        this.flags.partprobed[dev] = true;
        this.disks.forEach((d) => { if (!m[1] || d.name === dev) this.flags.partprobed[d.name] = true; });
        return { out: `Kernel atualizado com a nova tabela de partições de ${dev}.`, tone: 'ok' };
      }

      if (/^mkswap\s+(\/dev\/\S+)/.test(cmd)) {
        const dev = cmd.match(/^mkswap\s+(\/dev\/\S+)/)[1];
        const part = this.getPart(dev);
        if (!part) return { out: `mkswap: cannot open ${dev}: No such file or directory (rode fdisk e partprobe!)`, tone: 'err' };
        part.fs = 'swap';
        if (!part.uuid) part.uuid = '9f8e-swap-sdb1';
        return { out: `Setting up swapspace version 1, size = ${part.size}\nno label, UUID=${part.uuid}`, tone: 'ok' };
      }

      if (/^blkid\b/.test(cmd)) {
        const arg = cmd.replace(/^blkid\s*/, '').trim();
        const lines = [];
        for (const d of this.disks) {
          for (const p of d.parts) {
            if (!arg || arg === p.name) {
              lines.push(`${p.name}: UUID="${p.uuid}" TYPE="${p.fs || 'part'}"`);
            }
          }
        }
        Object.entries(this.lvs).forEach(([path, lv]) => {
          if (!lv.isSnapshot && (!arg || arg === path || arg === `/dev/mapper/${lv.vg}-${lv.name}`)) {
            lines.push(`${path}: UUID="${lv.uuid}" TYPE="${lv.fs || 'ext4'}"`);
          }
        });
        return { out: lines.join('\n') || `blkid: dispositivo ${arg} não encontrado`, tone: lines.length ? 'out' : 'err' };
      }

      if (/^swapon\s+-a\b/.test(cmd)) {
        const fstab = this.files['/etc/fstab'] || '';
        let activated = 0;
        for (const d of this.disks) {
          for (const p of d.parts) {
            if (p.fs === 'swap' && !p.swapActive && (fstab.includes(p.uuid) || fstab.includes(p.name) || /UUID=\S+\s+(none|swap)\s+swap/.test(fstab))) {
              p.swapActive = true;
              activated += 1;
            }
          }
        }
        if (activated === 0 && this.getActiveSwaps().length < 2) {
          return { out: 'Nenhuma nova swap encontrada no /etc/fstab. Adicione UUID=<uuid> none swap defaults 0 0 primeiro!', tone: 'warn' };
        }
        return { out: 'Todas as áreas de swap do /etc/fstab foram ativadas.', tone: 'ok' };
      }

      if (/^swapon\s+(--show|-s)/.test(cmd)) {
        const swaps = this.getActiveSwaps();
        const out = ['NAME      TYPE      SIZE USED PRIO']
          .concat(swaps.map((s) => `${s.name.padEnd(9)} partition ${s.size.padEnd(4)}   0B   -2`))
          .join('\n');
        return { out, tone: 'out' };
      }

      if (/^pvcreate\s+(\/dev\/\S+)/.test(cmd)) {
        const dev = cmd.match(/^pvcreate\s+(\/dev\/\S+)/)[1];
        if (!this.hasPartition(dev)) return { out: `Device ${dev} not found (rode fdisk + partprobe primeiro!).`, tone: 'err' };
        if (!this.pvs.includes(dev)) this.pvs.push(dev);
        return { out: `  Physical volume "${dev}" successfully created.`, tone: 'ok' };
      }

      if (/^vgcreate\s+/.test(cmd)) {
        const peMatch = cmd.match(/-s\s+(\d+)[Mm]?/);
        const peSize = peMatch ? parseInt(peMatch[1], 10) : 4;
        const cleaned = cmd.replace(/^vgcreate\s+/, '').replace(/-s\s+\S+\s+/, '').trim().split(/\s+/);
        const vgName = cleaned[0];
        const pvDev = cleaned[1];
        if (!vgName || !pvDev) return { out: 'Uso: vgcreate -s 16M <vgname> /dev/sdc1', tone: 'err' };
        if (!this.pvs.includes(pvDev)) return { out: `PV ${pvDev} não encontrado. Rode pvcreate ${pvDev} primeiro!`, tone: 'err' };
        this.vgs[vgName] = { sizeMB: 1000, freeMB: 992, peSize, pvs: [pvDev] };
        return { out: `  Volume group "${vgName}" successfully created (PE Size: ${peSize} MiB).`, tone: 'ok' };
      }

      if (/^lvcreate\s+/.test(cmd)) {
        // Snapshot creation?
        if (/\s-s\b/.test(cmd)) {
          const sizeM = cmd.match(/-L\s+(\d+)([GgMm])?/);
          const nameM = cmd.match(/-n\s+(\S+)/);
          const origM = cmd.match(/(\/dev\/\S+)/);
          const snapName = nameM ? nameM[1] : 'snap_app';
          const origPath = origM ? origM[1] : '/dev/vg_app/lv_jboss';
          const origLv = this.lvs[origPath];
          if (!origLv) return { out: `LV de origem ${origPath} não encontrado.`, tone: 'err' };
          const szVal = sizeM ? parseInt(sizeM[1], 10) * ((sizeM[2] || 'M').toUpperCase() === 'G' ? 1024 : 1) : 5120;
          const snapPath = `/dev/${origLv.vg}/${snapName}`;
          this.lvs[snapPath] = { vg: origLv.vg, name: snapName, sizeMB: szVal, isSnapshot: true, origin: origLv.name, dataPct: 4.2 };
          if (this.vgs[origLv.vg]) this.vgs[origLv.vg].freeMB = Math.max(0, this.vgs[origLv.vg].freeMB - szVal);
          this.flags.snapshotCreated = true;
          return { out: `  Logical volume "${snapName}" created (Snapshot COW de ${origLv.name}, ${szVal}M).\n  ⚠️ Lembrete de produção: monitore Data% com 'lvs' e remova com 'lvremove' após validar!`, tone: 'ok' };
        }
        // Regular LV
        const extM = cmd.match(/-l\s+(\d+)/);
        const sizeM = cmd.match(/-L\s+(\d+)([GgMm])?/);
        const nameM = cmd.match(/-n\s+(\S+)/);
        const tokens = cmd.trim().split(/\s+/);
        const vgName = tokens[tokens.length - 1];
        const vg = this.vgs[vgName];
        if (!vg) return { out: `Volume group "${vgName}" not found.`, tone: 'err' };
        const lvName = nameM ? nameM[1] : 'lv1';
        let extents = extM ? parseInt(extM[1], 10) : 0;
        let sizeMB = 0;
        if (extents > 0) {
          sizeMB = extents * vg.peSize;
        } else if (sizeM) {
          sizeMB = parseInt(sizeM[1], 10) * ((sizeM[2] || 'M').toUpperCase() === 'G' ? 1024 : 1);
          extents = Math.round(sizeMB / vg.peSize);
        }
        const path = `/dev/${vgName}/${lvName}`;
        this.lvs[path] = { vg: vgName, name: lvName, sizeMB, fsSizeMB: 0, extents, fs: '', mount: '', mounted: false, uuid: 'c4d5-lvqa-0060' };
        vg.freeMB = Math.max(0, vg.freeMB - sizeMB);
        return { out: `  Logical volume "${lvName}" created (${extents} extents = ${sizeMB} MiB em ${vgName}).`, tone: 'ok' };
      }

      if (/^(lvresize|lvextend)\s+/.test(cmd)) {
        const hasR = /\s-r\b|--resizefs/.test(cmd);
        const szM = cmd.match(/-L\s*(\+?)(\d+)([GgMm])?/);
        const pathM = cmd.match(/(\/dev\/\S+)/);
        if (!szM || !pathM) return { out: 'Uso: lvresize -L 230M -r /dev/vg0/vo', tone: 'err' };
        const lv = this.lvs[pathM[1]];
        if (!lv) return { out: `LV ${pathM[1]} não encontrado.`, tone: 'err' };
        const delta = parseInt(szM[2], 10) * ((szM[3] || 'M').toUpperCase() === 'G' ? 1024 : 1);
        const newSize = szM[1] === '+' ? lv.sizeMB + delta : delta;
        lv.sizeMB = newSize;
        if (hasR) lv.fsSizeMB = newSize;
        return {
          out: `  Size of logical volume ${lv.vg}/${lv.name} changed to ${newSize} MiB.\n` +
            (hasR ? `  Filesystem (${lv.fs}) redimensionado automaticamente (-r) para ${newSize} MiB!` : `  ⚠️ LV cresceu, mas sem -r o filesystem continua com ${lv.fsSizeMB}M!`),
          tone: hasR ? 'ok' : 'warn',
        };
      }

      if (/^lvreduce\s+/.test(cmd)) {
        const szM = cmd.match(/-L\s*(\d+)([GgMm])?/);
        const pathM = cmd.match(/(\/dev\/\S+)/);
        if (!szM || !pathM) return { out: 'Uso: lvreduce -L 220M /dev/vg0/dados', tone: 'err' };
        const lv = this.lvs[pathM[1]];
        if (!lv) return { out: `LV ${pathM[1]} não encontrado.`, tone: 'err' };
        if (lv.fs === 'xfs') {
          this.logErr('xfs-shrink', 'Destrutivo', 'Tentou reduzir volume formatado em XFS', 'XFS NÃO suporta redução! Apenas ext4 reduz offline.');
          return { out: '❌ ERRO FATAL: XFS NÃO PODE SER REDUZIDO! Reduzir um LV XFS destrói os dados.', tone: 'err' };
        }
        if (lv.mounted) {
          this.logErr('lvreduce-mounted', 'Ordem', 'Tentou reduzir ext4 ainda montado', 'Desmonte (umount) e rode e2fsck -f antes de resize2fs e lvreduce.');
          return { out: '❌ PERIGO! Desmonte o filesystem ext4 antes de reduzir (umount → e2fsck -f → resize2fs → lvreduce)!', tone: 'err' };
        }
        const target = parseInt(szM[1], 10);
        if (lv.fsSizeMB > target) {
          this.logErr('lvreduce-order', 'Ordem', 'Rodou lvreduce ANTES de resize2fs', 'Ao reduzir ext4, diminua o filesystem (resize2fs) SEMPRE antes do LV (lvreduce)!');
          return { out: `❌ ORDEM ERRADA! O filesystem ainda tem ${lv.fsSizeMB}M! Rode resize2fs ${pathM[1]} ${target}M ANTES do lvreduce!`, tone: 'err' };
        }
        lv.sizeMB = target;
        return { out: `  Size of logical volume ${lv.vg}/${lv.name} safely reduced to ${target} MiB.`, tone: 'ok' };
      }

      if (/^lvremove\s+/.test(cmd)) {
        const pathM = cmd.match(/(\/dev\/\S+)/);
        const path = pathM && pathM[1];
        if (!path || !this.lvs[path]) return { out: `LV ${path || ''} não encontrado.`, tone: 'err' };
        const lv = this.lvs[path];
        delete this.lvs[path];
        if (lv.isSnapshot) {
          this.flags.snapshotRemoved = true;
          if (this.vgs[lv.vg]) this.vgs[lv.vg].freeMB += lv.sizeMB;
          // Boss 2 recovery!
          if (lv.name === 'snap_prod') {
            this.metrics.load1 = 0.72;
            this.metrics.load5 = 2.4;
            this.metrics.cpuWa = 2;
            this.metrics.dStateProcs = 0;
            return {
              out: `  Logical volume "${lv.name}" successfully removed.\n  🚀 I/O DESCONGESTIONADO! %iowait caiu de 78% para 2% e processos em estado D foram liberados! Confira com 'uptime'.`,
              tone: 'ok',
            };
          }
        }
        return { out: `  Logical volume "${lv.name}" successfully removed.`, tone: 'ok' };
      }

      if (/^lvconvert\s+--merge\s+(\/dev\/\S+)/.test(cmd)) {
        const path = cmd.match(/^lvconvert\s+--merge\s+(\/dev\/\S+)/)[1];
        if (!this.lvs[path]) return { out: `Snapshot ${path} não encontrado.`, tone: 'err' };
        delete this.lvs[path];
        this.flags.snapshotRemoved = true;
        return { out: `  Merging of volume ${path} started e concluído (rollback aplicado!).`, tone: 'ok' };
      }

      if (/^pvs\b/.test(cmd)) {
        const lines = ['  PV         VG       Fmt  Attr PSize'];
        this.pvs.forEach((pv) => {
          const vgName = Object.keys(this.vgs).find((v) => this.vgs[v].pvs.includes(pv)) || '';
          lines.push(`  ${pv.padEnd(10)} ${vgName.padEnd(8)} lvm2 a--  1000.00m`);
        });
        return { out: lines.join('\n'), tone: 'out' };
      }

      if (/^vgs\b/.test(cmd)) {
        const lines = ['  VG       #PV #LV PE_Size VSize     VFree'];
        Object.entries(this.vgs).forEach(([k, v]) => {
          lines.push(`  ${k.padEnd(8)} 1   ${Object.values(this.lvs).filter((l) => l.vg === k).length}   ${String(v.peSize + 'm').padEnd(7)} ${String(v.sizeMB + 'm').padEnd(9)} ${v.freeMB}m`);
        });
        return { out: lines.join('\n'), tone: 'out' };
      }

      if (/^(lvs|lvdisplay)\b/.test(cmd)) {
        const lines = ['  LV         VG       Attr       LSize    Origin   Data%'];
        Object.values(this.lvs).forEach((lv) => {
          const attr = lv.isSnapshot ? 'swi-a-s---' : '-wi-ao----';
          const orig = lv.isSnapshot ? lv.origin : '-';
          const dp = lv.isSnapshot ? `${lv.dataPct}%` : '-';
          lines.push(`  ${lv.name.padEnd(10)} ${lv.vg.padEnd(8)} ${attr} ${String(lv.sizeMB + 'm').padEnd(8)} ${orig.padEnd(8)} ${dp}`);
        });
        return { out: lines.join('\n'), tone: 'out' };
      }

      if (/^mkfs\.(ext4|xfs)\s+(\/dev\/\S+)/.test(cmd)) {
        const m = cmd.match(/^mkfs\.(ext4|xfs)\s+(\/dev\/\S+)/);
        const fs = m[1], path = m[2];
        const lv = this.lvs[path];
        if (lv) {
          lv.fs = fs;
          lv.fsSizeMB = lv.sizeMB;
          return { out: `Creating filesystem ${fs} on ${path} (${lv.sizeMB} MiB) -> UUID=${lv.uuid} [OK]`, tone: 'ok' };
        }
        const part = this.getPart(path);
        if (part) {
          part.fs = fs;
          if (!part.uuid) part.uuid = '8a1c-xfs-sdb1';
          return { out: `Creating filesystem ${fs} on ${path} (${part.size}) -> UUID=${part.uuid} [OK]`, tone: 'ok' };
        }
        return { out: `mkfs.${fs}: dispositivo ${path} não encontrado (rode fdisk + partprobe primeiro!).`, tone: 'err' };
      }

      if (/^xfs_growfs\s+(\S+)/.test(cmd)) {
        const mnt = cmd.match(/^xfs_growfs\s+(\S+)/)[1];
        const lv = Object.values(this.lvs).find((l) => l.mount === mnt && l.fs === 'xfs');
        if (!lv) return { out: `xfs_growfs: ${mnt} não é um ponto de montagem XFS ativo.`, tone: 'err' };
        lv.fsSizeMB = lv.sizeMB;
        return { out: `meta-data=${mnt} data blocks changed to match LV (${lv.sizeMB} MiB)!\n✅ Caminho alternativo aceito (lvextend + xfs_growfs = mesmo resultado de lvresize -r!).`, tone: 'ok' };
      }

      if (/^umount\s+(\S+)/.test(cmd)) {
        const mnt = cmd.match(/^umount\s+(\S+)/)[1];
        if (mnt === '/mnt/iso' && this.isoMounted) {
          if (this.isoBusy) {
            return {
              out: 'umount: /mnt/iso: target is busy.\n⚠️ Um processo ainda segura /mnt/iso! Descubra com \'fuser -vm /mnt/iso\' e libere com \'fuser -km /mnt/iso\'.',
              tone: 'err',
            };
          }
          this.isoMounted = false;
          this.flags.unmounted[mnt] = true;
          return { out: '✅ /mnt/iso desmontado limpo (ISO RHEL 10 liberada)!', tone: 'ok' };
        }
        Object.values(this.lvs).forEach((lv) => { if (lv.mount === mnt) lv.mounted = false; });
        this.flags.unmounted[mnt] = true;
        return { out: `${mnt} desmontado com sucesso.`, tone: 'ok' };
      }

      if (/^fuser\b/.test(cmd)) {
        const mnt = cmd.match(/(\/\S+)/)?.[1] || '/mnt/iso';
        if (/-k\b|-\w*k/.test(cmd)) {
          if (!this.flags.fuserChecked) {
            this.logErr('fuser-blind-kill', 'Destrutivo', 'Executou fuser -km sem inspecionar primeiro com fuser -vm ou lsof', 'Em produção, SEMPRE liste os PIDs com fuser -vm ou lsof +f antes de enviar SIGKILL com -k!');
          }
          this.isoBusy = false;
          this.flags.fuserKilledIso = true;
          return {
            out: `${mnt}:                3412c\n${!this.flags.fuserChecked ? '⚠️ Aviso: rode sempre fuser -vm antes de fuser -km para confirmar qual processo será encerrado!\n' : ''}✅ Processo 3412 encerrado. Agora execute 'umount ${mnt}'.`,
            tone: this.flags.fuserChecked ? 'ok' : 'warn',
          };
        }
        this.flags.fuserChecked = true;
        if (this.isoBusy) {
          return {
            out: `                     USER        PID ACCESS COMMAND\n${mnt}:          root     kernel mount ${mnt}\n                     root       3412 ..c.. bash\n⚠️ PID 3412 está com o diretório de trabalho (c=cwd) dentro de ${mnt}. Avalie o impacto antes de encerrar!`,
            tone: 'warn',
          };
        }
        return { out: `Nenhum processo de usuário travando ${mnt}.`, tone: 'ok' };
      }

      if (/^e2fsck\s+-f\s+(\/dev\/\S+)/.test(cmd)) {
        const dev = cmd.match(/^e2fsck\s+-f\s+(\/dev\/\S+)/)[1];
        this.flags.fsckDone[dev] = true;
        return { out: `e2fsck 1.47.0\nPass 1-5: ${dev}: clean, 12/128000 files, 18421/512000 blocks.`, tone: 'ok' };
      }

      if (/^resize2fs\s+(\/dev\/\S+)\s+(\d+)[Mm]?/.test(cmd)) {
        const m = cmd.match(/^resize2fs\s+(\/dev\/\S+)\s+(\d+)[Mm]?/);
        const lv = this.lvs[m[1]];
        if (!lv) return { out: `resize2fs: ${m[1]} não encontrado.`, tone: 'err' };
        if (lv.fs === 'xfs') return { out: 'resize2fs: Bad magic number (XFS não usa resize2fs nem pode ser reduzido!).', tone: 'err' };
        lv.fsSizeMB = parseInt(m[2], 10);
        return { out: `The filesystem on ${m[1]} is now ${lv.fsSizeMB}M long.`, tone: 'ok' };
      }

      if (/^mount\s+-a\b/.test(cmd)) {
        const fstab = this.files['/etc/fstab'] || '';
        const activeLines = fstab.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#'));
        if (activeLines.some((l) => /DEAD-BEEF|INVALID-UUID/i.test(l))) {
          this.fstabBroken = true;
          this.logErr('fstab-broken-uuid', 'Persistência', 'mount -a falhou por UUID inválido em /etc/fstab', 'Corrija ou comente a entrada quebrada em /etc/fstab, rode systemctl daemon-reload e teste novamente com mount -a.');
          return { out: 'mount: /mnt/quebrado: can\'t find UUID=DEAD-BEEF-9999.\n❌ /etc/fstab contém entrada inválida! Corrija o arquivo ANTES de reiniciar para não cair em Emergency Mode.', tone: 'err' };
        }
        this.fstabBroken = false;
        this.flags.mountATested = true;
        let mounted = 0;
        Object.entries(this.lvs).forEach(([path, lv]) => {
          if (!lv.isSnapshot && (fstab.includes(lv.uuid) || fstab.includes(path) || fstab.includes('/mnt/qa'))) {
            const line = fstab.split('\n').find((l) => l.includes(lv.uuid) || l.includes(path) || l.includes(lv.mount || '/mnt/qa'));
            if (line) {
              const cols = line.trim().split(/\s+/);
              if (cols[1] && cols[1].startsWith('/')) lv.mount = cols[1];
            }
            lv.mounted = true;
            mounted += 1;
          }
        });
        for (const d of this.disks) {
          for (const p of d.parts) {
            if (p.fs && p.fs !== 'swap' && p.name !== '/dev/sda1' && (fstab.includes(p.uuid) || fstab.includes(p.name))) {
              const line = fstab.split('\n').find((l) => l.includes(p.uuid) || l.includes(p.name));
              if (line) {
                const cols = line.trim().split(/\s+/);
                if (cols[1] && cols[1].startsWith('/')) p.mount = cols[1];
              }
              mounted += 1;
            }
          }
        }
        return { out: mounted > 0 ? 'mount -a concluído sem erros (exit 0) — todos os volumes do /etc/fstab montados!' : 'mount -a concluído com sucesso (exit 0 · /etc/fstab validado sem erros!).', tone: 'ok' };
      }

      if (/^mount\s+-o\s+loop\s+(\S+)\s+(\S+)/.test(cmd)) {
        const m = cmd.match(/^mount\s+-o\s+loop\s+(\S+)\s+(\S+)/);
        this.isoMounted = true;
        this.flags.isoMountedOnce = true;
        return {
          out: `mount: ${m[2]}: WARNING: source write-protected, mounted read-only.\n✅ ISO ${m[1]} montada via loopback (ISO 9660) em ${m[2]}!${this.isoBusy ? '\n(Cenário: uma sessão bash PID 3412 entrou em /mnt/iso — teste umount /mnt/iso ou fuser -vm /mnt/iso!)' : ''}`,
          tone: 'ok',
        };
      }

      if (/^mount\b/.test(cmd)) {
        const lines = ['/dev/sda1 on / type xfs (rw,relatime,seclabel)'];
        Object.entries(this.lvs).forEach(([p, lv]) => {
          if (lv.mounted) lines.push(`${p} on ${lv.mount} type ${lv.fs} (rw,relatime)`);
        });
        if (this.isoMounted) {
          lines.push('/root/rhel10.iso on /mnt/iso type iso9660 (ro,relatime,loop=/dev/loop0)');
        }
        if (this.flags.autofsMounted) {
          lines.push('serverb.lab.example.com:/rhome/remoteuser18 on /rhome/remoteuser18 type nfs4 (rw,sync,addr=10.129.203.118)');
        }
        const grepM = cmd.match(/\|\s*grep\s+["']?(\S+)["']?/);
        const filtered = grepM ? lines.filter((l) => l.includes(grepM[1])) : lines;
        return { out: filtered.join('\n') || '(nenhuma correspondência)', tone: filtered.length ? 'ok' : 'warn' };
      }

      if (/^df\b/.test(cmd)) {
        if (/-i\b/.test(cmd)) {
          const iuse = this.inodesFull ? '100%' : '14%';
          const iused = this.inodesFull ? '524288' : '73400';
          if (!this.inodesFull) this.flags.dfiAfterClean = true;
          return {
            out: `Filesystem              Inodes  IUsed   IFree IUse% Mounted on\n/dev/sda1              1048576 142100  906476   14% /\n/dev/vg_app/lv_var      524288 ${iused.padStart(6)} ${(524288 - parseInt(iused, 10)).toString().padStart(7)}  ${iuse.padStart(4)} /var/cache/sessions`,
            tone: this.inodesFull ? 'err' : 'ok',
          };
        }
        const lines = ['Filesystem            Type  Size  Used Avail Use% Mounted on', '/dev/sda1             xfs    19G  6.2G   13G  33% /'];
        Object.entries(this.lvs).forEach(([path, lv]) => {
          if (lv.mounted) {
            const pct = path.includes('jboss') ? `${this.metrics.diskPct}%` : '18%';
            lines.push(`${path.padEnd(21)} ${(lv.fs || 'ext4').padEnd(5)} ${String(lv.fsSizeMB + 'M').padStart(5)}  ${pct.padStart(4)}   -   ${pct.padStart(4)} ${lv.mount}`);
          }
        });
        if (this.host === 'prod-jboss01' && !Object.values(this.lvs).some((l) => l.mount === '/opt/jboss')) {
          lines.push(`/dev/vg_app/lv_jboss  xfs    50G ${this.ghostLogOpen ? ' 50G    0  100%' : ' 12G  38G   24%'} /opt/jboss`);
        }
        return { out: lines.join('\n'), tone: this.ghostLogOpen ? 'warn' : 'out' };
      }

      if (/^du\b/.test(cmd)) {
        if (/sort/.test(cmd)) {
          return {
            out: '482100\t/var/log/journal\n142800\t/var/log/audit\n38400\t/var/log/httpd\n12100\t/var/log/messages\n✅ Pastas rankeadas em KB da maior para a menor!',
            tone: 'ok',
          };
        }
        return {
          out: '1.8G\t/opt/jboss/standalone\n210M\t/opt/jboss/modules\n18M\t/opt/jboss/bin\n(Total real visível: ~2.0G — mas df -h acusa 50G/100%! Suspeita clássica de arquivo deletado ainda aberto!)',
          tone: 'warn',
        };
      }

      if (/^lsof\b/.test(cmd)) {
        if (this.ghostLogOpen) {
          return {
            out: 'COMMAND   PID  USER   FD   TYPE DEVICE    SIZE/OFF NLINK   NODE NAME\njava     4821 jboss   42w   REG  253,2 48318382080     0 918231 /opt/jboss/standalone/log/server.log (deleted)\n⚠️ ENCONTRADO! Processo java (PID 4821) segura 48 GB de um server.log deletado com rm!',
            tone: 'warn',
          };
        }
        return { out: 'Nenhum arquivo deletado aberto (lsof +L1 limpo!).', tone: 'ok' };
      }

      // ---- PERFORMANCE, LOAD AVERAGE & KERNEL ----
      if (/^nproc\b/.test(cmd)) return { out: String(this.metrics.vcpus), tone: 'out' };

      if (/^(uptime|w)\b/.test(cmd)) {
        if (this.lesson?.id === 'boss-2-load-snap' && !this.lvs['/dev/vg_app/snap_prod']) {
          this.flags.uptimeAfterFix = true;
        }
        return {
          out: ` 14:58:12 up 47 days,  6:12,  1 user,  load average: ${this.metrics.load1.toFixed(2)}, ${this.metrics.load5.toFixed(2)}, ${this.metrics.load15.toFixed(2)}`,
          tone: this.metrics.load1 > this.metrics.vcpus * 2 ? 'warn' : 'ok',
        };
      }

      if (/^vmstat\b/.test(cmd)) {
        const r = this.metrics.cpuUs > 70 ? 7 : 1;
        const b = this.metrics.dStateProcs;
        const id = Math.max(0, 100 - this.metrics.cpuUs - this.metrics.cpuSy - this.metrics.cpuWa);
        return {
          out: `procs -----------memory---------- ---swap-- -----io---- -system-- ------cpu-----\n r  b   swpd   free   buff  cache   si   so    bi    bo   in   cs us sy id wa st\n ${r} ${String(b).padStart(2)}  12400 842100 120400 1840000    ${this.metrics.swapSi}    ${this.metrics.swapSo}   420  9840 1204 2810 ${String(this.metrics.cpuUs).padStart(2)} ${String(this.metrics.cpuSy).padStart(2)} ${String(id).padStart(2)} ${String(this.metrics.cpuWa).padStart(2)}  0`,
          tone: this.metrics.cpuWa > 30 ? 'warn' : 'out',
        };
      }

      if (/^iostat\b/.test(cmd)) {
        const util = this.metrics.cpuWa > 30 ? '99.40' : '4.20';
        const awaitMs = this.metrics.cpuWa > 30 ? '184.60' : '1.40';
        return {
          out: `Device            r/s     w/s   rkB/s    wkB/s  await  %util\nsda              12.0     8.0   140.0     96.0   1.10   2.30\nsdb              18.0   842.0   220.0  64200.0 ${awaitMs.padStart(6)} ${util.padStart(6)}`,
          tone: this.metrics.cpuWa > 30 ? 'warn' : 'out',
        };
      }

      if (/^pidstat\b/.test(cmd)) {
        return {
          out: `14:58:15      UID       PID    %usr %system   %wait    %CPU   kB_rd/s   kB_wr/s  Command\n14:58:15      991      4821   ${this.metrics.cpuUs}.0     4.2    18.0   ${this.metrics.cpuUs + 4}.2     120.0   58400.0  java (jboss-eap)`,
          tone: 'out',
        };
      }

      if (/^free\b/.test(cmd)) {
        const swaps = this.getActiveSwaps();
        const swapTotal = swaps.length >= 2 ? '1.7Gi' : '1.0Gi';
        return {
          out: `               total        used        free      shared  buff/cache   available\nMem:           7.6Gi       ${this.metrics.memUsedPct > 80 ? '7.2Gi       140Mi' : '3.3Gi       2.1Gi'}       112Mi       2.2Gi       ${this.metrics.memUsedPct > 80 ? '210Mi' : '4.0Gi'}\nSwap:          ${swapTotal.padEnd(11)} ${this.metrics.swapUsedPct > 70 ? '920Mi       104Mi' : ' 42Mi       982Mi'}`,
          tone: 'out',
        };
      }

      if (/^ps\b/.test(cmd)) {
        if (cmd.includes('--forest')) {
          return {
            out: '  PID  PPID STAT ARGS\n    1     0 Ss   /usr/lib/systemd/systemd --switched-root --system\n  812     1 Ssl   \\_ /usr/sbin/NetworkManager --no-daemon\n  985     1 Ss    \\_ sshd: /usr/sbin/sshd -D\n 2190     1 Ss    \\_ /usr/sbin/haproxy -Ws -f /etc/haproxy/haproxy.cfg\n 2191  2190 S         \\_ /usr/sbin/haproxy -Ws (worker-1)\n 4821     1 Sl    \\_ /usr/lib/jvm/java-17/bin/java -D[Standalone]',
            tone: 'out',
          };
        }
        if (cmd.includes('4821')) {
          return {
            out: 'UID        PID  PPID  C STIME TTY          TIME CMD\njboss     4821     1 84 02:10 ?        01:42:18 /usr/lib/jvm/java-17/bin/java -D[Standalone] -Xms4g -Xmx4g -XX:+UseG1GC -Djboss.bind.address=0.0.0.0 -jar /opt/jboss/jboss-modules.jar',
            tone: 'info',
          };
        }
        if (/D/.test(cmd)) {
          return {
            out: '  PID STAT WCHAN                COMMAND\n 4821 Dl   wait_on_page_bit     java\n 5102 D    dm_snap_wait         kworker/u8:2\n 5119 D    blk_mq_get_tag       jbd2/dm-2-8\n⚠️ Processos presos em estado D (uninterruptible I/O sleep) inflando o Load Average!',
            tone: 'warn',
          };
        }
        return {
          out: 'USER       PID %CPU %MEM STAT COMMAND\nroot         1  0.0  0.2 Ss   /usr/lib/systemd/systemd\nhaproxy   2190  0.4  1.1 Ss   /usr/sbin/haproxy -Ws -f /etc/haproxy/haproxy.cfg\njboss     4821 84.2 52.1 Sl   /usr/lib/jvm/java-17/bin/java -Xms4g -Xmx4g -D[Standalone]',
          tone: 'out',
        };
      }

      if (/^pstree\b/.test(cmd)) {
        return {
          out: 'systemd(1)─┬─NetworkManager(812)───{3 threads}\n           ├─crond(910)\n           ├─firewalld(845)\n           ├─sshd(985)───sshd(2014)───bash(2018)\n           ├─haproxy(2190)─┬─haproxy(2191)\n           │               └─haproxy(2192)\n           └─java(4821)───{64 threads}',
          tone: 'out',
        };
      }

      if (/^kill\s+/.test(cmd) && !/^kill\s+-3\s+4821/.test(cmd)) {
        if (/(-1\b|-HUP\b|-SIGHUP\b|-s\s+HUP\b)/i.test(cmd) && /\b2190\b/.test(cmd)) {
          this.flags.sighupSent = true;
          return {
            out: '✅ Sinal SIGHUP (1) enviado ao PID 2190 (haproxy)!\nConfiguração recarregada a quente com ZERO queda de conexões ativas.',
            tone: 'ok',
          };
        }
        if (/-9\b|-KILL\b/i.test(cmd) && /\b2190\b/.test(cmd)) {
          return {
            out: '⚠️ PERIGO! kill -9 (SIGKILL) mataria o PID 2190 derrubando todas as conexões de clientes!\nPara recarregar configuração sem downtime, use SIGHUP: kill -1 2190',
            tone: 'warn',
          };
        }
        if (/-15\b|-TERM\b/i.test(cmd)) {
          return { out: 'Sinal SIGTERM (15) enviado (solicitação de encerramento gracioso).', tone: 'ok' };
        }
        return { out: `Sinal enviado (${cmd}).`, tone: 'ok' };
      }

      if (/^strace\b/.test(cmd)) {
        return {
          out: 'openat(AT_FDCWD, "/lib64/libc.so.6", O_RDONLY|O_CLOEXEC) = 3\nopenat(AT_FDCWD, "/etc/app/worker.conf", O_RDONLY) = -1 ENOENT (No such file or directory)\n+++ exited with 2 +++\n🔎 CAUSA RAIZ FLAGRADA! O binário /opt/app/worker tenta abrir /etc/app/worker.conf (ENOENT) e sai com código 2!',
          tone: 'warn',
        };
      }

      if (/^apropos\s+(\S+)/.test(cmd)) {
        const term = cmd.match(/^apropos\s+(\S+)/)[1].toLowerCase();
        if (term.includes('selinux') || term.includes('semanage')) {
          return {
            out: 'getenforce (8)       - get the current mode of SELinux\nrestorecon (8)       - restore file(s) default SELinux security contexts\nsemanage (8)         - SELinux Policy Management tool\nsemanage-port (8)    - SELinux Policy Management port mapping tool\nsetsebool (8)        - set SELinux boolean value',
            tone: 'info',
          };
        }
        return { out: `${term} (1) - utilitário de sistema RHEL 10\n${term} (8) - administração do sistema`, tone: 'info' };
      }

      if (/^whatis\s+(\S+)/.test(cmd)) {
        const w = cmd.match(/^whatis\s+(\S+)/)[1];
        const map = {
          semanage: 'semanage (8)         - SELinux Policy Management tool',
          restorecon: 'restorecon (8)       - restore file(s) default SELinux security contexts',
          chattr: 'chattr (1)           - change file attributes on a Linux file system',
          rpm: 'rpm (8)              - RPM Package Manager',
          dnf: 'dnf (8)              - DNF Command Reference (RHEL 10)',
          fuser: 'fuser (1)            - identify processes using files or sockets',
        };
        return { out: map[w] || `${w} (1) - comando de linha de comando Linux (RHEL 10)`, tone: 'info' };
      }

      if (/^(dmesg|journalctl\s+-k)\b/.test(cmd)) {
        if (this.metrics.oomEvent) {
          return {
            out: '[Wed Dec 16 02:41:09 2026] Out of memory: Killed process 4821 (java) total-vm:8924104kB, anon-rss:6184220kB, oom_score_adj:0\n[Wed Dec 16 02:41:09 2026] oom_reaper: reaped process 4821 (java), now anon-rss:0kB\n🚨 CONFIRMADO: OOM Killer do kernel matou o processo Java (JBoss)!',
            tone: 'err',
          };
        }
        return { out: '[Wed Dec 16 14:10:00 2026] Kernel ring buffer limpo (sem eventos OOM ou I/O error).', tone: 'ok' };
      }

      if (/^journalctl\b/.test(cmd)) {
        return {
          out: 'Dec 16 14:22:01 node2 httpd[2190]: (13)Permission denied: AH00072: make_sock: could not bind to address [::]:82\nDec 16 14:22:01 node2 systemd[1]: httpd.service: Main process exited, code=exited, status=1/FAILURE',
          tone: 'warn',
        };
      }

      if (/^pkill\s+-f\s+relatorio\.sh/.test(cmd)) {
        this.runawayCronProcs = 0;
        this.metrics.load1 = 1.1;
        this.metrics.memUsedPct = 42;
        this.metrics.swapUsedPct = 8;
        return { out: '✅ 5 processos empilhados de relatorio.sh encerrados! Memória e Load normalizados.', tone: 'ok' };
      }

      // ---- TUNED & CHRONY ----
      if (/^tuned-adm\s+recommend/.test(cmd)) return { out: this.tunedRecommended, tone: 'info' };
      if (/^tuned-adm\s+list/.test(cmd)) return { out: `Available profiles:\n- balanced\n- throughput-performance\n- latency-performance\n- powersave\n- virtual-guest\nCurrent active profile: ${this.tunedProfile}`, tone: 'out' };
      if (/^tuned-adm\s+active/.test(cmd)) return { out: `Current active profile: ${this.tunedProfile}`, tone: 'ok' };
      if (/^tuned-adm\s+profile\s+(\S+)/.test(cmd)) {
        const p = cmd.match(/^tuned-adm\s+profile\s+(\S+)/)[1];
        this.tunedProfile = p;
        return { out: `Perfil tuned alterado para '${p}' com sucesso.`, tone: 'ok' };
      }

      if (/^chronyc\s+sources/.test(cmd)) {
        const conf = this.files['/etc/chrony.conf'] || '';
        const poolActive = /^pool\s+/m.test(conf);
        const hasClass = /^server\s+classroom\.example\.com\s+iburst/m.test(conf);
        if (!poolActive && hasClass && this.services.chronyd?.active) {
          this.flags.chronySynced = true;
          return {
            out: 'MS Name/IP address         Stratum Poll Reach LastRx Last sample\n===============================================================================\n^* classroom.example.com         2   6   377    14   +112us[ +140us] +/-   12ms',
            tone: 'ok',
          };
        }
        return {
          out: `MS Name/IP address         Stratum Poll Reach LastRx Last sample\n===============================================================================\n${poolActive ? '^* 2.rhel.pool.ntp.org           2   6   377    22    -410us\n⚠️ ATENÇÃO: pool padrão ainda ativo! Comente o pool em /etc/chrony.conf!' : '^? classroom.example.com         0   6     0     -     +0ns (reinicie chronyd!)'}`,
          tone: 'warn',
        };
      }

      // ---- SYSTEMCTL ----
      if (/^systemctl\s+/.test(cmd)) {
        if (/daemon-reload/.test(cmd)) {
          this.flags.daemonReloaded = true;
          return { out: 'Systemd manager configuration recarregada (daemon-reload).', tone: 'ok' };
        }
        if (/get-default/.test(cmd)) return { out: this.defaultTarget, tone: 'info' };
        if (/set-default\s+(\S+)/.test(cmd)) {
          this.defaultTarget = cmd.match(/set-default\s+(\S+)/)[1];
          return { out: `Created symlink /etc/systemd/system/default.target → /usr/lib/systemd/system/${this.defaultTarget}.`, tone: 'ok' };
        }
        if (/list-timers/.test(cmd)) {
          const rows = ['NEXT                        LEFT        LAST PASSED UNIT              ACTIVATES'];
          Object.entries(this.timers).forEach(([t, st]) => {
            if (st.active || cmd.includes('--all')) {
              rows.push(`Wed 2026-12-16 15:01:00 -03 42s left    n/a  n/a    ${t.padEnd(17)} ${t.replace('.timer', '.service')} [${st.active ? 'ACTIVE' : 'inactive'}]`);
            }
          });
          return { out: rows.join('\n'), tone: 'out' };
        }
        const m = cmd.match(/^systemctl\s+(enable|disable|start|stop|restart|status|is-enabled)\s+(--now\s+)?(\S+)/);
        if (m) {
          const action = m[1], nowFlag = !!m[2], unitRaw = m[3];
          if (nowFlag && !['enable', 'disable'].includes(action)) {
            return { out: `systemctl: unrecognized option '--now' for '${action}' (--now só existe em enable/disable!).`, tone: 'err' };
          }
          if (unitRaw === 'cronie' || unitRaw === 'cronie.service') {
            this.logErr('cronie-svc', 'Sintaxe', 'Tentou habilitar serviço "cronie" em vez de "crond"', 'No RHEL 10, o pacote é cronie, mas o daemon systemd chama crond.');
            return { out: 'Failed to enable unit: Unit file cronie.service does not exist.\n⚠️ PEGADINHA DO PDF 2! O pacote é cronie, mas o serviço é: crond', tone: 'err' };
          }
          const isTimer = unitRaw.endsWith('.timer');
          const unit = unitRaw.replace(/\.service$/, '');

          if (isTimer) {
            if (!this.files[`/etc/systemd/system/${unitRaw}`] && !this.timers[unitRaw]) {
              return { out: `Unit ${unitRaw} not found. Crie /etc/systemd/system/${unitRaw} e rode systemctl daemon-reload!`, tone: 'err' };
            }
            if (!this.timers[unitRaw]) this.timers[unitRaw] = { active: false, enabled: false };
            if (action === 'enable') { this.timers[unitRaw].enabled = true; if (nowFlag) this.timers[unitRaw].active = true; }
            if (action === 'start' || action === 'restart') this.timers[unitRaw].active = true;
            if (action === 'stop') this.timers[unitRaw].active = false;
            if (action === 'status') return { out: `● ${unitRaw} — Active: ${this.timers[unitRaw].active ? 'active (waiting)' : 'inactive'} | Enabled: ${this.timers[unitRaw].enabled}`, tone: this.timers[unitRaw].active ? 'ok' : 'warn' };
            return { out: `Timer ${unitRaw}: ${action}${nowFlag ? ' --now' : ''} executado com sucesso.`, tone: 'ok' };
          }

          // Check httpd SELinux custom port rule dynamically (supports 82 and Boss 5 variants 84/88/8082!)
          if (unit === 'httpd' && (action === 'start' || action === 'restart' || (action === 'enable' && nowFlag))) {
            const conf = this.files['/etc/httpd/conf/httpd.conf'] || '';
            const lm = conf.match(/Listen\s+(\d+)/);
            const listenPort = lm ? parseInt(lm[1], 10) : 80;
            if (!this.selinuxHttpPorts.includes(listenPort) && this.selinuxMode === 'Enforcing') {
              return {
                out: `Job for httpd.service failed! (13)Permission denied: make_sock: could not bind to address [::]:${listenPort}\n🛡️ SELinux BLOQUEOU a porta ${listenPort}! Libere com: semanage port -a -t http_port_t -p tcp ${listenPort}`,
                tone: 'err',
              };
            }
          }

          if (!this.services[unit]) this.services[unit] = { active: false, enabled: false };
          if (action === 'enable') { this.services[unit].enabled = true; if (nowFlag) this.services[unit].active = true; }
          if (action === 'disable') { this.services[unit].enabled = false; if (nowFlag) this.services[unit].active = false; }
          if (action === 'start') this.services[unit].active = true;
          if (action === 'stop') this.services[unit].active = false;
          if (action === 'restart') {
            this.services[unit].active = true;
            if (unit === 'chronyd') this.flags.chronyRestarted = true;
          }
          if (action === 'is-enabled') return { out: this.services[unit].enabled ? 'enabled' : 'disabled', tone: this.services[unit].enabled ? 'ok' : 'warn' };
          if (action === 'status') {
            return {
              out: `● ${unit}.service\n   Loaded: loaded (${this.services[unit].enabled ? 'enabled' : 'disabled'})\n   Active: ${this.services[unit].active ? 'active (running)' : 'inactive (dead)'}`,
              tone: this.services[unit].active ? 'ok' : 'warn',
            };
          }
          if (unit === 'chronyd' && (action === 'restart' || nowFlag)) this.flags.chronyRestarted = true;
          return { out: `Serviço ${unit}.service: ${action}${nowFlag ? ' --now' : ''} [OK].`, tone: 'ok' };
        }
      }

      // ---- BACKGROUND, TMUX & CRONTAB ----
      if (/^nohup\s+/.test(cmd)) {
        const pid = 6100 + this.bgJobs.length * 13;
        this.bgJobs.push({ pid, cmd, nohup: true, running: true });
        return { out: `[1] ${pid}\nnohup: ignoring input and redirecting stderr/stdout to log (imune a queda de SSH!).`, tone: 'ok' };
      }
      if (/^jobs\b/.test(cmd)) {
        if (!this.bgJobs.length) return { out: '(nenhum job em background nesta sessão)', tone: 'muted' };
        return { out: this.bgJobs.map((j, i) => `[${i + 1}]+  Running   (PID ${j.pid})  ${j.cmd}`).join('\n'), tone: 'out' };
      }
      if (/^disown\b/.test(cmd)) {
        this.bgJobs.forEach((j) => { j.nohup = true; });
        return { out: 'Job desvinculado do shell (imune a SIGHUP).', tone: 'ok' };
      }
      if (/^tmux\s+new(?:-session)?\s+-s\s+(\S+)/.test(cmd)) {
        const name = cmd.match(/^tmux\s+new(?:-session)?\s+-s\s+(\S+)/)[1];
        if (!this.tmuxSessions.includes(name)) this.tmuxSessions.push(name);
        return { out: `[tmux] Sessão persistente '${name}' criada e desanexada (Ctrl+B D). Reconecte quando quiser com: tmux attach -t ${name}`, tone: 'ok' };
      }
      if (/^tmux\s+(ls|list-sessions)/.test(cmd)) {
        if (!this.tmuxSessions.length) return { out: 'no server running on /tmp/tmux-0/default', tone: 'muted' };
        return { out: this.tmuxSessions.map((s) => `${s}: 1 windows (created Wed Dec 16 14:55:00 2026) [detached]`).join('\n'), tone: 'ok' };
      }
      if (/^crontab\s+-l(?:\s+-u\s+(\S+))?/.test(cmd)) {
        const m = cmd.match(/^crontab\s+-l(?:\s+-u\s+(\S+))?/);
        const u = m[1] || this.currentUser;
        return { out: this.crontabs[u] || `no crontab for ${u}`, tone: this.crontabs[u] ? 'out' : 'warn' };
      }

      // ---- JBOSS / JVM / SSL ----
      if (/jboss-cli\.sh/.test(cmd)) {
        if (/test-connection-in-pool/.test(cmd)) {
          return { out: '{\n    "outcome" => "success",\n    "result" => [true]\n}\n✅ Pool VendasDS validado com sucesso!', tone: 'ok' };
        }
        if (/:reload/.test(cmd)) {
          this.jbossDeployState = 'deployed';
          this.metrics.jbossHeapPct = 34;
          this.metrics.jbossFgc = 0;
          this.metrics.load1 = 0.85;
          this.metrics.cpuUs = 16;
          return { out: '{"outcome" => "success"}\n✅ JBoss recarregado limpo via CLI! app-vendas.war -> .deployed (HTTP 200 OK).', tone: 'ok' };
        }
        return { out: '{\n    "outcome" => "success",\n    "result" => "running"\n}', tone: 'ok' };
      }

      if (/^(jstack|jcmd)\s+/.test(cmd) || /^kill\s+-3\s+4821/.test(cmd)) {
        this.flags.threadDumpCollected = true;
        return {
          out: 'Full thread dump OpenJDK 64-Bit Server VM (17.0.10):\n"default task-42" #148 prio=5 tid=0x00007f BLOCKED waiting for monitor entry\n  at org.jboss.jca.core.connectionmanager.pool.mcp.SemaphoreConcurrentLinkedDequeManagedConnectionPool.getConnection\n✅ Thread dump capturado! Evidência de contenção no pool salva antes de qualquer restart.',
          tone: 'ok',
        };
      }

      if (/^jstat\s+-gcutil/.test(cmd)) {
        return {
          out: `  S0     S1     E      O      M     CCS    YGC     YGCT    FGC    FGCT     GCT\n  0.00  98.40  82.10  ${this.metrics.jbossHeapPct}.40  94.12  91.05   1420   18.420    ${this.metrics.jbossFgc}   41.920  60.340\n${this.metrics.jbossHeapPct >= 95 ? '⚠️ ALERTA: Old Gen em ' + this.metrics.jbossHeapPct + '% com FGC disparando (GC Thrashing)!' : '✅ GC saudável.'}`,
          tone: this.metrics.jbossHeapPct >= 95 ? 'warn' : 'ok',
        };
      }

      if (/^openssl\s+s_client/.test(cmd)) {
        return { out: 'notBefore=Dec 10 00:00:00 2025 GMT\nnotAfter=Dec 14 23:59:59 2026 GMT  ⚠️ CERTIFICADO EXPIRADO!', tone: 'warn' };
      }
      if (/^keytool\s+-list/.test(cmd)) {
        return { out: 'Keystore type: PKCS12\nAlias name: jboss-tls\nValid from: Wed Dec 10 2025 until: Mon Dec 14 2026 (EXPIRED)', tone: 'warn' };
      }

      // ---- SELINUX, FIREWALL, CURL, NETWORK, DNF ----
      if (/^getenforce\b/.test(cmd)) return { out: this.selinuxMode, tone: this.selinuxMode === 'Enforcing' ? 'ok' : 'err' };
      if (/^setenforce\s+0/.test(cmd)) {
        this.selinuxMode = 'Permissive';
        this.logErr('setenforce-0', 'Segurança', 'Usou setenforce 0 (desabilitou SELinux)', 'NUNCA desabilite SELinux! Use semanage port + restorecon mantendo Enforcing.');
        return { out: '🚨 ALERTA VERMELHO! setenforce 0 desabilitou o SELinux — isso ZERA a questão no RHCSA e viola compliance! Rode setenforce 1 e use semanage port + restorecon.', tone: 'err' };
      }
      if (/^setenforce\s+1/.test(cmd)) {
        this.selinuxMode = 'Enforcing';
        return { out: 'SELinux restaurado para Enforcing.', tone: 'ok' };
      }

      if (/^semanage\s+port\b/.test(cmd)) {
        if (/-l\b/.test(cmd)) return { out: `http_port_t                    tcp      ${this.selinuxHttpPorts.join(', ')}`, tone: 'out' };
        const m = cmd.match(/-t\s+http_port_t\s+-p\s+tcp\s+(\d+)/);
        if (m) {
          const port = parseInt(m[1], 10);
          if (!this.selinuxHttpPorts.includes(port)) this.selinuxHttpPorts.push(port);
          return { out: `✅ Porta TCP ${port} adicionada permanentemente ao contexto SELinux http_port_t.`, tone: 'ok' };
        }
      }

      if (/^restorecon\b/.test(cmd)) {
        if (cmd.includes('/var/www/html')) {
          this.htmlContextBroken = false;
          return { out: 'Relabeled /var/www/html/index.html from unconfined_u:object_r:admin_home_t:s0 to unconfined_u:object_r:httpd_sys_content_t:s0', tone: 'ok' };
        }
        return { out: 'Contextos SELinux restaurados.', tone: 'ok' };
      }

      if (/^firewall-cmd\b/.test(cmd)) {
        if (/--add-port=(\S+)/.test(cmd)) {
          const p = cmd.match(/--add-port=(\S+)/)[1];
          const isPerm = /--permanent\b/.test(cmd);
          if (!isPerm) {
            this.logErr('fw-no-perm', 'Persistência', 'Esqueceu --permanent no firewall-cmd', 'Sem --permanent a regra do firewalld some no reboot! Use --permanent + --reload.');
            return { out: `success (⚠️ ATENÇÃO: sem --permanent, ${p} some após o reboot! Rode novamente com --permanent e --reload.)`, tone: 'warn' };
          }
          if (!this.firewallPorts.includes(p)) this.firewallPorts.push(p);
          return { out: 'success (regra permanente salva — agora rode firewall-cmd --reload para aplicar em execução!)', tone: 'ok' };
        }
        if (/--reload/.test(cmd)) {
          this.flags.fwReloaded = true;
          return { out: 'success', tone: 'ok' };
        }
        if (/--list-all/.test(cmd)) {
          return { out: `public (active)\n  services: cockpit dhcpv6-client ssh\n  ports: ${this.firewallPorts.join(' ')}`, tone: 'out' };
        }
      }

      if (/^curl\b/.test(cmd)) {
        if (cmd.includes(':82')) {
          if (!this.services.httpd?.active) return { out: 'curl: (7) Failed to connect to port 82: Connection refused (inicie httpd!)', tone: 'err' };
          if (!this.firewallPorts.includes('82/tcp') || !this.flags.fwReloaded) return { out: 'curl: (7) No route to host (abra 82/tcp no firewalld + --reload!)', tone: 'err' };
          if (this.htmlContextBroken) return { out: 'HTTP/1.1 403 Forbidden — SELinux bloqueou leitura de /var/www/html/index.html! Rode: restorecon -Rv /var/www/html/', tone: 'err' };
          this.flags.curl82Ok = true;
          return { out: 'HTTP/1.1 200 OK\n<h1>Welcome to Node1 Web Server on Port 82 (SELinux Enforcing)</h1>', tone: 'ok' };
        }
        return { out: 'HTTP/1.1 200 OK', tone: 'ok' };
      }

      if (/^hostnamectl\s+set-hostname\s+(\S+)/.test(cmd)) {
        this.host = cmd.match(/^hostnamectl\s+set-hostname\s+(\S+)/)[1];
        return { out: `Hostname persistente alterado para ${this.host}.`, tone: 'ok' };
      }
      if (/^(hostnamectl|hostname)\b/.test(cmd)) return { out: `Static hostname: ${this.host}`, tone: 'out' };

      if (/^nmcli\s+con(?:nection)?\s+mod\b/.test(cmd)) {
        const ip = cmd.match(/ipv4\.addresses\s+(\S+)/);
        const gw = cmd.match(/ipv4\.gateway\s+(\S+)/);
        const dns = cmd.match(/ipv4\.dns\s+(\S+)/);
        const srch = cmd.match(/ipv4\.dns-search\s+(\S+)/);
        const ip6 = cmd.match(/ipv6\.addresses\s+(\S+)/);
        const gw6 = cmd.match(/ipv6\.gateway\s+(\S+)/);
        if (ip) this.network.ip = ip[1];
        if (gw) this.network.gw = gw[1];
        if (dns) this.network.dns = dns[1];
        if (srch) this.network.search = srch[1];
        if (ip6) this.network.ipv6 = ip6[1];
        if (gw6) this.network.gw6 = gw6[1];
        if (/ipv4\.method\s+manual/.test(cmd)) this.network.method = 'manual';
        if (/ipv6\.method\s+manual/.test(cmd)) this.network.method6 = 'manual';
        if (/connection\.autoconnect\s+yes/.test(cmd)) this.network.autoconnect = true;
        const iface = this.network.iface || 'ens192';
        return {
          out: `Perfil ${iface} salvo em /etc/NetworkManager/system-connections/${iface}.nmconnection.\n⚠️ Em SSH remoto, garanta console/rollback antes de ativar com: nmcli con up "${iface}"`,
          tone: 'ok',
        };
      }
      if (/^nmcli\s+con(?:nection)?\s+up\b/.test(cmd)) {
        this.flags.nmUp = true;
        this.files['/etc/resolv.conf'] = `search ${this.network.search || 'lab.example.com'}\nnameserver ${this.network.dns}\n`;
        return { out: `Connection successfully activated (IPv4 ${this.network.ip}, IPv6 ${this.network.ipv6 || 'auto'}, GW ${this.network.gw}).`, tone: 'ok' };
      }
      if (/^ip\s+(-br\s+)?link/.test(cmd)) {
        const iface = this.network.iface || 'ens192';
        return { out: `1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN\n2: ${iface}: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP qlen 1000`, tone: 'ok' };
      }
      if (/^ip\s+a/.test(cmd)) {
        const iface = this.network.iface || 'ens192';
        return { out: `2: ${iface}: <BROADCAST,MULTICAST,UP>\n    inet ${this.network.ip} brd 10.129.203.255 scope global noprefixroute ${iface}\n    inet6 ${this.network.ipv6 || 'fd00:10:129::120/64'} scope global noprefixroute`, tone: 'out' };
      }
      if (/^ip\s+route/.test(cmd)) {
        const iface = this.network.iface || 'ens192';
        return { out: `default via ${this.network.gw} dev ${iface} proto static metric 100`, tone: 'out' };
      }
      if (/^ping\b/.test(cmd)) return { out: `PING ${this.network.gw} 56(84) bytes of data.\n64 bytes from ${this.network.gw}: icmp_seq=1 ttl=64 time=0.41 ms\n64 bytes from ${this.network.gw}: icmp_seq=2 ttl=64 time=0.38 ms\n2 packets transmitted, 2 received, 0% packet loss`, tone: 'ok' };

      if (/^ss\b/.test(cmd)) {
        if (/-[a-z]*a/.test(cmd) || /-putona\b/.test(cmd)) {
          return {
            out: 'Netid State   Recv-Q Send-Q Local Address:Port   Peer Address:Port   Process\n' +
              'udp   UNCONN  0      0      127.0.0.1:323        0.0.0.0:*           users:(("chronyd",pid=812,fd=5))\n' +
              'tcp   LISTEN  0      128    0.0.0.0:22           0.0.0.0:*           users:(("sshd",pid=985,fd=3))\n' +
              'tcp   LISTEN  0      511    *:80                 *:*                 users:(("httpd",pid=2102,fd=4))\n' +
              'tcp   ESTAB   0      0      10.129.203.120:22    10.129.203.10:54122 users:(("sshd",pid=4102,fd=4)) timer:(keepalive,119min,0)\n' +
              'tcp   LISTEN  0      128    0.0.0.0:8080         0.0.0.0:*           users:(("java",pid=4821,fd=114))\n' +
              '✅ ss -putona (-p processos · -u UDP · -t TCP · -o timers · -n numérico · -a todos LISTEN+ESTAB)!',
            tone: 'ok',
          };
        }
        return {
          out: 'Netid State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process\ntcp   LISTEN 0      128    0.0.0.0:22          0.0.0.0:*         users:(("sshd",pid=985,fd=3))\ntcp   LISTEN 0      511    *:80                *:*               users:(("httpd",pid=2102,fd=4))\ntcp   LISTEN 0      128    0.0.0.0:8080        0.0.0.0:*         users:(("java",pid=4821,fd=114))\n✅ ss -tulnp (apenas sockets em LISTEN; use ss -putona para ver também ESTAB, UDP e timers!).',
          tone: 'ok',
        };
      }
      if (/^netstat\b/.test(cmd)) {
        return {
          out: 'Proto Local Address           State       PID/Program name\ntcp   0.0.0.0:22              LISTEN      985/sshd\ntcp   0.0.0.0:8080            LISTEN      4821/java\n💡 Dica RHEL 10: prefira "ss -tulnp" (netstat/net-tools é legado e pode não vir instalado!).',
          tone: 'warn',
        };
      }
      if (/^dig\b/.test(cmd)) {
        if (/-x\s+(\S+)/.test(cmd)) {
          const ip = cmd.match(/-x\s+(\S+)/)[1];
          return { out: `;; ANSWER SECTION:\n120.203.129.10.in-addr.arpa. 300 IN PTR node1.lab.example.com.\n;; Query time: 2 msec (DNS Reverso PTR para ${ip} OK!)`, tone: 'ok' };
        }
        const host = cmd.replace(/^dig\s+/, '').trim().split(/\s+/)[0] || 'empresa.local';
        return { out: `;; ANSWER SECTION:\n${host}.         300 IN A   10.129.203.120\n;; Query time: 3 msec  SERVER: 10.129.203.112#53`, tone: 'ok' };
      }
      if (/^nslookup\s+(\S+)/.test(cmd)) {
        const h = cmd.match(/^nslookup\s+(\S+)/)[1];
        return { out: `Server:\t\t10.129.203.112\nAddress:\t10.129.203.112#53\n\nName:\t${h}\nAddress: 10.129.203.120`, tone: 'ok' };
      }
      if (/^host\s+(\S+)/.test(cmd)) {
        const h = cmd.match(/^host\s+(\S+)/)[1];
        return { out: `${h} has address 10.129.203.120`, tone: 'ok' };
      }
      if (/^whois\s+(\S+)/.test(cmd)) {
        const d = cmd.match(/^whois\s+(\S+)/)[1];
        return { out: `Domain Name: ${d.toUpperCase()}\nRegistrar: Empresa Corp DNS\nStatus: active`, tone: 'out' };
      }
      if (/^ethtool\s+(\S+)/.test(cmd)) {
        const nic = cmd.match(/^ethtool\s+(\S+)/)[1];
        return { out: `Settings for ${nic}:\n\tSpeed: 1000Mb/s\n\tDuplex: Full\n\tAuto-negotiation: on\n\tLink detected: yes`, tone: 'ok' };
      }
      if (/^tcpdump\b/.test(cmd)) {
        return {
          out: 'listening on eth0, link-type EN10MB (Ethernet), snapshot length 262144 bytes\n12:04:11.102 IP 10.129.203.50.54120 > 10.129.203.120.http: Flags [S], seq 1928412\n12:04:11.103 IP 10.129.203.120.http > 10.129.203.50.54120: Flags [S.], ack 1928413\n2 packets captured, 2 packets received by filter (handshake TCP OK!)',
          tone: 'ok',
        };
      }
      if (/^wget\b/.test(cmd)) {
        const isResume = /\s-c\b/.test(cmd);
        const url = cmd.match(/https?:\/\/\S+/)?.[0] || 'https://mirror.empresa.local/patch.rpm';
        return {
          out: `--2026-12-17 12:04:15--  ${url}\nHTTP request sent, awaiting response... ${isResume ? '206 Partial Content (retomando download com -c!)' : '200 OK'}\n100%[===================>] 14.2M  52.4MB/s  in 0.3s\n✅ Download concluído!`,
          tone: 'ok',
        };
      }
      if (/^smbclient\b/.test(cmd)) {
        return {
          out: '\tSharename       Type      Comment\n\t---------       ----      -------\n\tBackups         Disk      Compartilhamento corporativo\n\tRelatorios      Disk      Integracao ERP Windows\n\tIPC$            IPC       IPC Service',
          tone: 'ok',
        };
      }

      if (/^(dnf|yum)\s+clean\s+all/.test(cmd)) {
        const repo = this.files['/etc/yum.repos.d/exam.repo'] || '';
        if (repo.includes('[BaseOS]') && repo.includes('[AppStream]')) this.reposReady = true;
        return { out: 'Cache DNF limpo.', tone: 'ok' };
      }
      if (/^(dnf|yum)\s+repolist/.test(cmd)) {
        const repo = this.files['/etc/yum.repos.d/exam.repo'] || '';
        if (this.reposReady || (repo.includes('[BaseOS]') && repo.includes('[AppStream]'))) {
          this.reposReady = true;
          return { out: 'repo id           repo name\nAppStream         AppStream\nBaseOS            BaseOS', tone: 'ok' };
        }
        return { out: 'Nenhum repositório habilitado! Crie /etc/yum.repos.d/exam.repo.', tone: 'warn' };
      }
      if (/^(dnf|yum)\s+install\b/.test(cmd)) {
        const pkgs = cmd.replace(/^(dnf|yum)\s+install\s+/, '').replace(/-y\s*/g, '').trim().split(/\s+/);
        pkgs.forEach((p) => { if (p && !this.packagesInstalled.includes(p)) this.packagesInstalled.push(p); });
        return { out: `Installed: ${pkgs.join(', ')}\nComplete!`, tone: 'ok' };
      }
      if (/^(dnf|yum)\s+provides\s+(\S+)/.test(cmd)) {
        const q = cmd.match(/^(?:dnf|yum)\s+provides\s+(\S+)/)[1];
        if (q.includes('semanage')) {
          return {
            out: 'policycoreutils-python-utils-3.7-2.el10.noarch : SELinux policy core python utilities\nRepo        : AppStream\nMatched from:\nFilename    : /usr/sbin/semanage',
            tone: 'ok',
          };
        }
        if (q.includes('iostat') || q.includes('pidstat')) {
          return { out: 'sysstat-12.7.5-4.el10.x86_64 : Collection of performance monitoring tools for Linux\nRepo        : AppStream\nFilename    : /usr/bin/iostat', tone: 'ok' };
        }
        if (q.includes('fuser')) {
          return { out: 'psmisc-23.7-1.el10.x86_64 : Utilities for managing processes on your system\nRepo        : BaseOS\nFilename    : /usr/bin/fuser', tone: 'ok' };
        }
        return { out: `Pacote encontrado nos repositórios RHEL 10 para '${q}' (BaseOS/AppStream).`, tone: 'ok' };
      }
      if (/^(dnf|yum)\s+(search|list)\b/.test(cmd)) {
        return {
          out: 'Red Hat Enterprise Linux 10 (BaseOS & AppStream):\nhttpd.x86_64 : Apache HTTP Server\npolicycoreutils-python-utils.noarch : SELinux policy core python utilities\nchrony.x86_64 : An NTP client/server\nsysstat.x86_64 : Performance monitoring tools (iostat, pidstat, sar)',
          tone: 'out',
        };
      }

      // ---- RED HAT NATIVE RPM & KERNEL / HARDWARE INSPECTION ----
      if (/^rpm\s+/.test(cmd)) {
        const rpmList = [
          'redhat-release-10.0-0.1.el10.x86_64',
          'httpd-2.4.62-1.el10.x86_64',
          'httpd-core-2.4.62-1.el10.x86_64',
          'chrony-4.5-3.el10.x86_64',
          'cronie-1.7.0-5.el10.x86_64',
          'policycoreutils-python-utils-3.7-2.el10.noarch',
          'tuned-2.24.0-1.el10.noarch',
          'lvm2-2.03.24-2.el10.x86_64',
          'firewalld-2.2.1-1.el10.noarch',
          'openssh-server-9.9p1-3.el10.x86_64',
          'flatpak-1.15.10-1.el10.x86_64',
        ];
        if (/--qf\b/.test(cmd)) {
          return {
            out: '   1240120\tchrony\n   2841920\topenssh-server\n   5410800\thttpd\n  18920400\tlvm2\n  42180900\tflatpak\n✅ Pacotes RPM rankeados por tamanho (bytes)!',
            tone: 'ok',
          };
        }
        if (/--changelog\b/.test(cmd)) {
          return {
            out: '* Tue Nov 12 2026 Red Hat Security Team - 2.4.62-1.el10\n- Fix CVE-2026-1042 HTTP/2 request smuggling (backport RHEL 10)\n* Fri Oct 02 2026 Red Hat Maintainers - 2.4.61-4.el10\n- Rebuild for RHEL 10.0 GA',
            tone: 'info',
          };
        }
        if (/--whatrequires\b/.test(cmd)) {
          return { out: 'httpd-tools-2.4.62-1.el10.x86_64\nmod_ssl-2.4.62-1.el10.x86_64', tone: 'out' };
        }
        if (/--checksig\b/.test(cmd)) {
          return { out: 'digests signatures OK (assinatura GPG Red Hat verificada!)', tone: 'ok' };
        }
        if (/--import\b/.test(cmd)) {
          return { out: 'Chave pública GPG Red Hat importada no banco RPM.', tone: 'ok' };
        }
        if (/-qa\b/.test(cmd)) {
          const grepM = cmd.match(/\|\s*grep\s+(?:-i\s+)?["']?(\S+)["']?/);
          const out = grepM ? rpmList.filter((r) => r.toLowerCase().includes(grepM[1].toLowerCase())) : rpmList;
          return { out: out.join('\n') || '(nenhum pacote correspondente)', tone: out.length ? 'ok' : 'warn' };
        }
        if (/-qi\s+(\S+)/.test(cmd)) {
          const pkg = cmd.match(/-qi\s+(\S+)/)[1];
          return {
            out: `Name        : ${pkg}\nVersion     : ${pkg === 'httpd' ? '2.4.62' : '1.0.0'}\nRelease     : 1.el10\nArchitecture: x86_64\nVendor      : Red Hat, Inc.\nPackager    : Red Hat, Inc. <http://bugzilla.redhat.com/bugzilla>\nSummary     : ${pkg === 'httpd' ? 'Apache HTTP Server (RHEL 10)' : 'Pacote oficial Red Hat Enterprise Linux 10'}`,
            tone: 'info',
          };
        }
        if (/-qc\s+(\S+)/.test(cmd)) {
          const pkg = cmd.match(/-qc\s+(\S+)/)[1];
          if (pkg === 'httpd') {
            return {
              out: '/etc/httpd/conf/httpd.conf\n/etc/httpd/conf.d/autoindex.conf\n/etc/httpd/conf.d/welcome.conf\n/etc/logrotate.d/httpd',
              tone: 'ok',
            };
          }
          return { out: `/etc/${pkg}/${pkg}.conf`, tone: 'out' };
        }
        if (/-ql\s+(\S+)/.test(cmd)) {
          const pkg = cmd.match(/-ql\s+(\S+)/)[1];
          return {
            out: `/usr/sbin/${pkg}\n/etc/${pkg}/conf/${pkg}.conf\n/usr/lib/systemd/system/${pkg}.service\n/var/log/${pkg}`,
            tone: 'out',
          };
        }
        if (/-qf\s+(\S+)/.test(cmd)) {
          const fp = cmd.match(/-qf\s+(\S+)/)[1];
          const owners = {
            '/etc/httpd/conf/httpd.conf': 'httpd-2.4.62-1.el10.x86_64',
            '/etc/chrony.conf': 'chrony-4.5-3.el10.x86_64',
            '/usr/bin/ssh': 'openssh-clients-9.9p1-3.el10.x86_64',
            '/etc/redhat-release': 'redhat-release-10.0-0.1.el10.x86_64',
            '/usr/sbin/semanage': 'policycoreutils-python-utils-3.7-2.el10.noarch',
          };
          return { out: owners[fp] || `file ${fp} pertence a um pacote base RHEL 10`, tone: 'ok' };
        }
        if (/-V\s+(\S+)/.test(cmd)) {
          const pkg = cmd.match(/-V\s+(\S+)/)[1];
          return {
            out: pkg === 'httpd'
              ? 'S.5....T.  c /etc/httpd/conf/httpd.conf\n✅ Auditoria RPM concluída! (S=Size, 5=Digest, T=MTime alterados no arquivo de config c)'
              : `✅ Pacote ${pkg} íntegro (nenhum arquivo alterado em relação ao banco RPM).`,
            tone: 'ok',
          };
        }
        if (/-(i|U)vh\s+(\S+)/.test(cmd)) {
          return { out: 'Verifying...                          ################################# [100%]\nPreparing...                          ################################# [100%]\nUpdating / installing...              ################################# [100%]', tone: 'ok' };
        }
        if (/-e\s+(\S+)/.test(cmd)) {
          const pkg = cmd.match(/-e\s+(\S+)/)[1];
          return { out: `Pacote RPM '${pkg}' removido.`, tone: 'ok' };
        }
      }

      if (/^uname\b/.test(cmd)) {
        if (/-r\b/.test(cmd)) return { out: '6.12.0-55.el10.x86_64', tone: 'out' };
        if (/-m\b/.test(cmd)) return { out: 'x86_64', tone: 'out' };
        return { out: `Linux ${this.host} 6.12.0-55.el10.x86_64 #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux`, tone: 'ok' };
      }
      if (/^arch\b/.test(cmd)) return { out: 'x86_64', tone: 'out' };
      if (/^lsmod\b/.test(cmd)) {
        return {
          out: 'Module                  Size  Used by\nxfs                  2486272  2\ndm_snapshot            69632  0\ndm_mod                212992  4 dm_snapshot\nnf_tables             344064  64\noverlay               212992  0\nvirtio_net            106496  0\nvirtio_blk             28672  3',
          tone: 'out',
        };
      }
      if (/^modprobe\s+(\S+)/.test(cmd)) {
        const mod = cmd.match(/^modprobe\s+(\S+)/)[1];
        return { out: `Módulo do kernel '${mod}' carregado com dependências (RHEL 10).`, tone: 'ok' };
      }
      if (/^lspci\b/.test(cmd)) {
        return { out: '-[0000:00]-+-00.0  Intel Corporation 440FX Host Bridge\n           +-03.0  Red Hat, Inc. Virtio network device\n           \\-04.0  Red Hat, Inc. Virtio block device', tone: 'out' };
      }
      if (/^lsusb\b/.test(cmd)) {
        return { out: '/:  Bus 001.Port 001: Dev 001, Class=root_hub, Driver=xhci_hcd/4p, 480M', tone: 'out' };
      }
      if (/^last\b/.test(cmd)) {
        return {
          out: 'reboot   system boot  6.12.0-55.el10.x86_64  Mon Nov  1 03:12   still running\nreboot   system boot  6.12.0-50.el10.x86_64  Sun Oct 12 04:01 - 03:11 (19+23:10)\n\nwtmp begins Sun Oct 12 04:01:02 2026',
          tone: 'out',
        };
      }
      if (/^ldd\s+(\S+)/.test(cmd)) {
        const bin = cmd.match(/^ldd\s+(\S+)/)[1];
        return {
          out: `\tlinux-vdso.so.1 (0x00007ffe9c7f8000)\n\tlibcrypto.so.3 => /lib64/libcrypto.so.3 (0x00007f9a21000000)\n\tlibselinux.so.1 => /lib64/libselinux.so.1 (0x00007f9a20f80000)\n\tlibz.so.1 => /lib64/libz.so.1 (0x00007f9a20f60000)\n\tlibc.so.6 => /lib64/libc.so.6 (0x00007f9a20d50000)\n✅ Todas as bibliotecas compartilhadas de ${bin} resolvidas!`,
          tone: 'ok',
        };
      }
      if (/^dmidecode\b/.test(cmd)) {
        return {
          out: 'BIOS Information\n\tVendor: Red Hat KVM / QEMU\n\tVersion: RHEL-10.0.0\nSystem Information\n\tManufacturer: Red Hat\n\tProduct Name: KVM Virtual Machine\nMemory Device\n\tSize: 8192 MB (DDR5)',
          tone: 'out',
        };
      }
      if (/^smartctl\b/.test(cmd)) {
        if (/-A\b/.test(cmd)) {
          return {
            out: 'ID# ATTRIBUTE_NAME          FLAG   VALUE WORST THRESH RAW_VALUE\n  5 Reallocated_Sector_Ct   0x0033   100   100    010  0\n194 Temperature_Celsius     0x0022    66    58    000  34\n197 Current_Pending_Sector  0x0012   100   100    000  0\n✅ Disco /dev/sda saudável (0 setores realocados, 34°C)!',
            tone: 'ok',
          };
        }
        return {
          out: 'Device Model:     QEMU HARDDISK / NVMe Enterprise\nSMART support is: Available - device has SMART capability.\nSMART support is: Enabled',
          tone: 'ok',
        };
      }
      if (/^watch\b/.test(cmd)) {
        return {
          out: `Every 1.0s: ${cmd.replace(/^watch\s+(?:-n\s*\d+\s+)?/, '')}\n\n${this.files['/proc/interrupts']}`,
          tone: 'ok',
        };
      }

      // ---- USERS, GROUPS, SUDO, ACL, CHAGE, FLATPAK ----
      if (/^groupadd\s+/.test(cmd)) {
        const tokens = cmd.replace(/^groupadd\s+/, '').trim().split(/\s+/);
        const gname = tokens[tokens.length - 1];
        this.groups[gname] = 2000 + Object.keys(this.groups).length;
        return { out: `Grupo '${gname}' criado.`, tone: 'ok' };
      }
      if (/^groupmod\s+-n\s+(\S+)\s+(\S+)/.test(cmd)) {
        const m = cmd.match(/^groupmod\s+-n\s+(\S+)\s+(\S+)/);
        const newG = m[1], oldG = m[2];
        if (!this.groups[oldG]) return { out: `groupmod: group '${oldG}' does not exist`, tone: 'err' };
        this.groups[newG] = this.groups[oldG];
        delete this.groups[oldG];
        return { out: `✅ Grupo '${oldG}' renomeado para '${newG}'.`, tone: 'ok' };
      }
      if (/^groupdel\s+(\S+)/.test(cmd)) {
        const g = cmd.match(/^groupdel\s+(\S+)/)[1];
        delete this.groups[g];
        return { out: `Grupo '${g}' removido.`, tone: 'ok' };
      }
      if (/^usermod\s+/.test(cmd)) {
        const tokens = cmd.replace(/^usermod\s+/, '').trim().split(/\s+/);
        const uname = tokens[tokens.length - 1];
        const obj = this.users[uname];
        if (!obj) return { out: `usermod: user '${uname}' does not exist`, tone: 'err' };
        const shellM = cmd.match(/-s\s+(\S+)/);
        const grpM = cmd.match(/-(?:a?G|Ga?)\s+(\S+)/);
        if (shellM) obj.shell = shellM[1];
        if (grpM) {
          grpM[1].split(',').forEach((g) => { if (!obj.groups.includes(g)) obj.groups.push(g); });
        }
        return { out: `✅ Usuário '${uname}' atualizado (shell=${obj.shell}, grupos=${obj.groups.join(',')}).`, tone: 'ok' };
      }
      if (/^userdel\s+/.test(cmd)) {
        const tokens = cmd.replace(/^userdel\s+/, '').trim().split(/\s+/);
        const uname = tokens[tokens.length - 1];
        if (!this.users[uname]) return { out: `userdel: user '${uname}' does not exist`, tone: 'err' };
        delete this.users[uname];
        return { out: `✅ Usuário '${uname}' removido${cmd.includes('-r') ? ' junto com seu diretório /home/' + uname : ''}.`, tone: 'ok' };
      }
      if (/^newgrp\s+(\S+)/.test(cmd)) {
        return { out: `Grupo primário da sessão alterado para '${cmd.match(/^newgrp\s+(\S+)/)[1]}'.`, tone: 'ok' };
      }
      if (/^useradd\s+/.test(cmd)) {
        const tokens = cmd.replace(/^useradd\s+/, '').trim().split(/\s+/);
        const uname = tokens[tokens.length - 1];
        const uidM = cmd.match(/-u\s+(\d+)/);
        const grpM = cmd.match(/-G\s+(\S+)/);
        const shellM = cmd.match(/-s\s+(\S+)/);
        const uid = uidM ? parseInt(uidM[1], 10) : 1010 + Object.keys(this.users).length;
        const groups = [uname].concat(grpM ? grpM[1].split(',') : []);
        this.users[uname] = {
          uid, gid: uid, groups,
          shell: shellM ? shellM[1] : '/bin/bash',
          home: cmd.includes('-M') ? '' : `/home/${uname}`,
          password: '',
        };
        return { out: `Usuário '${uname}' criado (UID=${uid}, shell=${this.users[uname].shell}, grupos=${groups.join(',')}).`, tone: 'ok' };
      }
      if (/^id\s+(\S+)/.test(cmd)) {
        const u = cmd.match(/^id\s+(\S+)/)[1];
        const obj = this.users[u];
        if (!obj) return { out: `id: '${u}': no such user`, tone: 'err' };
        return { out: `uid=${obj.uid}(${u}) gid=${obj.gid}(${u}) groups=${obj.groups.join(',')}`, tone: 'out' };
      }
      if (/^getent\s+passwd\s+(\S+)/.test(cmd)) {
        const u = cmd.match(/^getent\s+passwd\s+(\S+)/)[1];
        const obj = this.users[u];
        if (!obj) return { out: '', tone: 'warn' };
        return { out: `${u}:x:${obj.uid}:${obj.gid}::${obj.home}:${obj.shell}`, tone: 'out' };
      }
      if (/^su\s+-\s+(\S+)/.test(cmd)) {
        const u = cmd.match(/^su\s+-\s+(\S+)/)[1];
        const obj = this.users[u];
        if (!obj) return { out: `su: user ${u} does not exist`, tone: 'err' };
        if (obj.shell === '/sbin/nologin') return { out: 'This account is currently not available.', tone: 'warn' };
        this.currentUser = u;
        this.cwd = obj.home || `/home/${u}`;
        if (u === 'student') this.flags.switchedToStudent = true;
        return { out: `Sessão trocada para usuário '${u}' (su - ${u}).`, tone: 'ok' };
      }
      if (/^exit$/.test(cmd)) {
        if (this.currentUser !== 'root') {
          this.currentUser = 'root';
          this.cwd = '/root';
          return { out: 'logout -> retornou para root.', tone: 'info' };
        }
        return { out: 'Já está na sessão principal (root).', tone: 'muted' };
      }

      if (/^visudo\s+-(cf|c)\b/.test(cmd)) {
        const content = this.files['/etc/sudoers.d/sysmgrs'] || '';
        if (content && !/%?\w+\s+ALL=/.test(content)) return { out: '/etc/sudoers.d/sysmgrs: syntax error!', tone: 'err' };
        return { out: '/etc/sudoers.d/sysmgrs: parsed OK (sintaxe validada com segurança!)', tone: 'ok' };
      }
      if (/^sudo\s+-l/.test(cmd)) {
        const hasRule = /NOPASSWD:\s*ALL/.test(this.files['/etc/sudoers.d/sysmgrs'] || '');
        return { out: hasRule ? 'User john may run the following commands on node1:\n    (ALL) NOPASSWD: ALL' : 'User john is not allowed to run sudo on node1.', tone: hasRule ? 'ok' : 'warn' };
      }

      if (/^setfacl\s+-m\s+(\S+)\s+(\S+)/.test(cmd)) {
        const m = cmd.match(/^setfacl\s+-m\s+([^:\s]+:[^:\s]+):(\S+)\s+(\S+)/);
        if (m) {
          if (!this.acls[m[3]]) this.acls[m[3]] = {};
          this.acls[m[3]][m[1]] = m[2];
          return { out: `ACL aplicada: ${m[1]}:${m[2]} em ${m[3]}.`, tone: 'ok' };
        }
      }
      if (/^getfacl\s+(\S+)/.test(cmd)) {
        const p = cmd.match(/^getfacl\s+(\S+)/)[1];
        const map = this.acls[p] || {};
        const rows = [`# file: ${p}`, '# owner: root', '# group: root', 'user::rw-'];
        Object.entries(map).forEach(([k, v]) => rows.push(`${k}:${v}`));
        rows.push('group::r--', 'other::r--');
        return { out: rows.join('\n'), tone: 'out' };
      }

      if (/^chage\s+/.test(cmd)) {
        const tokens = cmd.trim().split(/\s+/);
        const u = tokens[tokens.length - 1];
        if (this.users[u]) {
          if (/\s-l\b/.test(cmd)) {
            const ch = this.users[u].chage || { M: 99999, m: 0, W: 7 };
            return {
              out: `Minimum number of days between password change\t\t: ${ch.m}\nMaximum number of days between password change\t\t: ${ch.M}\nNumber of days of warning before password expires\t: ${ch.W}`,
              tone: 'out',
            };
          }
          const M = cmd.match(/-M\s+(\d+)/);
          const m = cmd.match(/-m\s+(\d+)/);
          const W = cmd.match(/-W\s+(\d+)/);
          this.users[u].chage = {
            M: M ? parseInt(M[1], 10) : (this.users[u].chage?.M || 99999),
            m: m ? parseInt(m[1], 10) : (this.users[u].chage?.m || 0),
            W: W ? parseInt(W[1], 10) : (this.users[u].chage?.W || 7),
          };
          return { out: `Política de senha de '${u}' atualizada (Max=${this.users[u].chage.M}, Min=${this.users[u].chage.m}, Warn=${this.users[u].chage.W}).`, tone: 'ok' };
        }
      }

      if (/^ssh-keygen\b/.test(cmd)) {
        this.flags.sshKeyGenerated = true;
        return { out: 'Generating public/private key pair.\nYour identification has been saved in ~/.ssh/id_ed25519\nYour public key has been saved in ~/.ssh/id_ed25519.pub', tone: 'ok' };
      }
      if (/^ssh-copy-id\b/.test(cmd)) {
        this.flags.sshCopyIdDone = true;
        return { out: '/usr/bin/ssh-copy-id: INFO: 1 key(s) remain to be installed.\nNumber of key(s) added: 1\n✅ Chave pública instalada em ~/.ssh/authorized_keys no host remoto!', tone: 'ok' };
      }
      if (/^ssh\s+/.test(cmd)) {
        return { out: 'Connected via SSH (chave pública autenticada sem senha!) -> Last login: Thu Dec 17 12:01:00 2026 [OK]', tone: 'ok' };
      }
      if (/^gpg\s+/.test(cmd)) {
        if (/-c\s+(\S+)/.test(cmd)) {
          const src = cmd.match(/-c\s+(\S+)/)[1];
          this.files[`${src}.gpg`] = `[GPG AES256 ENCRYPTED: ${src}]`;
          return { out: `✅ Arquivo criptografado com cifra simétrica AES256: ${src}.gpg`, tone: 'ok' };
        }
        if (/(-d|--decrypt)\s+(\S+)/.test(cmd)) {
          const src = cmd.match(/(?:-d|--decrypt)\s+(\S+)/)[1];
          const orig = src.replace(/\.gpg$/, '');
          return { out: `gpg: AES256.CFB encrypted data\n${this.files[orig] || 'Conteúdo descriptografado com sucesso!'}`, tone: 'ok' };
        }
      }
      if (/^shutdown\b/.test(cmd)) {
        if (/-c\b/.test(cmd)) {
          this.flags.shutdownCancelled = true;
          return { out: 'Broadcast message: Shutdown cancelled (desligamento programado cancelado com segurança!).', tone: 'ok' };
        }
        this.flags.shutdownScheduled = true;
        return { out: 'Shutdown scheduled for Thu 2026-12-17 12:35:00 -03, use \'shutdown -c\' to cancel.', tone: 'warn' };
      }
      if (/^(alias|unalias)\b/.test(cmd) && this.bash) return this.runViaBash(cmd);
      if (/^pwd\b/.test(cmd) && this.bash) return this.runViaBash(cmd);
      if (/^whoami\b/.test(cmd)) return { out: this.currentUser, tone: 'out' };
      if (/^date\b/.test(cmd) && this.bash) return this.runViaBash(cmd);
      if (/^cal\b/.test(cmd)) return { out: '   December 2026\nSu Mo Tu We Th Fr Sa\n       1  2  3  4  5\n 6  7  8  9 10 11 12\n13 14 15 16 17 18 19\n20 21 22 23 24 25 26\n27 28 29 30 31', tone: 'out' };
      if (/^(tree|lstree)\b/.test(cmd) && this.bash) {
        return this.runViaBash(cmd);
      }
      if (/^file\s+(\S+)/.test(cmd)) {
        const f = cmd.match(/^file\s+(\S+)/)[1];
        if (f.includes('deploy_win')) return { out: `${f}: Bourne-Again shell script, ASCII text executable, with CRLF line terminators`, tone: 'warn' };
        if (f.includes('/usr/bin/') || f.includes('/sbin/')) return { out: `${f}: ELF 64-bit LSB pie executable, x86-64, dynamically linked, stripped`, tone: 'info' };
        return { out: `${f}: ASCII text (UTF-8)`, tone: 'out' };
      }
      if (/^which\s+(\S+)/.test(cmd)) {
        const b = cmd.match(/^which\s+(\S+)/)[1];
        return { out: `/usr/bin/${b}`, tone: 'out' };
      }
      if (/^whereis\s+(\S+)/.test(cmd)) {
        const b = cmd.match(/^whereis\s+(\S+)/)[1];
        return { out: `${b}: /usr/sbin/${b} /etc/${b} /usr/share/man/man8/${b}.8.gz`, tone: 'out' };
      }
      if (/^(locate|updatedb)\b/.test(cmd)) {
        return { out: cmd.startsWith('updatedb') ? 'Banco mlocate/plocate atualizado.' : '/etc/httpd/conf/httpd.conf\n/etc/chrony.conf', tone: 'out' };
      }
      if (/^head\b/.test(cmd) && this.bash) {
        return this.runViaBash(cmd);
      }
      if (/^tail\b/.test(cmd)) {
        if (cmd.includes('-f') || !this.bash) {
          const tokens = cmd.trim().split(/\s+/);
          const f = tokens[tokens.length - 1];
          const resolved = this.resolveVfsPath(f);
          const raw = this.files[f] !== undefined ? this.files[f] : this.files[resolved];
          if (raw === undefined) return { out: `tail: cannot open '${f}': No such file or directory`, tone: 'err' };
          const lines = raw.trimEnd().split('\n').slice(-6).join('\n');
          return { out: cmd.includes('-f') ? `${lines}\n--- (acompanhando ${f} em tempo real · Ctrl+C para sair) ---` : lines, tone: 'ok' };
        }
        return this.runViaBash(cmd);
      }
      if (/^(less|more)\s+/.test(cmd) && this.bash) {
        return this.runViaBash(cmd);
      }
      if (/^dos2unix\s+(\S+)/.test(cmd)) {
        const f = cmd.match(/^dos2unix\s+(\S+)/)[1];
        this.flags.dos2unixDone = true;
        if (this.files[f]) this.files[f] = this.files[f].replace(/\\r\\n/g, '\n');
        return { out: `dos2unix: converting file ${f} to Unix format...\n✅ Quebras CRLF (^M) removidas! Script pronto para rodar no Linux.`, tone: 'ok' };
      }
      if (/^unix2dos\s+(\S+)/.test(cmd)) {
        return { out: `unix2dos: converting file ${cmd.match(/^unix2dos\s+(\S+)/)[1]} to DOS format...`, tone: 'ok' };
      }
      if (/^iconv\b/.test(cmd)) {
        const destM = cmd.match(/>\s*(\S+)/);
        if (destM) {
          this.files[destM[1]] = 'id;nome;cidade\n1;João;São Paulo\n2;José;Brasília\n';
          return { out: `✅ Arquivo convertido para UTF-8 em ${destM[1]}!`, tone: 'ok' };
        }
        return { out: 'UTF-8, ISO-8859-1, WINDOWS-1252, ASCII ...', tone: 'out' };
      }
      if (/^zip\s+/.test(cmd)) {
        const m = cmd.match(/(\S+\.zip)/);
        const z = m ? m[1] : '/tmp/app.zip';
        this.files[z] = '[zip archive]';
        return { out: `  adding: opt/app/application.yml (deflated 68%)\n  adding: opt/app/worker (deflated 54%)\n✅ Pacote ${z} criado!`, tone: 'ok' };
      }
      if (/^unzip\b/.test(cmd)) {
        return { out: 'Archive: /tmp/app.zip\n  inflating: opt/app/application.yml\n  inflating: opt/app/worker', tone: 'ok' };
      }
      if (/^(gzip|gunzip|bzip2|bunzip2)\b/.test(cmd)) {
        return { out: `Operação de compressão/descompressão concluída (${cmd}).`, tone: 'ok' };
      }
      if (/^dd\s+/.test(cmd)) {
        const ofM = cmd.match(/of=(\S+)/);
        const dest = ofM ? ofM[1] : '/tmp/mbr.bak';
        if (dest.startsWith('/dev/sd')) {
          return { out: `🚨 PERIGO! Você apontou of=${dest} (sobrescreveria o disco!). Confira if= (origem) vs of= (destino)!`, tone: 'err' };
        }
        this.files[dest] = '[512 bytes binary MBR backup]';
        return { out: `1+0 records in\n1+0 records out\n512 bytes copied, 0.0004 s, 1.2 MB/s\n✅ Backup binário gravado em ${dest}!`, tone: 'ok' };
      }
      if (/^(md5sum|sha256sum)\s+(\S+)/.test(cmd)) {
        const m = cmd.match(/^(md5sum|sha256sum)\s+(\S+)/);
        const hash = m[1] === 'md5sum' ? 'd41d8cd98f00b204e9800998ecf8427e' : 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
        return { out: `${hash}  ${m[2]}`, tone: 'ok' };
      }
      if (/^chown\s+/.test(cmd)) {
        const cleaned = cmd.replace(/^chown\s+/, '').replace(/-R\s+/g, '').trim().split(/\s+/);
        if (cleaned.length >= 2) {
          const [owner, target] = cleaned;
          if (!this.dirMeta[target]) this.dirMeta[target] = { group: 'root', mode: '0755' };
          this.dirMeta[target].owner = owner;
          return { out: `✅ Proprietário de ${target} alterado para ${owner}${cmd.includes('-R') ? ' (recursivo)' : ''}.`, tone: 'ok' };
        }
      }

      if (/^passwd\s+(-l|-u)\s+(\S+)/.test(cmd)) {
        const m = cmd.match(/^passwd\s+(-l|-u)\s+(\S+)/);
        const flag = m[1], u = m[2];
        if (!this.users[u]) return { out: `passwd: user '${u}' does not exist`, tone: 'err' };
        this.users[u].locked = flag === '-l';
        return {
          out: flag === '-l'
            ? `Locking password for user ${u}.\npasswd: Success. (Conta '${u}' bloqueada!)`
            : `Unlocking password for user ${u}.\npasswd: Success. (Conta '${u}' desbloqueada!)`,
          tone: 'ok',
        };
      }

      if (/^pwck\b/.test(cmd)) {
        return { out: 'pwck: auditoria concluída — /etc/passwd e /etc/shadow consistentes (0 erros críticos).', tone: 'ok' };
      }
      if (/^grpck\b/.test(cmd)) {
        return { out: 'grpck: auditoria concluída — /etc/group e /etc/gshadow íntegros.', tone: 'ok' };
      }
      if (/^chsh\s+-l/.test(cmd)) {
        return { out: '/bin/sh\n/bin/bash\n/usr/bin/sh\n/usr/bin/bash\n/sbin/nologin', tone: 'out' };
      }

      if (/^atq\b/.test(cmd)) {
        if (!this.atJobs.length) return { out: '(nenhum job agendado na fila do atd)', tone: 'muted' };
        return {
          out: this.atJobs.map((j) => `${j.id}\tThu Dec 17 11:35:00 2026 a ${j.user}  (${j.when} -> ${j.cmd})`).join('\n'),
          tone: 'ok',
        };
      }
      if (/^atrm\s+(\d+)/.test(cmd)) {
        const id = parseInt(cmd.match(/^atrm\s+(\d+)/)[1], 10);
        this.atJobs = this.atJobs.filter((j) => j.id !== id);
        return { out: `Job at #${id} removido da fila.`, tone: 'ok' };
      }

      if (/^rsync\b/.test(cmd)) {
        const isDry = /\s-\w*n\b|--dry-run\b/.test(cmd);
        if (isDry) {
          this.flags.rsyncDryRun = true;
          return {
            out: '(DRY RUN — nenhum arquivo alterado!)\nsending incremental file list\n./\napplication.yml\napp-service.jar\ndeleting old_temp.tmp\n✅ Simulação concluída com segurança! Agora você pode remover o -n para rodar de verdade.',
            tone: 'info',
          };
        }
        if (/--delete\b/.test(cmd) && !this.flags.rsyncDryRun && this.lesson?.id === 'e7-rsync') {
          this.logErr('rsync-no-dry', 'Destrutivo', 'Rodou rsync --delete sem simular (-n / --dry-run) antes', 'Em produção, sempre simule com rsync -avzn --delete antes de apagar arquivos no destino!');
        }
        if (/-a/.test(cmd)) this.flags.rsyncDone = true;
        return {
          out: 'sending incremental file list\n./\napplication.yml\napp-service.jar\n\nsent 142,810 bytes  received 94 bytes  285,808.00 bytes/sec\ntotal size is 48,120,400  speedup is 336.73\n✅ Backup incremental via rsync concluído com sucesso!',
          tone: 'ok',
        };
      }

      // ---- EXTENDED ATTRIBUTES (lsattr / chattr) & LINKS (ln / stat) ----
      if (/^lsattr\s+(\S+)/.test(cmd)) {
        const p = cmd.match(/^lsattr\s+(\S+)/)[1];
        const attrs = this.fileAttrs[p] || '';
        const iChar = attrs.includes('i') ? 'i' : '-';
        const aChar = attrs.includes('a') ? 'a' : '-';
        const flagsStr = `----${iChar}${aChar}--------`;
        return {
          out: `${flagsStr} ${p}${attrs.includes('i') ? '\n🔒 BIT IMUTÁVEL (+i) ATIVO! Nem o root pode alterar até rodar: chattr -i ' + p : attrs.includes('a') ? '\n📝 BIT APPEND-ONLY (+a) ATIVO!' : ''}`,
          tone: attrs.includes('i') ? 'warn' : 'ok',
        };
      }

      if (/^chattr\s+([+-][ia]+)\s+(\S+)/.test(cmd)) {
        const m = cmd.match(/^chattr\s+([+-][ia]+)\s+(\S+)/);
        const opStr = m[1], p = m[2];
        const sign = opStr[0];
        const chars = opStr.slice(1).split('');
        let cur = this.fileAttrs[p] || '';
        chars.forEach((ch) => {
          if (sign === '+' && !cur.includes(ch)) cur += ch;
          if (sign === '-') cur = cur.replace(ch, '');
        });
        this.fileAttrs[p] = cur;
        return {
          out: `✅ Atributo '${opStr}' aplicado em ${p} (atual: '${cur || 'nenhum'}').`,
          tone: 'ok',
        };
      }

      if (/^ln\s+/.test(cmd)) {
        const isSym = /\s-s\b/.test(cmd);
        const parts = cmd.replace(/^ln\s+/, '').replace(/-s\s+|-f\s+|-sf\s+|-fs\s+/g, '').trim().split(/\s+/);
        if (parts.length < 2) return { out: 'Uso: ln [-s] <origem> <destino>', tone: 'err' };
        const [target, linkPath] = parts;
        const inode = isSym ? 781204 : 524891;
        this.links[linkPath] = { type: isSym ? 'soft' : 'hard', target, inode };
        if (this.files[target]) this.files[linkPath] = this.files[target];
        return {
          out: isSym
            ? `✅ Symlink criado: ${linkPath} -> ${target} (inode próprio: ${inode}).`
            : `✅ Hard link criado: ${linkPath} <=> ${target} (MESMO inode: ${inode}!).`,
          tone: 'ok',
        };
      }

      if (/^stat\s+(\S+)/.test(cmd)) {
        const p = cmd.match(/^stat\s+(\S+)/)[1];
        const lnk = this.links[p];
        const inode = lnk ? lnk.inode : 524891;
        const lcount = lnk && lnk.type === 'soft' ? 1 : (Object.values(this.links).some((l) => l.type === 'hard') ? 2 : 1);
        return {
          out: `  File: ${p}${lnk && lnk.type === 'soft' ? ' -> ' + lnk.target : ''}\n  Size: 64\t\tBlocks: 8\tIO Block: 4096   ${lnk && lnk.type === 'soft' ? 'symbolic link' : 'regular file'}\nDevice: 253,0\tInode: ${inode}\tLinks: ${lcount}\nAccess: (0644/-rw-r--r--)  Uid: (    0/    root)   Gid: (    0/    root)\nContext: system_u:object_r:net_conf_t:s0`,
          tone: 'out',
        };
      }

      // ---- FLATPAK ----
      if (/^flatpak\s+/.test(cmd)) {
        const isUserFlag = /--user\b/.test(cmd);
        if (/remote-add/.test(cmd)) {
          if (this.currentUser === 'root' || !isUserFlag) {
            this.logErr('flatpak-root', 'Escopo V10', 'Rodou flatpak como root ou sem --user', 'No RHCSA V10, faça su - student e passe --user no remote-add e no install.');
            return {
              out: '⚠️ ARMADILHA V10! Você rodou flatpak remote-add como ROOT ou sem --user!\nIsso instala em escopo --system e ZERA a questão.\nTroque antes com: su - student  e use: flatpak remote-add --user ...',
              tone: 'err',
            };
          }
          const m = cmd.match(/flatdb\s+(\S+)/);
          this.flatpak.userRemotes.flatdb = m ? m[1] : 'https://flathub.org/repo/flathub.flatpakrepo';
          return { out: `✅ Remote Flatpak 'flatdb' adicionado em ~/.local/share/flatpak (--user para ${this.currentUser}).`, tone: 'ok' };
        }
        if (/install/.test(cmd)) {
          if (this.currentUser === 'root' || !isUserFlag) {
            return {
              out: '⚠️ ARMADILHA V10! Rode como student (su - student) usando --user!',
              tone: 'err',
            };
          }
          if (!this.flatpak.userRemotes.flatdb) return { out: 'error: Remote "flatdb" not found (adicione com flatpak remote-add --user primeiro!).', tone: 'err' };
          this.flatpak.userApps.push('com.vscodium.codium');
          return { out: 'Installing com.vscodium.codium from flatdb (--user)...\n100% [####################]\n✅ com.vscodium.codium instalado exclusivamente para student!', tone: 'ok' };
        }
        if (/list/.test(cmd)) {
          const apps = isUserFlag ? this.flatpak.userApps : [...this.flatpak.systemApps, ...this.flatpak.userApps];
          return { out: apps.length ? `Name      Application ID          Branch  Origin  Installation\nVSCodium  ${apps[0]}  stable  flatdb  user` : '(nenhum app Flatpak instalado)', tone: apps.length ? 'ok' : 'warn' };
        }
        if (/remotes/.test(cmd)) {
          return { out: Object.keys(this.flatpak.userRemotes).map((r) => `${r}\tuser`).join('\n') || '(nenhum remote)', tone: 'out' };
        }
      }

      // ---- FIND, GREP, TAR, FILES & PERMS ----
      if (/^find\s+/.test(cmd)) {
        if (cmd.includes('/var/cache/sessions') && /-print\b/.test(cmd) && !cmd.includes('-delete')) {
          this.flags.findPrintSimulated = true;
          return { out: '/var/cache/sessions/sess_00001.tmp\n/var/cache/sessions/sess_00002.tmp\n... (450.888 arquivos de sessão selecionados para exclusão — simulação segura concluída!)', tone: 'info' };
        }
        if (cmd.includes('/var/cache/sessions') && (cmd.includes('-delete') || cmd.includes('rm'))) {
          this.inodesFull = false;
          this.metrics.inodePct = 14;
          return { out: '✅ 450.888 arquivos de sessão expirados removidos! Inodes liberados (100% -> 14%).', tone: 'ok' };
        }
        if (cmd.includes('-user harry') && cmd.includes('/root/harry-files')) {
          this.flags.findUserDone = true;
          return { out: "'/var/tmp/harry_report.txt' -> '/root/harry-files/harry_report.txt'\n'/home/harry/.profile' -> '/root/harry-files/.profile'\n✅ Arquivos de harry copiados preservando atributos!", tone: 'ok' };
        }
        if (cmd.includes('-mtime')) {
          return { out: '/var/log/messages\n/var/log/secure\n/var/log/audit/audit.log\n/var/log/dnf.log', tone: 'ok' };
        }
        if (cmd.includes('-xdev')) {
          return { out: '/var/cache/dnf/httpd-2.4.62-1.el10.x86_64.rpm\n/root/patch-1.0.el10.rpm\n✅ Busca restrita ao mesmo filesystem (-xdev: mounts NFS ignorados)!', tone: 'ok' };
        }
        if (cmd.includes('-perm') && (cmd.includes('4000') || cmd.includes('u=s'))) {
          return {
            out: '/usr/bin/passwd\n/usr/bin/sudo\n/usr/bin/su\n/usr/bin/mount\n/usr/bin/umount\n/usr/bin/chage\n✅ Auditoria SUID concluída! (Atenção: qualquer binário desconhecido com SUID root é risco crítico de escalação de privilégio!)',
            tone: 'ok',
          };
        }
        if (cmd.includes('/usr/bin') && cmd.includes('+30k') && cmd.includes('-50k')) {
          this.flags.findSizeDone = true;
          return { out: "'/usr/bin/chronyc' -> '/root/findfiles/chronyc'\n'/usr/bin/lsof' -> '/root/findfiles/lsof'\n✅ Arquivos entre 30k e 50k em /usr/bin copiados!", tone: 'ok' };
        }
        if (cmd.includes('+30k') && cmd.includes('-50k') && /^find\s+\/\s+/.test(cmd)) {
          return { out: '⚠️ PEGADINHA DO PDF 1! O enunciado pediu busca em /usr/bin, não em / inteiro!', tone: 'warn' };
        }
        return { out: '(busca concluída)', tone: 'out' };
      }

      if (/^grep\s+["']?ich["']?\s+\/usr\/share\/dict\/words\s*>\s*(\S+)/.test(cmd)) {
        const dest = cmd.match(/>\s*(\S+)/)[1];
        const lines = this.files['/usr/share/dict/words'].split('\n').filter((l) => l.includes('ich')).join('\n') + '\n';
        this.files[dest] = lines;
        return { out: `Linhas com "ich" salvas em ${dest} (${lines.trim().split('\n').length} ocorrências).`, tone: 'ok' };
      }
      if (/^grep\s+/.test(cmd)) {
        const msg = this.files['/var/log/messages'] || '';
        const hits = msg.split('\n').filter((l) => l.includes('ERROR') || l.includes('Dec'));
        return { out: hits.map((h) => `/var/log/messages:${h}`).join('\n') || '(correspondência encontrada)', tone: 'ok' };
      }

      if (/^tar\s+/.test(cmd)) {
        if (/-c|--create/.test(cmd)) {
          const arcM = cmd.match(/(\S+\.tar(?:\.(?:gz|bz2|xz))?)/);
          const arc = arcM ? arcM[1] : '/root/backup.tar.gz';
          this.files[arc] = `[tar archive: ${arc}]`;
          return { out: `Empacotando arquivos...\n✅ Arquivo ${arc} criado com sucesso!`, tone: 'ok' };
        }
        if (/-x|--extract/.test(cmd)) {
          const dirM = cmd.match(/-C\s+(\S+)/);
          return { out: `✅ Arquivo extraído com sucesso${dirM ? ' em ' + dirM[1] : ''}!`, tone: 'ok' };
        }
        if (/-t/.test(cmd)) {
          return { out: 'usr/local/\nusr/local/bin/\nvar/log/messages\nvar/log/secure', tone: 'out' };
        }
      }

      if (/^chmod\s+(\S+)\s+(\S+)/.test(cmd)) {
        const m = cmd.match(/^chmod\s+(\S+)\s+(\S+)/);
        const mode = m[1], target = m[2];
        if (mode === '+x' || mode.endsWith('755') || mode.endsWith('700')) this.execFiles.add(target);
        this.fileModes[target] = mode;
        if (!this.dirMeta[target]) this.dirMeta[target] = { group: 'root', mode: '0755' };
        this.dirMeta[target].mode = mode;
        return { out: `Permissão ${mode} aplicada em ${target}.`, tone: 'ok' };
      }

      if (/^chgrp\s+(\S+)\s+(\S+)/.test(cmd)) {
        const m = cmd.match(/^chgrp\s+(\S+)\s+(\S+)/);
        if (!this.dirMeta[m[2]]) this.dirMeta[m[2]] = { group: m[1], mode: '0755' };
        this.dirMeta[m[2]].group = m[1];
        return { out: `Grupo de ${m[2]} alterado para ${m[1]}.`, tone: 'ok' };
      }

      if (/^mkdir\b/.test(cmd)) {
        if (this.currentUser === 'john') {
          this.flags.johnCreatedUmaskTest = true;
          return { out: 'Diretório criado como john (com umask 277 → permissão efetiva dr-x------ / 500!).', tone: 'ok' };
        }
        if (this.bash) return this.runViaBash(cmd);
        return { out: 'Diretório(s) criado(s).', tone: 'ok' };
      }
      if (/^(cp|mv)\s+/.test(cmd) && this.bash) {
        return this.runViaBash(cmd);
      }
      if (/^touch\s+(\S+)/.test(cmd)) {
        const p = cmd.match(/^touch\s+(\S+)/)[1];
        if (this.currentUser === 'john') {
          this.files[p] = this.files[p] || '';
          this.syncFileToVfs(p, this.files[p]);
          this.flags.johnCreatedUmaskTest = true;
          return { out: `Arquivo ${p} criado como john (com umask 277 → permissão efetiva -r-------- / 400!).`, tone: 'ok' };
        }
        if (p.includes('.dodeploy')) {
          this.files[p] = this.files[p] || '';
          this.syncFileToVfs(p, this.files[p]);
          return { out: `Marker ${p} criado! Execute :reload no jboss-cli.sh para confirmar o deploy.`, tone: 'ok' };
        }
        if (this.bash) return this.runViaBash(cmd);
        this.files[p] = this.files[p] || '';
        return { out: `Arquivo ${p} atualizado.`, tone: 'ok' };
      }
      if (/^rm\s+.*server\.log/.test(cmd)) {
        this.logErr('rm-open-log', 'Destrutivo', 'Usou rm em server.log aberto pelo JBoss', 'Nunca dê rm em log aberto! Use truncate -s 0 /opt/jboss/standalone/log/server.log.');
        return { out: '⚠️ CUIDADO! Rodar rm em server.log aberto pelo JBoss NÃO libera espaço em disco! Use: truncate -s 0 /opt/jboss/standalone/log/server.log', tone: 'err' };
      }
      if (/^rm\s+/.test(cmd)) {
        const tokens = cmd.trim().split(/\s+/);
        const target = tokens[tokens.length - 1];
        if ((this.fileAttrs[target] || '').includes('i')) {
          this.logErr('rm-immutable', 'Permissões', 'Tentou apagar arquivo imutável (+i)', 'Quando o root recebe Operation not permitted, rode lsattr e destrave com chattr -i.');
          return {
            out: `rm: cannot remove '${target}': Operation not permitted\n🔒 ARQUIVO IMUTÁVEL (+i)! Rode 'lsattr ${target}' e remova a trava com 'chattr -i ${target}'.`,
            tone: 'err',
          };
        }
        if (this.bash) return this.runViaBash(cmd);
        return { out: `Removido: ${target}.`, tone: 'ok' };
      }

      if (/^cd(\s+.*)?$/.test(cmd)) {
        const dirMatch = cmd.match(/^cd\s+(\S+)/);
        const dir = dirMatch ? dirMatch[1] : '';
        if (dir === '/rhome/remoteuser18') {
          this.cwd = dir;
          const masterOk = (this.files['/etc/auto.master'] || '').includes('/rhome') || (this.files['/etc/auto.master.d/rhome.autofs'] || '').includes('/rhome');
          const mapOk = (this.files['/etc/auto.rhome'] || '').includes('remoteuser18');
          if (masterOk && mapOk && this.services.autofs?.active) {
            this.flags.autofsMounted = true;
            return { out: '✅ AutoFS disparado sob demanda! serverb.lab.example.com:/rhome/remoteuser18 montado em /rhome/remoteuser18 (rw,sync).', tone: 'ok' };
          }
          return { out: 'bash: cd: /rhome/remoteuser18: No such file or directory (verifique /etc/auto.master, /etc/auto.rhome e se autofs está ativo!).', tone: 'err' };
        }
        if (this.bash) return this.runViaBash(cmd);
        this.cwd = dir || '/root';
        return { out: '', tone: 'out' };
      }

      if (/^ls\b/.test(cmd)) {
        if (/>\s*(\S+)\s+2>&1/.test(cmd)) {
          const dest = cmd.match(/>\s*(\S+)\s+2>&1/)[1];
          this.files[dest] = "ls: cannot access '/naoexiste': No such file or directory\n";
          return { out: `✅ stdout + stderr gravados na ordem certa em ${dest}!`, tone: 'ok' };
        }
        if (/2>&1\s*>/.test(cmd)) {
          this.logErr('redir-order', 'Sintaxe', 'Inverteu a ordem do redirecionamento (2>&1 > arquivo)', 'Sempre coloque o arquivo primeiro e 2>&1 depois: > arquivo 2>&1.');
          return { out: "ls: cannot access '/naoexiste': No such file or directory\n⚠️ PEGADINHA! Em '2>&1 > arquivo', o stderr vazou para a tela! A ordem certa é: > arquivo 2>&1.", tone: 'warn' };
        }
        if (cmd.includes('/tmp/u_arq') || cmd.includes('/tmp/u_dir')) {
          return { out: '-r--------. 1 john john 0 Dec 17 12:10 /tmp/u_arq  (666 - 277 = 400)\ndr-x------. 2 john john 6 Dec 17 12:10 /tmp/u_dir  (777 - 277 = 500)', tone: 'ok' };
        }
        if (/-lSr\b/.test(cmd)) {
          return {
            out: '-rw-r--r--. 1 root root     412 Dec 17 11:10 /var/log/cron\n-rw-r--r--. 1 root root    4820 Dec 17 11:45 /var/log/dnf.log\n-rw-------. 1 root root   18420 Dec 17 11:52 /var/log/secure\n-rw-r--r--. 1 root root  482100 Dec 17 11:56 /var/log/messages',
            tone: 'ok',
          };
        }
        if (/-l?i\b|-il\b/.test(cmd)) {
          const rows = [];
          const hasHard = !!this.links['/tmp/hard_hosts'];
          rows.push(`524891 -rw-r--r--. ${hasHard ? 2 : 1} root root 64 Dec 17 11:20 /etc/hosts`);
          if (this.links['/tmp/hard_hosts']) {
            rows.push(`524891 -rw-r--r--. 2 root root 64 Dec 17 11:21 /tmp/hard_hosts   <-- MESMO INODE (Hard Link!)`);
          }
          if (this.links['/tmp/sym_hosts']) {
            rows.push(`781204 lrwxrwxrwx. 1 root root 10 Dec 17 11:21 /tmp/sym_hosts -> /etc/hosts   <-- INODE PRÓPRIO (Symlink!)`);
          }
          return { out: rows.join('\n'), tone: 'ok' };
        }
        if (cmd.includes('/proc/4821/fd')) {
          return { out: cmd.includes('wc -l') ? `${this.metrics.jbossFds}` : `0 1 2 ... (${this.metrics.jbossFds} file descriptors abertos; limite ulimit -n = 4096!)`, tone: this.metrics.jbossFds > 3500 ? 'warn' : 'out' };
        }
        if (cmd.includes('/mnt/shares')) {
          const meta = this.dirMeta['/mnt/shares'] || { group: 'root', mode: '0755' };
          const perms = meta.mode === '2770' ? 'drwxrws---' : 'drwxr-xr-x';
          return { out: `${perms}. 2 root ${meta.group} 6 Dec 16 14:55 /mnt/shares`, tone: meta.mode === '2770' ? 'ok' : 'warn' };
        }
        if (cmd.includes('/mnt/shared_tmp')) {
          const mode = this.dirMeta['/mnt/shared_tmp']?.mode || this.fileModes['/mnt/shared_tmp'] || '0755';
          const perms = mode === '1777' ? 'drwxrwxrwt' : 'drwxr-xr-x';
          return { out: `${perms}. 2 root root 6 Dec 17 11:20 /mnt/shared_tmp`, tone: mode === '1777' ? 'ok' : 'warn' };
        }
        if (cmd.includes('deployments')) {
          return { out: `total 48M\n-rw-r--r--. 1 jboss jboss 48M Dec 16 14:10 app-vendas.war\n-rw-r--r--. 1 jboss jboss 241 Dec 16 14:11 app-vendas.war.${this.jbossDeployState === 'deployed' ? 'deployed' : 'failed'}`, tone: 'out' };
        }
        if (this.bash) return this.runViaBash(cmd);
        return { out: Object.keys(this.files).filter((k) => !k.startsWith('/proc/')).slice(0, 8).join('\n'), tone: 'out' };
      }

      if (/^tac\s+(\S+)/.test(cmd)) {
        const p = cmd.match(/^tac\s+(\S+)/)[1];
        if (this.files[p] !== undefined) {
          return { out: this.files[p].trimEnd().split('\n').reverse().join('\n'), tone: 'out' };
        }
        return { out: `tac: ${p}: No such file or directory`, tone: 'err' };
      }

      if (/^cat\s+.*\/proc\/cpuinfo.*\|\s*grep\s+-c\s+["']?processor["']?/.test(cmd)) {
        return { out: String(this.metrics.vcpus), tone: 'out' };
      }
      if (/^cat\b/.test(cmd) && this.bash) {
        return this.runViaBash(cmd);
      }

      if (/^\/usr\/local\/bin\/myscript\s+(\S+)/.test(cmd)) {
        const arg = cmd.match(/^\/usr\/local\/bin\/myscript\s+(\S+)/)[1];
        if (!this.execFiles.has('/usr/local/bin/myscript')) return { out: 'bash: /usr/local/bin/myscript: Permission denied (rode chmod +x!)', tone: 'err' };
        return { out: arg === 'ola' ? 'Mundo' : arg === 'tchau' ? 'Adeus' : 'uso: /usr/local/bin/myscript [ola|tchau]', tone: 'ok' };
      }

      if (this.bash) {
        return this.runViaBash(cmd);
      }
      return {
        out: `bash: ${cmd.split(/\s+/)[0]}: command not found`,
        tone: 'err',
      };
    }

    onFileWritten(path, fromVfsSync = false) {
      if (!fromVfsSync && this.files[path] !== undefined) {
        this.syncFileToVfs(path, this.files[path]);
      }
      if (path.endsWith('.timer')) {
        const name = path.split('/').pop();
        if (!this.timers[name]) this.timers[name] = { active: false, enabled: false };
      }
      if (path === '/etc/yum.repos.d/exam.repo' && this.files[path].includes('[BaseOS]') && this.files[path].includes('[AppStream]')) {
        this.reposReady = true;
      }
    }

    saveEditorContent(filepath, content) {
      if (filepath.startsWith('crontab:')) {
        const u = filepath.split(':')[1];
        this.crontabs[u] = content;
        this.flags.usedEditor[filepath] = true;
        return `Crontab de '${u}' salvo preservando a tabela completa.`;
      }
      this.files[filepath] = content;
      this.flags.usedEditor[filepath] = true;
      if (filepath.startsWith('/etc/sudoers.d/')) {
        this.fileModes[filepath] = '0440';
      }
      if (filepath === '/etc/fstab') {
        const activeLines = content.split('\n').filter((l) => l.trim() && !l.trim().startsWith('#'));
        if (!activeLines.some((l) => /DEAD-BEEF|INVALID-UUID/i.test(l))) {
          this.fstabBroken = false;
        }
      }
      this.onFileWritten(filepath);
      return `Arquivo ${filepath} salvo com sucesso via editor!`;
    }
  }

  window.PG2.SystemSim = SystemSim;
})();
