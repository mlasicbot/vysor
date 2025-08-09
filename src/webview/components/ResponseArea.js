// © ASICBOT Private Limited Inc
// Response Area Component - Displays AI responses and conversation history

class ResponseArea {
    constructor() {
        this.container = null;
        this.currentResponse = null;
        this.conversationHistory = [];
    }

    render() {
        this.container = document.getElementById('responseArea');
        if (!this.container) return;

        this.container.innerHTML = `
            <div class="response-wrapper">
                <!-- Copy message button at top right as per wireframe -->
                <div class="response-actions-bar" id="responseActionsBar" style="display: none;">
                    <button 
                        type="button" 
                        id="copyMessageBtn" 
                        class="copy-message-btn"
                        aria-label="Copy response to clipboard"
                    >
                        Copy Message
                    </button>
                </div>
                
                <div class="response-content-wrapper" id="responseContentWrapper">
                    <div class="empty-state">
                        <div class="empty-icon">💬</div>
                        <div class="empty-message">Start a conversation by asking a question</div>
                        <div class="empty-tips">
                            <h3>Tips:</h3>
                            <ul>
                                <li>Use @ to add file context</li>
                                <li>Ask about hardware design patterns</li>
                                <li>Request code generation and analysis</li>
                            </ul>
                        </div>
                    </div>
                </div>
                
                <div class="response-footer" id="responseFooter" style="display: none;">
                    <div class="response-meta">
                        <span class="response-time" id="responseTime"></span>
                        <span class="response-tokens" id="responseTokens"></span>
                    </div>
                </div>
            </div>
        `;

        this.bindEvents();
    }

    bindEvents() {
        const copyBtn = this.container?.querySelector('#copyMessageBtn');
        copyBtn?.addEventListener('click', () => {
            this.copyLastResponse();
        });
    }

    updateResponse(response, isComplete) {
        this.clearEmptyState();
        
        if (!this.currentResponse) {
            this.createNewResponse();
        }

        const responseText = this.currentResponse?.querySelector('.response-text');
        if (responseText) {
            responseText.textContent = response;
            this.scrollToBottom();
        }

        if (isComplete) {
            this.finalizeResponse();
        }
    }

    createNewResponse() {
        const wrapper = this.container?.querySelector('#responseContentWrapper');
        if (!wrapper) return;

        const responseDiv = document.createElement('div');
        responseDiv.className = 'response-message ai-response';
        responseDiv.innerHTML = `
            <div class="response-avatar" aria-hidden="true">🤖</div>
            <div class="response-body">
                <div class="response-header">
                    <span class="response-author">Vysor AI</span>
                    <span class="response-timestamp">${this.getCurrentTime()}</span>
                </div>
                <div class="response-text" aria-live="polite"></div>
                <div class="response-actions" style="display: none;">
                    <button type="button" class="copy-response-btn" aria-label="Copy response">
                        <span aria-hidden="true">📋</span>
                    </button>
                    <button type="button" class="regenerate-btn" aria-label="Regenerate response">
                        <span aria-hidden="true">🔄</span>
                    </button>
                </div>
            </div>
        `;

        wrapper.appendChild(responseDiv);
        this.currentResponse = responseDiv;

        // Add loading indicator
        this.addLoadingIndicator();
    }

    addLoadingIndicator() {
        const responseText = this.currentResponse?.querySelector('.response-text');
        if (responseText) {
            responseText.innerHTML = `
                <div class="loading-indicator">
                    <div class="loading-dots">
                        <span class="dot"></span>
                        <span class="dot"></span>
                        <span class="dot"></span>
                    </div>
                    <span class="loading-text">Generating response...</span>
                </div>
            `;
        }
    }

    finalizeResponse() {
        if (!this.currentResponse) return;

        // Remove loading indicator
        const responseText = this.currentResponse.querySelector('.response-text');
        if (responseText) {
            const loadingIndicator = responseText.querySelector('.loading-indicator');
            if (loadingIndicator) {
                loadingIndicator.remove();
            }
        }

        // Show copy message button
        this.showCopyButton();

        // Add to conversation history
        this.conversationHistory.push({
            type: 'ai',
            content: responseText?.textContent || '',
            timestamp: Date.now()
        });

        // Show footer with metadata
        this.showResponseFooter();

        // Reset current response
        this.currentResponse = null;

        // Announce completion to screen readers
        this.announceToScreenReader('Response generation completed');
    }

    showCopyButton() {
        const actionsBar = this.container?.querySelector('#responseActionsBar');
        if (actionsBar) {
            actionsBar.style.display = 'flex';
        }
    }

    hideCopyButton() {
        const actionsBar = this.container?.querySelector('#responseActionsBar');
        if (actionsBar) {
            actionsBar.style.display = 'none';
        }
    }

    async copyLastResponse() {
        const responseText = this.currentResponse?.querySelector('.response-text') || 
                           this.container?.querySelector('.response-text:last-of-type');
        
        if (responseText && responseText.textContent) {
            try {
                await navigator.clipboard.writeText(responseText.textContent);
                
                // Visual feedback
                const copyBtn = this.container?.querySelector('#copyMessageBtn');
                if (copyBtn) {
                    const originalText = copyBtn.textContent;
                    copyBtn.textContent = 'Copied!';
                    copyBtn.classList.add('success');
                    
                    setTimeout(() => {
                        copyBtn.textContent = originalText;
                        copyBtn.classList.remove('success');
                    }, 2000);
                }
                
                this.announceToScreenReader('Response copied to clipboard');
            } catch (err) {
                console.error('Failed to copy:', err);
                this.announceToScreenReader('Failed to copy to clipboard');
            }
        }
    }

    bindResponseActions(actionsElement) {
        const copyBtn = actionsElement.querySelector('.copy-response-btn');
        const regenerateBtn = actionsElement.querySelector('.regenerate-btn');

        copyBtn?.addEventListener('click', async () => {
            const responseText = actionsElement.closest('.response-message').querySelector('.response-text');
            if (responseText) {
                try {
                    await navigator.clipboard.writeText(responseText.textContent);
                    this.showTooltip(copyBtn, 'Copied!');
                } catch (err) {
                    this.showTooltip(copyBtn, 'Failed to copy');
                }
            }
        });

        regenerateBtn?.addEventListener('click', () => {
            // Implement regeneration logic
            this.announceToScreenReader('Regenerating response...');
        });
    }

    displayError(message) {
        this.clearEmptyState();
        
        const wrapper = this.container?.querySelector('#responseContentWrapper');
        if (!wrapper) return;

        const errorDiv = document.createElement('div');
        errorDiv.className = 'response-message error-response';
        errorDiv.innerHTML = `
            <div class="response-avatar" aria-hidden="true">⚠️</div>
            <div class="response-body">
                <div class="response-header">
                    <span class="response-author">Error</span>
                    <span class="response-timestamp">${this.getCurrentTime()}</span>
                </div>
                <div class="response-text error-text" role="alert">
                    ${this.escapeHtml(message)}
                </div>
            </div>
        `;

        wrapper.appendChild(errorDiv);
        this.scrollToBottom();

        // Announce error to screen readers
        this.announceToScreenReader(`Error occurred: ${message}`);
    }

    clear() {
        const wrapper = this.container?.querySelector('#responseContentWrapper');
        if (wrapper) {
            wrapper.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">💬</div>
                    <div class="empty-message">Start a conversation by asking a question</div>
                    <div class="empty-tips">
                        <h3>Tips:</h3>
                        <ul>
                            <li>Use @ to add file context</li>
                            <li>Ask about hardware design patterns</li>
                            <li>Request code generation and analysis</li>
                        </ul>
                    </div>
                </div>
            `;
        }
        
        this.conversationHistory = [];
        this.currentResponse = null;
        this.hideResponseFooter();
        this.hideCopyButton();
    }

    clearEmptyState() {
        const wrapper = this.container?.querySelector('#responseContentWrapper');
        const emptyState = wrapper?.querySelector('.empty-state');
        if (emptyState) {
            emptyState.remove();
        }
    }

    scrollToBottom() {
        const wrapper = this.container?.querySelector('#responseContentWrapper');
        if (wrapper) {
            wrapper.scrollTop = wrapper.scrollHeight;
        }
    }

    toggleHistoryView() {
        // Implementation for showing/hiding conversation history
        const wrapper = this.container?.querySelector('#responseContentWrapper');
        if (wrapper) {
            wrapper.classList.toggle('history-view');
        }
    }

    showResponseFooter() {
        const footer = this.container?.querySelector('#responseFooter');
        if (footer) {
            footer.style.display = 'flex';
            
            const timeElement = footer.querySelector('#responseTime');
            const tokensElement = footer.querySelector('#responseTokens');
            
            if (timeElement) {
                timeElement.textContent = `Completed at ${this.getCurrentTime()}`;
            }
        }
    }

    hideResponseFooter() {
        const footer = this.container?.querySelector('#responseFooter');
        if (footer) {
            footer.style.display = 'none';
        }
    }

    getCurrentTime() {
        return new Date().toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
        });
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    showTooltip(element, message) {
        const tooltip = document.createElement('div');
        tooltip.className = 'tooltip';
        tooltip.textContent = message;
        
        element.appendChild(tooltip);
        
        setTimeout(() => {
            tooltip.remove();
        }, 2000);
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
