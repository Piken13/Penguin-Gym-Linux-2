/* =====================================================================
   SOUND FX (WebAudio Synth) + CONFETTI + FLOATING XP + TOASTS
   ===================================================================== */
window.PG2 = window.PG2 || {};

(function () {
  let audioCtx = null;
  let enabled = true;

  function ctx() {
    if (!enabled) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function tone(freq, duration = 0.11, type = 'sine', gainVal = 0.08, delay = 0) {
    const c = ctx();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const SoundFX = {
    setEnabled(val) {
      enabled = !!val;
    },
    isEnabled() {
      return enabled;
    },
    keyTick() {
      tone(290, 0.03, 'triangle', 0.02);
    },
    stepComplete(stepIndex = 0) {
      // Pitch climbs with each completed step for addictive micro-dopamine!
      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const f = scale[stepIndex % scale.length];
      tone(f, 0.14, 'triangle', 0.09, 0);
      tone(f * 1.25, 0.12, 'sine', 0.06, 0.05);
    },
    missionWin(isMastered = false) {
      const notes = isMastered
        ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
        : [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, idx) => {
        tone(n, 0.22, 'triangle', 0.1, idx * 0.07);
      });
    },
    sprintCorrect(combo = 1) {
      const base = 440 * Math.pow(1.06, Math.min(combo, 12));
      tone(base, 0.1, 'triangle', 0.09, 0);
      tone(base * 1.5, 0.15, 'sine', 0.08, 0.05);
    },
    error() {
      tone(190, 0.14, 'sawtooth', 0.06, 0);
      tone(145, 0.2, 'sawtooth', 0.06, 0.09);
    },
    reboot() {
      tone(320, 0.12, 'sine', 0.06, 0);
      tone(220, 0.14, 'sine', 0.06, 0.1);
      tone(440, 0.16, 'triangle', 0.07, 0.28);
      tone(660, 0.22, 'triangle', 0.08, 0.4);
    },
    levelUp() {
      [523.25, 659.25, 783.99, 1046.5, 1174.66, 1567.98].forEach((n, i) => {
        tone(n, 0.24, 'triangle', 0.11, i * 0.065);
      });
    },
  };

  /* ---- CONFETTI ENGINE ---- */
  let particles = [];
  let rafId = null;

  function launchConfetti(count = 75) {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const c2d = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#00d084', '#38bdf8', '#fbbf24', '#a78bfa', '#fb923c', '#f472b6'];

    for (let i = 0; i < count; i++) {
      particles.push({
        x: canvas.width * (0.25 + Math.random() * 0.5),
        y: canvas.height * 0.45,
        vx: (Math.random() - 0.5) * 14,
        vy: -Math.random() * 13 - 4,
        size: 5 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 1,
      });
    }

    if (!rafId) {
      const tick = () => {
        c2d.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.36;
          p.vx *= 0.99;
          p.rot += p.vrot;
          p.life -= 0.015;
          c2d.save();
          c2d.globalAlpha = Math.max(0, p.life);
          c2d.translate(p.x, p.y);
          c2d.rotate(p.rot);
          c2d.fillStyle = p.color;
          c2d.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
          c2d.restore();
        });
        particles = particles.filter((p) => p.life > 0 && p.y < canvas.height + 30);
        if (particles.length > 0) {
          rafId = requestAnimationFrame(tick);
        } else {
          c2d.clearRect(0, 0, canvas.width, canvas.height);
          rafId = null;
        }
      };
      rafId = requestAnimationFrame(tick);
    }
  }

  /* ---- FLOATING +XP ---- */
  function floatXP(text, isBonus = false, x = null, y = null) {
    const layer = document.getElementById('floating-xp-layer');
    if (!layer) return;
    const el = document.createElement('div');
    el.className = 'xp-float' + (isBonus ? ' bonus' : '');
    el.textContent = text;
    el.style.left = (x !== null ? x : window.innerWidth * 0.5) + 'px';
    el.style.top = (y !== null ? y : window.innerHeight * 0.55) + 'px';
    layer.appendChild(el);
    setTimeout(() => el.remove(), 1300);
  }

  /* ---- TOASTS ---- */
  function showToast(ico, title, msg, variant = 'ok') {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast' + (variant === 'badge' ? ' badge-toast' : variant === 'warn' ? ' warn-toast' : '');
    el.innerHTML = `<div class="toast-ico">${ico}</div><div><div class="toast-title">${title}</div><div class="toast-msg">${msg}</div></div>`;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(24px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3600);
  }

  window.PG2.SoundFX = SoundFX;
  window.PG2.launchConfetti = launchConfetti;
  window.PG2.floatXP = floatXP;
  window.PG2.showToast = showToast;
})();
