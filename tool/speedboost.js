/**
 * SpeedBoost - Website Performance Optimization Tool
 * Version: 2.1.0
 * 
 * This script handles lazy loading and works with the loader snippet for script deferring.
 * 
 * Features:
 * ✅ Lazy loads images (native loading="lazy")
 * ✅ Lazy loads iframes/videos (loading="lazy" + preload="none")
 * ✅ Defers JavaScript execution (when used with loader snippet)
 * ✅ Whitelist support (exclude specific scripts from deferring)
 * ✅ Adds preconnect hints for faster DNS/connection
 */

(function() {
  'use strict';

  // Check if loader already set up the queue
  const loaderQueue = window.__SPEEDBOOST_QUEUE__ || [];
  const loaderActive = window.__SPEEDBOOST_DEFER_ACTIVE__ || false;

  const SPEEDBOOST = {
    version: '2.1.0',
    apiKey: '{{API_KEY}}',
    serverUrl: '{{SERVER_URL}}',
    config: null,
    initialized: false,
    
    // Deferred scripts from loader
    deferredScripts: loaderQueue,
    scriptsLoaded: false,
    loaderActive: loaderActive,
    
    stats: {
      imagesOptimized: 0,
      iframesOptimized: 0,
      videosOptimized: 0,
      scriptsDeferred: loaderQueue.length,
      scriptsWhitelisted: 0,
      preconnectsAdded: 0
    },

    // Check if a script URL matches any whitelist pattern
    isWhitelisted(src) {
      if (!src) return true; // Inline scripts not deferred
      if (!this.config?.scriptWhitelist?.length) return false;
      
      const srcLower = src.toLowerCase();
      
      return this.config.scriptWhitelist.some(pattern => {
        const patternLower = pattern.toLowerCase().trim();
        if (!patternLower) return false;
        
        // Support wildcards: *jquery* matches anything containing jquery
        if (patternLower.includes('*')) {
          // Escape special regex chars except *
          const escaped = patternLower.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
          const regex = new RegExp(escaped.replace(/\*/g, '.*'), 'i');
          return regex.test(srcLower);
        }
        
        // Partial match
        return srcLower.includes(patternLower);
      });
    },

    // Get short script name for logging
    getScriptName(src) {
      if (!src) return '(inline)';
      try {
        const url = new URL(src, window.location.origin);
        return url.pathname.split('/').pop() || src.substring(0, 50);
      } catch {
        return src.substring(0, 50);
      }
    },

    // Load a single script and return a promise
    loadScript(scriptInfo) {
      return new Promise((resolve) => {
        const script = document.createElement('script');
        
        if (scriptInfo.src) {
          script.src = scriptInfo.src;
        } else if (scriptInfo.content) {
          script.textContent = scriptInfo.content;
        }
        
        if (scriptInfo.type && scriptInfo.type !== 'text/javascript') {
          script.type = scriptInfo.type;
        }
        if (scriptInfo.crossOrigin) script.crossOrigin = scriptInfo.crossOrigin;
        if (scriptInfo.integrity) script.integrity = scriptInfo.integrity;
        if (scriptInfo.id) script.id = scriptInfo.id;
        
        script.dataset.speedboostLoaded = 'true';
        
        if (scriptInfo.src) {
          script.onload = () => {
            console.log(`[SpeedBoost] ✓ Loaded: ${this.getScriptName(scriptInfo.src)}`);
            resolve();
          };
          script.onerror = () => {
            console.warn(`[SpeedBoost] ✗ Failed: ${this.getScriptName(scriptInfo.src)}`);
            resolve();
          };
        } else {
          // Inline scripts execute synchronously
          resolve();
        }
        
        document.body.appendChild(script);
      });
    },

    // Load all deferred scripts in order
    async loadDeferredScripts() {
      if (this.scriptsLoaded) return;
      this.scriptsLoaded = true;
      
      // Filter by whitelist
      const toLoad = [];
      const whitelisted = [];
      
      for (const scriptInfo of this.deferredScripts) {
        if (this.isWhitelisted(scriptInfo.src)) {
          whitelisted.push(scriptInfo);
          this.stats.scriptsWhitelisted++;
        } else {
          toLoad.push(scriptInfo);
        }
      }
      
      // Load whitelisted scripts first (they're critical)
      if (whitelisted.length > 0) {
        console.log(`[SpeedBoost] ⚪ Loading ${whitelisted.length} whitelisted scripts first...`);
        for (const scriptInfo of whitelisted) {
          console.log(`[SpeedBoost] ⚪ Whitelisted: ${this.getScriptName(scriptInfo.src)}`);
          await this.loadScript(scriptInfo);
        }
      }
      
      // Then load deferred scripts
      if (toLoad.length > 0) {
        console.log(`[SpeedBoost] 📦 Loading ${toLoad.length} deferred scripts...`);
        for (const scriptInfo of toLoad) {
          await this.loadScript(scriptInfo);
        }
      }
      
      this.stats.scriptsDeferred = toLoad.length;
      
      if (this.deferredScripts.length > 0) {
        console.log('[SpeedBoost] ✅ All scripts loaded');
      }
    },

    // Fetch configuration from server
    async fetchConfig() {
      try {
        const response = await fetch(`${this.serverUrl}/api/settings/public?key=${this.apiKey}`);
        const data = await response.json();
        
        this.config = {
          enabled: data.enabled !== false,
          lazyLoadImages: data.config?.lazyLoadImages ?? true,
          lazyLoadVideos: data.config?.lazyLoadVideos ?? true,
          deferJs: data.config?.deferJs ?? false,
          scriptWhitelist: data.config?.scriptWhitelist ?? [],
          preconnectOrigins: data.config?.preconnectOrigins ?? [],
        };
        
        console.log('[SpeedBoost] Config loaded:', this.config);
        return this.config;
      } catch (error) {
        console.error('[SpeedBoost] Failed to fetch config:', error);
        this.config = {
          enabled: true,
          lazyLoadImages: true,
          lazyLoadVideos: true,
          deferJs: false,
          scriptWhitelist: [],
          preconnectOrigins: []
        };
        return this.config;
      }
    },

    // Add preconnect hints
    addPreconnectHints() {
      if (!this.config.preconnectOrigins?.length) return;
      
      const fragment = document.createDocumentFragment();
      
      this.config.preconnectOrigins.forEach(origin => {
        if (document.querySelector(`link[rel="preconnect"][href="${origin}"]`)) return;
        
        const preconnect = document.createElement('link');
        preconnect.rel = 'preconnect';
        preconnect.href = origin;
        preconnect.crossOrigin = 'anonymous';
        fragment.appendChild(preconnect);
        
        const dns = document.createElement('link');
        dns.rel = 'dns-prefetch';
        dns.href = origin;
        fragment.appendChild(dns);
        
        this.stats.preconnectsAdded++;
      });
      
      if (fragment.children.length > 0) {
        document.head.insertBefore(fragment, document.head.firstChild);
      }
    },

    // Optimize image
    optimizeImage(img) {
      if (img.dataset.speedboostProcessed) return;
      img.dataset.speedboostProcessed = 'true';
      
      if (img.complete && img.naturalHeight > 0) return;
      if (img.hasAttribute('loading')) return;
      
      img.loading = 'lazy';
      img.decoding = 'async';
      this.stats.imagesOptimized++;
    },

    // Optimize iframe
    optimizeIframe(iframe) {
      if (iframe.dataset.speedboostProcessed) return;
      iframe.dataset.speedboostProcessed = 'true';
      
      if (iframe.hasAttribute('loading')) return;
      
      iframe.loading = 'lazy';
      this.stats.iframesOptimized++;
    },

    // Optimize video
    optimizeVideo(video) {
      if (video.dataset.speedboostProcessed) return;
      video.dataset.speedboostProcessed = 'true';
      
      if (video.autoplay) return;
      
      video.preload = 'none';
      this.stats.videosOptimized++;
    },

    // Process existing elements
    processExistingElements() {
      if (this.config.lazyLoadImages) {
        document.querySelectorAll('img:not([data-speedboost-processed])').forEach(img => {
          this.optimizeImage(img);
        });
      }
      
      if (this.config.lazyLoadVideos) {
        document.querySelectorAll('iframe:not([data-speedboost-processed])').forEach(iframe => {
          this.optimizeIframe(iframe);
        });
        document.querySelectorAll('video:not([data-speedboost-processed])').forEach(video => {
          this.optimizeVideo(video);
        });
      }
    },

    // Observe DOM for new media elements
    observeMedia() {
      const observer = new MutationObserver((mutations) => {
        if (!this.config?.enabled) return;
        
        mutations.forEach(mutation => {
          mutation.addedNodes.forEach(node => {
            if (node.nodeType !== 1) return;
            
            if (node.tagName === 'IMG' && this.config.lazyLoadImages) {
              this.optimizeImage(node);
            } else if (node.tagName === 'IFRAME' && this.config.lazyLoadVideos) {
              this.optimizeIframe(node);
            } else if (node.tagName === 'VIDEO' && this.config.lazyLoadVideos) {
              this.optimizeVideo(node);
            }
            
            if (node.querySelectorAll) {
              if (this.config.lazyLoadImages) {
                node.querySelectorAll('img').forEach(img => this.optimizeImage(img));
              }
              if (this.config.lazyLoadVideos) {
                node.querySelectorAll('iframe').forEach(iframe => this.optimizeIframe(iframe));
                node.querySelectorAll('video').forEach(video => this.optimizeVideo(video));
              }
            }
          });
        });
      });

      observer.observe(document.documentElement, {
        childList: true,
        subtree: true
      });
    },

    // Send ping
    async sendPing() {
      try {
        await fetch(`${this.serverUrl}/api/tool/ping`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            apiKey: this.apiKey,
            domain: window.location.hostname,
            pageUrl: window.location.href,
            stats: this.stats
          })
        });
      } catch (e) {}
    },

    // Log summary
    logSummary() {
      console.log('%c[SpeedBoost] Optimization Summary', 'color: #22c55e; font-weight: bold');
      console.log(`  🖼️  Images lazy-loaded: ${this.stats.imagesOptimized}`);
      console.log(`  📺  Iframes lazy-loaded: ${this.stats.iframesOptimized}`);
      console.log(`  🎬  Videos optimized: ${this.stats.videosOptimized}`);
      if (this.loaderActive) {
        console.log(`  📜  Scripts deferred: ${this.stats.scriptsDeferred}`);
        if (this.stats.scriptsWhitelisted > 0) {
          console.log(`  ⚪  Scripts whitelisted: ${this.stats.scriptsWhitelisted}`);
        }
      }
      console.log(`  🔗  Preconnect hints: ${this.stats.preconnectsAdded}`);
    },

    // Main initialization
    async init() {
      if (this.initialized) return;
      
      console.log('%c⚡ SpeedBoost v' + this.version, 'color: #6366f1; font-weight: bold; font-size: 14px');
      
      // Fetch config
      await this.fetchConfig();
      
      if (!this.config.enabled) {
        console.log('[SpeedBoost] ⏸️  Optimization is disabled');
        this.initialized = true;
        this.sendPing();
        return;
      }

      // Apply optimizations
      this.addPreconnectHints();
      this.processExistingElements();
      this.observeMedia();
      
      // Load deferred scripts if loader captured any
      if (this.loaderActive && this.deferredScripts.length > 0) {
        if (document.readyState === 'complete') {
          await this.loadDeferredScripts();
        } else {
          window.addEventListener('load', () => this.loadDeferredScripts());
        }
      }
      
      this.initialized = true;
      this.logSummary();
      this.sendPing();
      
      setInterval(() => this.sendPing(), 2 * 60 * 1000);
    },

    // Public API
    getStats() {
      return { 
        ...this.stats, 
        config: this.config, 
        deferredScripts: this.deferredScripts.length,
        loaderActive: this.loaderActive 
      };
    },
    
    isActive() {
      return this.initialized && this.config?.enabled;
    }
  };

  // Initialize when DOM is interactive
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => SPEEDBOOST.init());
  } else {
    SPEEDBOOST.init();
  }

  // Expose to global scope
  window.SpeedBoost = SPEEDBOOST;

})();
