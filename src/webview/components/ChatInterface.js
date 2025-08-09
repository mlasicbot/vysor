// © ASICBOT Private Limited Inc
// Main Chat Interface Component - Modern component-based architecture

class ChatInterface {
    constructor(vscode) {
        this.vscode = vscode;
        this.state = {
            selectedContextPaths: [],
            currentAtPosition: -1,
            isGenerating: false,
            responses: [],
            currentQuery: ''
        };
        
        this.components = {
            header: new ChatHeader(this.handleNewChat.bind(this), this.handleShowHistory.bind(this)),
            input: new ChatInput(this.vscode, this.handleStateChange.bind(this)),
            contextPopup: new ContextPopup(this.handleContextSelect.bind(this)),
            contextTags: new ContextTags(this.handleContextRemove.bind(this)),
            responseArea: new ResponseArea(),
            controls: new ChatControls(this.handleSubmit.bind(this), this.handleStop.bind(this))
        };
        
        this.init();
    }

    init() {
        this.render();
        this.bindGlobalEvents();
        this.setupMessageListener();
    }

    handleStateChange(newState) {
        this.state = { ...this.state, ...newState };
        
        // Handle submit trigger
        if (newState.shouldSubmit) {
            this.handleSubmit();
            delete newState.shouldSubmit;
        }
        
        this.updateComponents();
    }

    handleContextSelect(item) {
        if (!this.state.selectedContextPaths.includes(item.path)) {
            const newPaths = [...this.state.selectedContextPaths, item.path];
            this.handleStateChange({ selectedContextPaths: newPaths });
            this.components.input.replaceAtMention();
        }
        this.components.contextPopup.hide();
    }

    handleContextRemove(path) {
        const newPaths = this.state.selectedContextPaths.filter(p => p !== path);
        this.handleStateChange({ selectedContextPaths: newPaths });
    }

    handleSubmit() {
        const query = this.components.input.getValue().trim();
        if (!query || this.state.isGenerating) return;

        // Generate chat title from first 3 words
        const chatTitle = this.components.header.generateChatTitle(query);

        this.handleStateChange({ 
            isGenerating: true,
            currentQuery: query 
        });

        // Clear previous response but keep copy button hidden until new response
        this.components.responseArea.clear();
        this.components.controls.setGeneratingState(true);
        
        // Disable input during generation
        this.setInputDisabled(true);

        this.vscode.postMessage({
            type: 'submitQuery',
            query: query,
            contextPaths: this.state.selectedContextPaths
        });
    }

    handleNewChat() {
        // Clear current conversation
        this.components.responseArea.clear();
        this.components.input.clear();
        this.handleStateChange({ 
            selectedContextPaths: [],
            isGenerating: false,
            currentQuery: '' 
        });
        
        // Enable input
        this.setInputDisabled(false);
        
        // Focus input
        this.components.input.focus();
    }

    handleShowHistory(conversationId) {
        // Load specific conversation if ID provided
        if (conversationId) {
            this.loadConversation(conversationId);
        }
    }

    setInputDisabled(disabled) {
        const inputElement = document.getElementById('queryInput');
        const submitBtn = document.getElementById('submitBtn');
        
        if (inputElement) {
            inputElement.disabled = disabled;
            if (disabled) {
                inputElement.style.opacity = '0.5';
                inputElement.style.pointerEvents = 'none';
            } else {
                inputElement.style.opacity = '1';
                inputElement.style.pointerEvents = 'auto';
            }
        }
        
        if (submitBtn) {
            submitBtn.disabled = disabled;
            if (disabled) {
                submitBtn.style.opacity = '0.5';
                submitBtn.style.pointerEvents = 'none';
            } else {
                submitBtn.style.opacity = '1';
                submitBtn.style.pointerEvents = 'auto';
            }
        }
        
        // Update component state
        this.handleStateChange({ isGenerating: disabled });
    }

    loadConversation(conversationId) {
        // Implementation for loading a specific conversation
        // This would typically fetch from storage/backend
        console.log('Loading conversation:', conversationId);
    }

    handleStop() {
        this.vscode.postMessage({ type: 'stopGeneration' });
    }

    setupMessageListener() {
        window.addEventListener('message', (event) => {
            const message = event.data;
            
            switch (message.type) {
                case 'contextSuggestions':
                    console.log('ChatInterface: Received context suggestions:', message.suggestions);
                    this.components.contextPopup.displaySuggestions(message.suggestions);
                    break;
                case 'responseUpdate':
                    this.components.responseArea.updateResponse(message.response, message.isComplete);
                    if (message.isComplete) {
                        this.handleStateChange({ isGenerating: false });
                        this.components.controls.setGeneratingState(false);
                        this.setInputDisabled(false);
                    }
                    break;
                case 'generationStopped':
                    this.handleStateChange({ isGenerating: false });
                    this.components.controls.setGeneratingState(false);
                    this.setInputDisabled(false);
                    break;
                case 'error':
                    this.components.responseArea.displayError(message.message);
                    this.handleStateChange({ isGenerating: false });
                    this.components.controls.setGeneratingState(false);
                    this.setInputDisabled(false);
                    break;
            }
        });
    }

    updateComponents() {
        this.components.contextTags.render(this.state.selectedContextPaths);
        this.components.input.updateState(this.state);
    }

    bindGlobalEvents() {
        // Global keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.components.contextPopup.hide();
            }
        });

        // Focus management
        document.addEventListener('focusin', (e) => {
            if (!e.target.closest('.context-popup')) {
                // Auto-hide popup when focus moves away
                setTimeout(() => this.components.contextPopup.hide(), 100);
            }
        });
    }

    render() {
        const container = document.getElementById('chatContainer');
        if (!container) return;

        container.innerHTML = `
            <div id="chatHeader" class="chat-header"></div>
            <div id="chatInput" class="chat-input-section"></div>
            <div id="contextPopup" class="context-popup-container"></div>
            <div id="contextTags" class="context-tags-container"></div>
            <div id="chatControls" class="chat-controls"></div>
            <div id="responseArea" class="response-section"></div>
        `;

        // Render all components
        Object.values(this.components).forEach(component => {
            component.render();
        });
    }
}
