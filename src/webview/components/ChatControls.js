// © ASICBOT Private Limited Inc
// Chat Controls Component - Submit, stop, and other action buttons

class ChatControls {
    constructor(onSubmit, onStop) {
        this.onSubmit = onSubmit;
        this.onStop = onStop;
        this.container = null;
        this.isGenerating = false;
    }

    render() {
        this.container = document.getElementById('chatControls');
        if (!this.container) return;

        this.container.innerHTML = `
            <!-- Status bar at bottom as per wireframe -->
            <div class="status-bar" id="statusBar" style="display: none;">
                <div class="status-content">
                    <div id="status" class="status-message" role="status" aria-live="polite">
                        Generating.....
                    </div>
                    
                    <button 
                        type="button" 
                        id="stopBtn" 
                        class="stop-btn"
                    >
                        Stop
                    </button>
                </div>
            </div>
            
            <div id="submit-help" class="sr-only">
                Press Ctrl+Enter to quickly submit your query
            </div>
        `;

        this.bindEvents();
    }

    bindEvents() {
        const stopBtn = this.container?.querySelector('#stopBtn');

        stopBtn?.addEventListener('click', () => {
            this.handleStop();
        });

        // Keyboard shortcuts for buttons
        stopBtn?.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                stopBtn.click();
            }
        });
    }

    handleSubmit() {
        if (!this.isGenerating) {
            this.onSubmit();
        }
    }

    handleStop() {
        if (this.isGenerating) {
            this.onStop();
            this.setStatus('Stopping generation...', 'info');
        }
    }

    async handleCopy() {
        const responseArea = document.getElementById('responseArea');
        const lastResponse = responseArea?.querySelector('.response-content:last-child');
        
        if (lastResponse) {
            try {
                await navigator.clipboard.writeText(lastResponse.textContent);
                this.setStatus('Response copied to clipboard', 'success');
                
                // Visual feedback
                const copyBtn = this.container?.querySelector('#copyBtn');
                if (copyBtn) {
                    copyBtn.classList.add('success');
                    setTimeout(() => copyBtn.classList.remove('success'), 1000);
                }
            } catch (err) {
                this.setStatus('Failed to copy to clipboard', 'error');
            }
        } else {
            this.setStatus('No response to copy', 'warning');
        }
    }

    handleClearHistory() {
        if (confirm('Are you sure you want to clear the conversation history?')) {
            const responseArea = document.getElementById('responseArea');
            if (responseArea) {
                responseArea.innerHTML = `
                    <div class="empty-state">
                        <div class="empty-icon">💬</div>
                        <div class="empty-message">Start a conversation by asking a question</div>
                    </div>
                `;
            }
            
            this.setStatus('Conversation history cleared', 'info');
            this.announceToScreenReader('Conversation history has been cleared');
        }
    }

    setGeneratingState(isGenerating) {
        this.isGenerating = isGenerating;
        
        const statusBar = this.container?.querySelector('#statusBar');
        
        if (statusBar) {
            if (isGenerating) {
                statusBar.style.display = 'flex';
                this.setStatus('Generating.....', 'loading');
            } else {
                statusBar.style.display = 'none';
                this.setStatus('', '');
            }
        }
    }

    setStatus(message, type = '') {
        const status = this.container?.querySelector('#status');
        if (status) {
            status.textContent = message;
            status.className = `status-message ${type}`;
            
            // Auto-clear success/info messages
            if (type === 'success' || type === 'info') {
                setTimeout(() => {
                    if (status.textContent === message) {
                        status.textContent = '';
                        status.className = 'status-message';
                    }
                }, 3000);
            }
        }
    }

    updateTokenCounter(tokens) {
        const counter = this.container?.querySelector('#tokenCounter');
        if (counter && tokens !== undefined) {
            counter.textContent = `${tokens} tokens`;
            counter.style.display = tokens > 0 ? 'block' : 'none';
        }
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
        
        liveRegion.textContent = message;
    }
}
