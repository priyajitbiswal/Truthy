// Background service worker for Truthy
const API_BASE_URL = 'http://127.0.0.1:5000/api';

// Listen for messages from content script or popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'analyzeContent') {
    analyzeContent(message.data)
      .then(result => sendResponse({ success: true, data: result }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    
    return true; // Keep channel open for async response
  }
});

// Function to analyze content via backend API
async function analyzeContent(contentData) {
  try {
    console.log("Sending to backend:", contentData);
    const response = await fetch(`${API_BASE_URL}/analyze`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(contentData),
      credentials: 'include'
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || errorData.message || 'Failed to analyze content');
    }
    
    const result = await response.json();
    console.log("Received from backend:", result);
    return result;
  } catch (error) {
    console.error('API error:', error);
  throw new Error('Failed to connect to Truthy service');
  }
}

// Optional: Create a context menu for analyzing selected text
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus?.create({
    id: 'analyze-selection',
  title: 'Analyze with Truthy',
    contexts: ['selection']
  });
});

// Optional: Handle context menu clicks
chrome.contextMenus?.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'analyze-selection' && info.selectionText) {
    analyzeContent({
      site: 'selection',
      post_id: 'selection-' + Date.now(),
      text: info.selectionText
    })
    .then(result => {
      // Send result to tab to display
      chrome.tabs.sendMessage(tab.id, {
        action: 'displayAnalysisResult',
        data: result
      });
    })
    .catch(error => {
      console.error('Analysis error:', error);
    });
  }
});
