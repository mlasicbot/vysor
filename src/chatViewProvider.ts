// © ASICBOT Private Limited Inc
// Chat view provider for Vysor - manages the webview UI

import * as vscode from 'vscode';
import { Orchestrator } from './orchestrator';
import { ContextHandler } from './contextHandler';

export class ChatViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'vysor.chatView';
    
    private _view?: vscode.WebviewView;
    private orchestrator: Orchestrator;
    private contextHandler: ContextHandler;

    constructor(
        private readonly _extensionUri: vscode.Uri,
        orchestrator: Orchestrator
    ) {
        this.orchestrator = orchestrator;
        this.contextHandler = new ContextHandler();
    }

    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [
                this._extensionUri
            ]
        };

        webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

        // Handle messages from the webview
        webviewView.webview.onDidReceiveMessage(async (data) => {
            switch (data.type) {
                case 'submitQuery':
                    await this.handleSubmitQuery(data.query, data.contextPaths || []);
                    break;
                case 'stopGeneration':
                    this.orchestrator.stopGeneration();
                    webviewView.webview.postMessage({ type: 'generationStopped' });
                    break;
                case 'getContextSuggestions':
                    await this.handleGetContextSuggestions(data.searchTerm);
                    break;
            }
        });
    }

    private async handleSubmitQuery(query: string, contextPaths: string[]) {
        if (!this._view) return;

        try {
            // Process context if any
            let context = '';
            if (contextPaths.length > 0) {
                context = await this.contextHandler.processContextItems(contextPaths);
            }

            // Send initial response
            this._view.webview.postMessage({ 
                type: 'querySubmitted',
                query,
                contextPaths 
            });

            // Process query through orchestrator
            await this.orchestrator.processQuery(
                { query, context },
                (response: string, isComplete: boolean) => {
                    this._view?.webview.postMessage({
                        type: 'responseUpdate',
                        response,
                        isComplete
                    });
                }
            );
        } catch (error) {
            this._view.webview.postMessage({
                type: 'error',
                message: `Error processing query: ${error}`
            });
        }
    }

    private async handleGetContextSuggestions(searchTerm: string) {
        if (!this._view) return;

        try {
            console.log('Backend: Getting context suggestions for:', searchTerm);
            const suggestions = await this.contextHandler.getContextSuggestions(searchTerm, 10);
            console.log('Backend: Found suggestions:', suggestions);
            console.log('Backend: Sending suggestions to webview...');
            this._view.webview.postMessage({
                type: 'contextSuggestions',
                suggestions
            });
        } catch (error) {
            console.error('Error getting context suggestions:', error);
            this._view.webview.postMessage({
                type: 'contextSuggestions',
                suggestions: []
            });
        }
    }

    private _getHtmlForWebview(webview: vscode.Webview) {
        // Get URIs for local resources
        const stylesUri = webview.asWebviewUri(
            vscode.Uri.joinPath(this._extensionUri, 'src', 'webview', 'styles', 'components.css')
        );
        
        const componentsBaseUri = webview.asWebviewUri(
            vscode.Uri.joinPath(this._extensionUri, 'src', 'webview', 'components')
        );
        
        const appScriptUri = webview.asWebviewUri(
            vscode.Uri.joinPath(this._extensionUri, 'src', 'webview', 'app.js')
        );

        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'unsafe-inline'; script-src ${webview.cspSource} 'unsafe-inline';">
            <title>Vysor AI Assistant</title>
            <link rel="stylesheet" href="${stylesUri}">
        </head>
        <body>
            <!-- Main application container -->
            <div id="chatContainer" class="chat-container">
                <!-- Component containers will be rendered by JavaScript -->
                <div id="chatHeader" class="chat-header-container"></div>
                <div id="chatInput" class="chat-input-container"></div>
                <div id="contextPopup" class="context-popup-container"></div>
                <div id="contextTags" class="context-tags-container"></div>
                <div id="chatControls" class="chat-controls-container"></div>
                <div id="responseArea" class="response-area-container"></div>
            </div>

            <!-- Loading state -->
            <div id="loadingState" class="loading-state" style="display: none;">
                <div class="loading-spinner"></div>
                <div class="loading-message">Loading Vysor AI Assistant...</div>
                </div>

            <!-- Error state template -->
            <div id="errorState" class="error-state" style="display: none;">
                <div class="error-icon">⚠️</div>
                <h2>Something went wrong</h2>
                <p>We encountered an error while loading the Vysor AI Assistant.</p>
                <button onclick="window.location.reload()" class="retry-btn">
                    Try Again
                </button>
            </div>

            <!-- Screen reader live region -->
            <div id="sr-live-region" class="sr-only" aria-live="polite" aria-atomic="true"></div>

            <!-- Component Scripts -->
            <script>
                // Component base classes - these would normally be imported as modules
                // For VS Code webview, we'll include them inline or load sequentially
                
                // Error notification styles
                const errorNotificationStyles = \`
                    .error-notification {
                        position: fixed;
                        top: 16px;
                        right: 16px;
                        z-index: 10000;
                        max-width: 400px;
                        background-color: var(--vscode-inputValidation-errorBackground);
                        border: 1px solid var(--vscode-inputValidation-errorBorder);
                        border-radius: 8px;
                        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                        animation: slideInRight 0.3s ease-out;
                    }
                    
                    .notification-content {
                        display: flex;
                        align-items: center;
                        padding: 12px 16px;
                        gap: 12px;
                    }
                    
                    .notification-icon {
                        flex-shrink: 0;
                        font-size: 18px;
                    }
                    
                    .notification-message {
                        flex: 1;
                        font-size: 14px;
                        line-height: 1.4;
                        color: var(--vscode-errorForeground);
                    }
                    
                    .notification-close {
                        background: none;
                        border: none;
                        color: var(--vscode-errorForeground);
                        cursor: pointer;
                        font-size: 16px;
                        padding: 4px;
                        border-radius: 4px;
                    }
                    
                    .notification-close:hover {
                        background-color: rgba(255, 255, 255, 0.1);
                    }
                    
                    @keyframes slideInRight {
                        from {
                            transform: translateX(100%);
                            opacity: 0;
                        }
                        to {
                            transform: translateX(0);
                            opacity: 1;
                        }
                    }
                    
                    .error-state {
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        text-align: center;
                        padding: 48px 24px;
                        height: 100vh;
                    }
                    
                    .error-state .error-icon {
                        font-size: 48px;
                        margin-bottom: 16px;
                    }
                    
                    .error-state h2 {
                        font-size: 24px;
                        margin-bottom: 8px;
                        color: var(--vscode-errorForeground);
                    }
                    
                    .error-state p {
                        margin-bottom: 24px;
                        opacity: 0.8;
                        max-width: 400px;
                    }
                    
                    .retry-btn {
                        padding: 12px 24px;
                        background-color: var(--vscode-button-background);
                        color: var(--vscode-button-foreground);
                        border: none;
                        border-radius: 6px;
                        cursor: pointer;
                        font-size: 14px;
                        font-weight: 500;
                    }
                    
                    .retry-btn:hover {
                        background-color: var(--vscode-button-hoverBackground);
                    }
                    
                    .loading-state {
                        display: flex;
                        flex-direction: column;
                        align-items: center;
                        justify-content: center;
                        height: 100vh;
                        gap: 16px;
                    }
                    
                    .loading-spinner {
                        width: 32px;
                        height: 32px;
                        border: 3px solid var(--vscode-progressBar-background);
                        border-top: 3px solid var(--vscode-button-background);
                        border-radius: 50%;
                        animation: spin 1s linear infinite;
                    }
                    
                    .loading-message {
                        font-size: 14px;
                        opacity: 0.8;
                    }
                \`;
                
                // Inject notification styles
                const styleSheet = document.createElement('style');
                styleSheet.textContent = errorNotificationStyles;
                document.head.appendChild(styleSheet);
            </script>

            <!-- Load component scripts in order -->
            <script src="${componentsBaseUri}/ChatHeader.js"></script>
            <script src="${componentsBaseUri}/ChatInput.js"></script>
            <script src="${componentsBaseUri}/ContextPopup.js"></script>
            <script src="${componentsBaseUri}/ContextTags.js"></script>
            <script src="${componentsBaseUri}/ChatControls.js"></script>
            <script src="${componentsBaseUri}/ResponseArea.js"></script>
            <script src="${componentsBaseUri}/ChatInterface.js"></script>
            
            <!-- Initialize main application -->
            <script src="${appScriptUri}"></script>
            
            <!-- Fallback for browsers without module support -->
            <script>
                // Ensure the app initializes even if there are script loading issues
                window.addEventListener('load', function() {
                    setTimeout(function() {
                        if (!window.vysorApp || !window.vysorApp.initialized) {
                            console.warn('App failed to initialize properly, showing error state');
                            const container = document.getElementById('chatContainer');
                            const errorState = document.getElementById('errorState');
                            if (container && errorState) {
                                container.style.display = 'none';
                                errorState.style.display = 'flex';
                            }
                        }
                    }, 2000); // Wait 2 seconds for initialization
                });
            </script>
        </body>
        </html>`;
    }
}
