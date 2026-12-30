// modules/music.js

import { audio as audioContext } from "./app.js";

class StreamingMp3Player {
  static #activeInstances = new Set();
  static #wakeLock = null;
  static #isRequestingWakeLock = false;
  static #visibilityBound = false;

  static #initWakeLockVisibility() {
    if (this.#visibilityBound || typeof document === 'undefined') return;
    this.#visibilityBound = true;

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && this.#activeInstances.size > 0) {
        this.#syncWakeLock();
      }
    });
  }

  static async #syncWakeLock() {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    this.#initWakeLockVisibility();

    const shouldHoldLock =
      this.#activeInstances.size > 0 &&
      document.visibilityState === 'visible';

    if (shouldHoldLock) {
      if (this.#wakeLock || this.#isRequestingWakeLock) return;
      this.#isRequestingWakeLock = true;

      try {
        const sentinel = await navigator.wakeLock.request('screen');
        sentinel.addEventListener('release', () => {
          if (this.#wakeLock === sentinel) {
            this.#wakeLock = null;
          }
        });
        this.#wakeLock = sentinel;

        // Re-check in case all instances paused while the request was in flight
        if (this.#activeInstances.size === 0) {
          await this.#releaseWakeLock();
        }
      } catch {
        // Ignore rejections (e.g., low battery mode or hidden tab)
      } finally {
        this.#isRequestingWakeLock = false;
      }
    } else {
      await this.#releaseWakeLock();
    }
  }

  static async #releaseWakeLock() {
    if (!this.#wakeLock) return;
    const sentinel = this.#wakeLock;
    this.#wakeLock = null;
    try {
      await sentinel.release();
    } catch {
      // Ignore if already released by the browser
    }
  }

  constructor(audioContext, src = null, options = {}) {
    if (!audioContext) {
      throw new Error('StreamingMp3Player requires an AudioContext instance.');
    }

    this.ctx = audioContext;
    this.fadeDuration = options.fadeDuration ?? 0.05;
    this.volume = options.volume ?? 1.0;
    this._loop = options.loop ?? false;

    // Event callbacks
    this.onTimeUpdate = options.onTimeUpdate ?? null;
    this.onEnded = options.onEnded ?? null;
    this.onBuffering = options.onBuffering ?? null;

    // Audio element & Web Audio graph
    this.audio = new Audio();
    this.audio.crossOrigin = options.crossOrigin ?? 'anonymous';
    this.audio.preload = 'auto';
    this.audio.loop = this._loop;

    this.sourceNode = this.ctx.createMediaElementSource(this.audio);
    this.gainNode = this.ctx.createGain();
    this.gainNode.gain.setValueAtTime(0, this.ctx.currentTime);

    this.sourceNode.connect(this.gainNode);
    this.gainNode.connect(this.ctx.destination);

    // Internal state
    this._fadeTimer = null;
    this._isCrossfading = false;
    this._wasPlayingBeforePageHide = false;
    this._isDestroyed = false;

    this._bindAudioEvents();
    this._bindLifecycleEvents();

    if (src) {
      this.load(src);
    }
  }

  _registerPlaying() {
    if (this._isDestroyed) return;
    StreamingMp3Player.#activeInstances.add(this);
    StreamingMp3Player.#syncWakeLock();
  }

  _unregisterPlaying() {
    if (StreamingMp3Player.#activeInstances.delete(this)) {
      StreamingMp3Player.#syncWakeLock();
    }
  }

  _bindAudioEvents() {
    this._onPlay = () => this._registerPlaying();
    this._onPause = () => this._unregisterPlaying();

    this._onTimeUpdate = () => {
      if (typeof this.onTimeUpdate === 'function') {
        this.onTimeUpdate({
          currentTime: this.audio.currentTime,
          duration: this.audio.duration || 0,
        });
      }
    };

    this._onEnded = () => {
      this._unregisterPlaying();
      if (typeof this.onEnded === 'function') {
        this.onEnded();
      }
    };

    this._onWaiting = () => {
      if (typeof this.onBuffering === 'function') {
        this.onBuffering(true);
      }
    };

    this._onPlaying = () => {
      this._registerPlaying();
      if (typeof this.onBuffering === 'function') {
        this.onBuffering(false);
      }
    };

    this._onCanPlay = () => {
      if (typeof this.onBuffering === 'function') {
        this.onBuffering(false);
      }
    };

    this.audio.addEventListener('play', this._onPlay);
    this.audio.addEventListener('pause', this._onPause);
    this.audio.addEventListener('timeupdate', this._onTimeUpdate);
    this.audio.addEventListener('ended', this._onEnded);
    this.audio.addEventListener('waiting', this._onWaiting);
    this.audio.addEventListener('playing', this._onPlaying);
    this.audio.addEventListener('canplay', this._onCanPlay);
  }

  _bindLifecycleEvents() {
    this._onPageHide = () => {
      this._wasPlayingBeforePageHide = !this.audio.paused && !this.audio.ended;
      if (this._wasPlayingBeforePageHide) {
        this.pause(0.02);
      }
      this._unregisterPlaying();
    };

    this._onPageShow = (event) => {
      if (event.persisted && this._wasPlayingBeforePageHide) {
        this._wasPlayingBeforePageHide = false;
        this.play();
      }
    };

    window.addEventListener('pagehide', this._onPageHide);
    window.addEventListener('pageshow', this._onPageShow);
  }

  _clearFadeTimer() {
    if (this._fadeTimer !== null) {
      clearTimeout(this._fadeTimer);
      this._fadeTimer = null;
    }
  }

  _rampGain(targetValue, duration) {
    const now = this.ctx.currentTime;
    const gain = this.gainNode.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(targetValue, now + Math.max(0.001, duration));
  }

  load(src, { autoplay = false } = {}) {
    this._clearFadeTimer();
    this._unregisterPlaying();
    this.audio.pause();
    this.gainNode.gain.setValueAtTime(0, this.ctx.currentTime);
    this.audio.src = src;
    this.audio.load();

    if (autoplay) {
      return this.play();
    }
    return Promise.resolve();
  }

  async play(fadeDuration = this.fadeDuration) {
    if (this._isDestroyed || !this.audio.src) return;
    this._clearFadeTimer();

    try {
      await this.audio.play();
      this._registerPlaying();
      if (!this._isCrossfading) {
        this._rampGain(this.volume, fadeDuration);
      }
    } catch (err) {
      this._unregisterPlaying();
      throw err;
    }
  }

  pause(fadeDuration = this.fadeDuration) {
    if (this._isDestroyed || this.audio.paused) return Promise.resolve();
    this._clearFadeTimer();

    return new Promise((resolve) => {
      this._rampGain(0, fadeDuration);
      this._fadeTimer = setTimeout(() => {
        this._fadeTimer = null;
        this.audio.pause();
        this._unregisterPlaying();
        resolve();
      }, fadeDuration * 1000);
    });
  }

  async stop(fadeDuration = this.fadeDuration) {
    await this.pause(fadeDuration);
    this.audio.currentTime = 0;
  }

  rewind(seconds = 10) {
    this.seek(Math.max(0, this.audio.currentTime - seconds));
  }

  seek(timeSeconds) {
    if (!Number.isFinite(timeSeconds)) return;
    const duration = Number.isFinite(this.audio.duration) ? this.audio.duration : Infinity;
    this.audio.currentTime = Math.min(Math.max(0, timeSeconds), duration);
  }

  setVolume(value, rampDuration = 0.03) {
    this.volume = Math.min(1, Math.max(0, value));
    if (!this.audio.paused && !this._isCrossfading) {
      this._rampGain(this.volume, rampDuration);
    }
  }

  get loop() {
    return this._loop;
  }

  set loop(value) {
    this._loop = Boolean(value);
    this.audio.loop = this._loop;
  }

  toggleLoop() {
    this.loop = !this._loop;
    return this._loop;
  }

  get isPlaying() {
    return !this.audio.paused && !this.audio.ended;
  }

  get currentTime() {
    return this.audio.currentTime;
  }

  get duration() {
    return this.audio.duration || 0;
  }

  async crossfadeTo(targetPlayer, duration = 1.5) {
    if (!(targetPlayer instanceof StreamingMp3Player)) {
      throw new Error('targetPlayer must be an instance of StreamingMp3Player.');
    }

    this._clearFadeTimer();
    targetPlayer._clearFadeTimer();

    this._isCrossfading = true;
    targetPlayer._isCrossfading = true;

    const steps = 60;
    const intervalMs = (duration * 1000) / steps;
    const now = this.ctx.currentTime;

    const outCurve = new Float32Array(steps + 1);
    const inCurve = new Float32Array(steps + 1);

    for (let i = 0; i <= steps; i++) {
      const progress = i / steps;
      outCurve[i] = Math.cos(progress * 0.5 * Math.PI) * this.volume;
      inCurve[i] = Math.sin(progress * 0.5 * Math.PI) * targetPlayer.volume;
    }

    targetPlayer.gainNode.gain.cancelScheduledValues(now);
    targetPlayer.gainNode.gain.setValueAtTime(0, now);

    if (targetPlayer.audio.paused) {
      await targetPlayer.audio.play();
    }
    targetPlayer._registerPlaying();

    const startTime = this.ctx.currentTime;
    this.gainNode.gain.cancelScheduledValues(startTime);
    this.gainNode.gain.setValueCurveAtTime(outCurve, startTime, duration);

    targetPlayer.gainNode.gain.cancelScheduledValues(startTime);
    targetPlayer.gainNode.gain.setValueCurveAtTime(inCurve, startTime, duration);

    return new Promise((resolve) => {
      this._fadeTimer = setTimeout(() => {
        this._fadeTimer = null;
        this.audio.pause();
        this._unregisterPlaying();
        this._isCrossfading = false;
        targetPlayer._isCrossfading = false;
        targetPlayer.gainNode.gain.setValueAtTime(targetPlayer.volume, this.ctx.currentTime);
        resolve();
      }, duration * 1000 + intervalMs);
    });
  }

  destroy() {
    if (this._isDestroyed) return;
    this._isDestroyed = true;
    this._clearFadeTimer();
    this._unregisterPlaying();
    this.audio.pause();
    this.audio.removeEventListener('play', this._onPlay);
    this.audio.removeEventListener('pause', this._onPause);
    this.audio.removeEventListener('timeupdate', this._onTimeUpdate);
    this.audio.removeEventListener('ended', this._onEnded);
    this.audio.removeEventListener('waiting', this._onWaiting);
    this.audio.removeEventListener('playing', this._onPlaying);
    this.audio.removeEventListener('canplay', this._onCanPlay);
    window.removeEventListener('pagehide', this._onPageHide);
    window.removeEventListener('pageshow', this._onPageShow);
    this.sourceNode.disconnect();
    this.gainNode.disconnect();
    this.audio.removeAttribute('src');
    this.audio.load();
  }
}

export class Music extends StreamingMp3Player {
  constructor(src = null, options = {}) {
    super(audioContext, src, options);
  }
}
