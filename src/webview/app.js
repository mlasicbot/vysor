// © ASICBOT Private Limited Inc
// Main Application Entry Point - Modern component-based chat interface

// Component imports would be included via script tags in HTML
// This file serves as the main application orchestrator

class VysorChatApp {
    constructor() {
        this.vscode = null;
        this.chatInterface = null;
        this.initialized = false;
        
        this.init();
    }

    async init() {
        try {
            // Acquire VS Code API
            this.vscode = acquireVsCodeApi();
            
            // Wait for DOM to be ready
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', () => this.initializeApp());
            } else {
                this.initializeApp();
            }
        } catch (error) {
            console.error('Failed to initialize Vysor Chat App:', error);
            this.showErrorState(error);
        }
    }

    initializeApp() {
        try {
            // Initialize the main chat interface
            this.chatInterface = new ChatInterface(this.vscode);
            
            // Set up global error handling
            this.setupErrorHandling();
            
            // Set up performance monitoring
            this.setupPerformanceMonitoring();
            
            // Set up accessibility features
            this.setupAccessibilityFeatures();
            
            // Mark as initialized
            this.initialized = true;
            
            console.log('Vysor Chat App initialized successfully');
            
            // Announce to screen readers
            this.announceToScreenReader('Vysor AI Assistant loaded and ready');
            
        } catch (error) {
            console.error('Failed to initialize chat interface:', error);
            this.showErrorState(error);
        }
    }

    setupErrorHandling() {
        // Global error handler
        window.addEventListener('error', (event) => {
            console.error('Global error:', event.error);
            this.handleError(event.error, 'Global Error');
        });

        // Unhandled promise rejection handler
        window.addEventListener('unhandledrejection', (event) => {
            console.error('Unhandled promise rejection:', event.reason);
            this.handleError(event.reason, 'Promise Rejection');
        });
    }

    setupPerformanceMonitoring() {
        // Monitor performance metrics
        if ('performance' in window && 'measure' in performance) {
            // Mark app initialization
            performance.mark('vysor-app-init-start');
            
            // Measure initialization time after next frame
            requestAnimationFrame(() => {
                performance.mark('vysor-app-init-end');
                performance.measure('vysor-app-init', 'vysor-app-init-start', 'vysor-app-init-end');
                
                const measure = performance.getEntriesByName('vysor-app-init')[0];
                console.log(`App initialization took ${measure.duration.toFixed(2)}ms`);
            });
        }

        // Monitor memory usage (if available)
        if ('memory' in performance) {
            setInterval(() => {
                const memory = performance.memory;
                if (memory.usedJSHeapSize > memory.jsHeapSizeLimit * 0.9) {
                    console.warn('High memory usage detected');
                }
            }, 30000); // Check every 30 seconds
        }
    }

    setupAccessibilityFeatures() {
        // Keyboard navigation setup
        document.addEventListener('keydown', (e) => {
            this.handleGlobalKeyboard(e);
        });

        // Focus management
        document.addEventListener('focusin', (e) => {
            this.handleFocusChange(e);
        });

        // High contrast detection
        if (window.matchMedia) {
            const highContrastQuery = window.matchMedia('(prefers-contrast: high)');
            highContrastQuery.addListener((e) => {
                document.body.classList.toggle('high-contrast', e.matches);
            });
            
            // Initial check
            document.body.classList.toggle('high-contrast', highContrastQuery.matches);
        }

        // Reduced motion detection
        if (window.matchMedia) {
            const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
            reducedMotionQuery.addListener((e) => {
                document.body.classList.toggle('reduced-motion', e.matches);
            });
            
            // Initial check
            document.body.classList.toggle('reduced-motion', reducedMotionQuery.matches);
        }

        // Color scheme detection
        if (window.matchMedia) {
            const darkModeQuery = window.matchMedia('(prefers-color-scheme: dark)');
            darkModeQuery.addListener((e) => {
                document.body.classList.toggle('dark-mode', e.matches);
            });
            
            // Initial check
            document.body.classList.toggle('dark-mode', darkModeQuery.matches);
        }
    }

    handleGlobalKeyboard(event) {
        // Global keyboard shortcuts
        switch(event.key) {
            case 'F1':
                event.preventDefault();
                this.showHelp();
                break;
            case 'F2':
                if (event.shiftKey) {
                    event.preventDefault();
                    this.toggleAccessibilityMode();
                }
                break;
            case '/':
                if (event.ctrlKey || event.metaKey) {
                    event.preventDefault();
                    this.focusInput();
                }
                break;
        }

        // Update last interaction time
        this.updateLastInteraction();
    }

    handleFocusChange(event) {
        // Add focus indicators for keyboard navigation
        if (event.target.matches('button, input, textarea, [tabindex]')) {
            event.target.classList.add('focus-visible');
        }

        // Remove focus indicators on blur
        document.addEventListener('focusout', (e) => {
            e.target.classList.remove('focus-visible');
        }, { once: true });
    }

    handleError(error, context = 'Unknown') {
        const errorInfo = {
            context,
            message: error.message || error,
            stack: error.stack,
            timestamp: new Date().toISOString(),
            userAgent: navigator.userAgent,
            url: window.location.href
        };

        // Log to console
        console.error(`[${context}]`, errorInfo);

        // Send to VS Code extension for logging
        if (this.vscode) {
            this.vscode.postMessage({
                type: 'error',
                error: errorInfo
            });
        }

        // Show user-friendly error message
        this.showErrorNotification(error.message || error);
    }

    showErrorState(error) {
        const container = document.getElementById('chatContainer') || document.body;
        container.innerHTML = `
            <div class="error-state">
                <div class="error-icon">⚠️</div>
                <h2>Something went wrong</h2>
                <p>We encountered an error while loading the Vysor AI Assistant.</p>
                <details>
                    <summary>Error details</summary>
                    <pre>${error.message || error}</pre>
                </details>
                <button onclick="window.location.reload()" class="retry-btn">
                    Try Again
                </button>
            </div>
        `;
    }

    showErrorNotification(message) {
        // Create or update error notification
        let notification = document.getElementById('error-notification');
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'error-notification';
            notification.className = 'error-notification';
            notification.setAttribute('role', 'alert');
            notification.setAttribute('aria-live', 'assertive');
            document.body.appendChild(notification);
        }

        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-icon">⚠️</span>
                <span class="notification-message">${this.escapeHtml(message)}</span>
                <button class="notification-close" onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
        `;

        // Auto-hide after 5 seconds
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }

    showHelp() {
        // Show help modal or send message to extension
        if (this.vscode) {
            this.vscode.postMessage({
                type: 'showHelp'
            });
        }
    }

    toggleAccessibilityMode() {
        document.body.classList.toggle('accessibility-mode');
        const isEnabled = document.body.classList.contains('accessibility-mode');
        
        this.announceToScreenReader(
            isEnabled ? 'Accessibility mode enabled' : 'Accessibility mode disabled'
        );
    }

    focusInput() {
        const input = document.getElementById('queryInput');
        if (input) {
            input.focus();
        }
    }

    updateLastInteraction() {
        this.lastInteraction = Date.now();
    }

    announceToScreenReader(message) {
        let liveRegion = document.getElementById('sr-live-region');
        if (!liveRegion) {
            liveRegion = document.createElement('div');
            liveRegion.id = 'sr-live-region';
            liveRegion.setAttribute('aria-live', 'polite');
            liveRegion.setAttribute('aria-atomic', 'true');
            liveRegion.className = 'sr-only';
            document.body.appendChild(liveRegion);
        }
        
        // Clear and set new message
        liveRegion.textContent = '';
        setTimeout(() => {
            liveRegion.textContent = message;
        }, 100);
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Public API for external access
    getState() {
        return {
            initialized: this.initialized,
            chatInterface: this.chatInterface,
            lastInteraction: this.lastInteraction
        };
    }

    // Cleanup method
    destroy() {
        if (this.chatInterface && typeof this.chatInterface.destroy === 'function') {
            this.chatInterface.destroy();
        }
        
        this.initialized = false;
        console.log('Vysor Chat App destroyed');
    }
}

// Initialize app when script loads
window.VysorChatApp = VysorChatApp;

// Auto-initialize if we're in the webview context
if (typeof acquireVsCodeApi !== 'undefined') {
    window.vysorApp = new VysorChatApp();
} else {
    console.warn('VS Code API not available - running in standalone mode');
}
