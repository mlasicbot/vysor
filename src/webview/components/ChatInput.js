// © ASICBOT Private Limited Inc
// Chat Input Component - Handles text input with @ mentions

class ChatInput {
    constructor(vscode, onStateChange) {
        this.vscode = vscode;
        this.onStateChange = onStateChange;
        this.container = null;
        this.textarea = null;
        this.currentAtPosition = -1;
        this.debounceTimer = null;
    }

    render() {
        this.container = document.getElementById('chatInput');
        if (!this.container) return;

        this.container.innerHTML = `
            <div class="input-wrapper">
                <label for="queryInput" class="sr-only">Enter your query</label>
                <textarea 
                    id="queryInput" 
                    class="query-input" 
                    placeholder="Ask me anything about your hardware project... Use @ to add context from files and folders."
                    rows="3"
                    aria-describedby="input-help"
                    aria-expanded="false"
                    aria-haspopup="listbox"
                ></textarea>
                <div id="input-help" class="input-help sr-only">
                    Type @ followed by file or folder names to add context. Press Ctrl+Enter to submit.
                </div>
                <div class="input-actions">
                    <div class="char-counter" aria-live="polite">
                        <span id="charCount">0</span> characters
                    </div>
                    
                    <div class="input-buttons">
                        <button type="button" class="input-action-btn" id="clearBtn" aria-label="Clear input">
                            <span aria-hidden="true">🗑️</span>
                        </button>
                        
                        <button 
                            type="button" 
                            id="submitBtn" 
                            class="submit-btn primary-btn"
                            aria-describedby="submit-help"
                        >
                            <span class="btn-text">Submit</span>
                        </button>
                    </div>
                </div>
            </div>
        `;

        this.textarea = this.container.querySelector('#queryInput');
        this.bindEvents();
        this.textarea.focus();
    }

    bindEvents() {
        if (!this.textarea) return;

        // Input handling with debouncing
        this.textarea.addEventListener('input', (e) => {
            this.updateCharCounter();
            this.handleAtMention(e);
        });

        // Keyboard shortcuts
        this.textarea.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                this.onStateChange({ shouldSubmit: true });
            } else if (e.key === 'Escape') {
                this.hideContextPopup();
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                if (this.isContextPopupVisible()) {
                    e.preventDefault();
                    this.navigateContextPopup(e.key === 'ArrowDown' ? 1 : -1);
                }
            } else if (e.key === 'Enter' && this.isContextPopupVisible()) {
                e.preventDefault();
                this.selectHighlightedContextItem();
            }
        });

        // Clear button
        const clearBtn = this.container.querySelector('#clearBtn');
        clearBtn?.addEventListener('click', () => {
            this.clear();
            this.textarea.focus();
        });

        // Submit button
        const submitBtn = this.container.querySelector('#submitBtn');
        submitBtn?.addEventListener('click', () => {
            this.onStateChange({ shouldSubmit: true });
        });

        // Accessibility improvements
        this.textarea.addEventListener('focus', () => {
            this.container.classList.add('focused');
        });

        this.textarea.addEventListener('blur', () => {
            this.container.classList.remove('focused');
            // Delay hiding popup to allow for clicks
            setTimeout(() => this.hideContextPopup(), 150);
        });
    }

    handleAtMention(e) {
        const text = e.target.value;
        const cursorPos = e.target.selectionStart;
        
        // Find @ symbol before cursor
        const beforeCursor = text.substring(0, cursorPos);
        const atMatch = beforeCursor.match(/@([^\s]*)$/);
        
        console.log('At mention check:', { text, cursorPos, beforeCursor, atMatch });
        
        if (atMatch) {
            const searchTerm = atMatch[1];
            this.currentAtPosition = atMatch.index;
            console.log('Showing context popup for term:', searchTerm);
            this.showContextPopup(searchTerm);
            this.textarea.setAttribute('aria-expanded', 'true');
        } else {
            this.hideContextPopup();
            this.textarea.setAttribute('aria-expanded', 'false');
        }
    }

    showContextPopup(searchTerm) {
        // Debounce API calls
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => {
            console.log('Sending context request for:', searchTerm);
            console.log('VSCode object available:', !!this.vscode);
            if (this.vscode) {
                this.vscode.postMessage({
                    type: 'getContextSuggestions',
                    searchTerm: searchTerm
                });
            } else {
                console.error('VSCode API not available in ChatInput');
            }
        }, 300);
    }

    hideContextPopup() {
        const popup = document.getElementById('contextPopup');
        if (popup) {
            popup.style.display = 'none';
        }
        this.currentAtPosition = -1;
        this.textarea?.setAttribute('aria-expanded', 'false');
    }

    isContextPopupVisible() {
        const popup = document.getElementById('contextPopup');
        return popup && popup.style.display !== 'none';
    }

    navigateContextPopup(direction) {
        const popup = document.getElementById('contextPopup');
        const items = popup?.querySelectorAll('.context-item');
        if (!items || items.length === 0) return;

        const currentHighlighted = popup.querySelector('.context-item.highlighted');
        let newIndex = 0;

        if (currentHighlighted) {
            const currentIndex = Array.from(items).indexOf(currentHighlighted);
            newIndex = Math.max(0, Math.min(items.length - 1, currentIndex + direction));
            currentHighlighted.classList.remove('highlighted');
        }

        items[newIndex].classList.add('highlighted');
        items[newIndex].scrollIntoView({ block: 'nearest' });
        
        // Update aria-activedescendant
        this.textarea.setAttribute('aria-activedescendant', items[newIndex].id);
    }

    selectHighlightedContextItem() {
        const popup = document.getElementById('contextPopup');
        const highlighted = popup?.querySelector('.context-item.highlighted');
        if (highlighted) {
            highlighted.click();
        }
    }

    replaceAtMention() {
        if (this.currentAtPosition >= 0) {
            const text = this.textarea.value;
            const beforeAt = text.substring(0, this.currentAtPosition);
            const afterMention = text.substring(this.textarea.selectionStart);
            this.textarea.value = beforeAt + afterMention;
            
            // Set cursor position
            const newCursorPos = this.currentAtPosition;
            this.textarea.setSelectionRange(newCursorPos, newCursorPos);
        }
        this.updateCharCounter();
    }

    updateCharCounter() {
        const counter = this.container?.querySelector('#charCount');
        if (counter && this.textarea) {
            counter.textContent = this.textarea.value.length;
        }
    }

    getValue() {
        return this.textarea?.value || '';
    }

    clear() {
        if (this.textarea) {
            this.textarea.value = '';
            this.updateCharCounter();
            this.hideContextPopup();
        }
    }

    focus() {
        this.textarea?.focus();
    }

    updateState(state) {
        const submitBtn = this.container?.querySelector('#submitBtn');
        
        if (state.shouldSubmit) {
            // Reset the submit flag
            delete state.shouldSubmit;
        }
        
        // Update submit button state based on generation status
        if (submitBtn && state.hasOwnProperty('isGenerating')) {
            submitBtn.disabled = state.isGenerating;
            if (state.isGenerating) {
                submitBtn.style.opacity = '0.5';
                submitBtn.style.pointerEvents = 'none';
            } else {
                submitBtn.style.opacity = '1';
                submitBtn.style.pointerEvents = 'auto';
            }
        }
    }
}
