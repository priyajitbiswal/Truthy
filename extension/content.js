(function() {
  // Configuration
  const BADGE_STYLES = {
    base: `
      position: absolute;
      padding: 5px 8px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: bold;
      color: white;
      cursor: help;
      z-index: 1000;
      font-family: Arial, sans-serif;
      box-shadow: 0 1px 3px rgba(0,0,0,0.2);
    `,
    approved: 'background-color: #34a853;',
    disputed: 'background-color: #ea4335;',
    unverifiable: 'background-color: #fbbc05;',
    'ai-generated': 'background-color: #ff6d01;'
  };

  const TOOLTIP_STYLES = `
    position: absolute;
    background-color: #333;
    color: white;
    padding: 10px;
    border-radius: 4px;
    font-size: 12px;
    width: 250px;
    z-index: 1001;
    box-shadow: 0 2px 5px rgba(0,0,0,0.3);
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.3s;
    font-family: Arial, sans-serif;
  `;

  // Instagram-specific styles
  const INSTAGRAM_BUTTON_STYLES = `
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    height: 24px;
    width: 24px;
    color: #262626;
    margin: 0 8px;
    background-color: transparent;
    position: relative;
    transition: transform 0.2s ease;
  `;

  const MODAL_STYLES = `
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.7);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 10000;
    opacity: 0;
    visibility: hidden;
    transition: opacity 0.3s;
  `;

  const MODAL_CONTENT_STYLES = `
    background-color: white;
    padding: 20px;
    border-radius: 8px;
    width: 90%;
    max-width: 500px;
    max-height: 80vh;
    overflow-y: auto;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    color: #000;
  `;

  const RESULT_STYLES = {
    base: `
      margin-top: 16px;
      padding: 10px;
      border-radius: 4px;
      font-family: Arial, sans-serif;
      position: relative;
    `,
    approved: 'background-color: rgba(52, 168, 83, 0.1); border-left: 4px solid #34a853;',
    disputed: 'background-color: rgba(234, 67, 53, 0.1); border-left: 4px solid #ea4335;',
    unverifiable: 'background-color: rgba(251, 188, 5, 0.1); border-left: 4px solid #fbbc05;',
    'ai-generated': 'background-color: rgba(255, 109, 1, 0.1); border-left: 4px solid #ff6d01;'
  };

  // Determine which site we're on
  const currentUrl = window.location.href;
  let site = '';
  
  if (currentUrl.includes('youtube.com')) {
    site = 'youtube';
  } else if (currentUrl.includes('reddit.com')) {
    site = 'reddit';
  } else if (currentUrl.includes('linkedin.com')) {
    site = 'linkedin';
  } else if (currentUrl.includes('instagram.com') || document.querySelector('.demo-instagram')) {
    site = 'instagram';
  } else {
    // Not a supported site
    return;
  }

  // Run analysis after page content has loaded
  setTimeout(analyzePage, 1500);

  function analyzePage() {
  console.log(`Truthy: Analyzing ${site} page`);
    
    if (site === 'instagram') {
      setupInstagramObserver();
      return;
    }
    
    const contentInfo = extractContent(site);
    
    if (contentInfo) {
  console.log("Truthy: Content extracted", contentInfo);
      sendToBackend(contentInfo);
    } else {
  console.log("Truthy: No content could be extracted");
    }
  }

  function setupInstagramObserver() {
    // Handle existing posts
    processInstagramPosts();
    
    // Setup observer for new posts
    const observer = new MutationObserver((mutations) => {
      processInstagramPosts();
    });
    
    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  function processInstagramPosts() {
    // Look for Instagram posts in feed or individual post page
    // For demo.html we're using the demo class
    const postElements = document.querySelectorAll('.x78zum5.xdt5ytf.x5yr21d, .demo-instagram');
    
    postElements.forEach(post => {
      // Skip if we've already processed this post
      if (post.getAttribute('data-truthy-processed') === 'true') {
        return;
      }

      const actionBar = post.querySelector('section.x6s0dn4.xrvj5dj.x1o61qjw, section.actions');
      
      if (actionBar) {
        const interactionButtons = actionBar.querySelector('.x78zum5, .interaction-buttons');
        
        if (interactionButtons && !interactionButtons.querySelector('.truthy-check-button')) {
          // Store the post element reference to extract text later when button is clicked
          addInstagramVerifyButton(interactionButtons, post);

          // Mark as processed
          post.setAttribute('data-truthy-processed', 'true');
        }
      }
    });
  }

  function addInstagramVerifyButton(container, postElement) {
    const verifyButton = document.createElement('div');
    verifyButton.className = 'truthy-check-button';
    verifyButton.setAttribute('role', 'button');
    verifyButton.setAttribute('tabindex', '0');
    verifyButton.style = INSTAGRAM_BUTTON_STYLES;
    verifyButton.innerHTML = `
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
        <circle cx="12" cy="12" r="10" stroke="currentColor" fill="none"></circle>
        <path d="M7 13l3 3 7-7" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"></path>
      </svg>
    `;
    
    // Add tooltip
    const tooltip = document.createElement('span');
    tooltip.textContent = 'Verify with Truthy';
    tooltip.style = `
      position: absolute;
      background: rgba(0,0,0,0.8);
      color: white;
      padding: 6px 10px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 500;
      bottom: -35px;
      left: 50%;
      transform: translateX(-50%);
      white-space: nowrap;
      opacity: 0;
      transition: opacity 0.2s, transform 0.2s;
      pointer-events: none;
      z-index: 10;
      box-shadow: 0 2px 8px rgba(0,0,0,0.2);
    `;
    verifyButton.appendChild(tooltip);

    verifyButton.addEventListener('mouseenter', () => {
      tooltip.style.opacity = '1';
      verifyButton.style.transform = 'scale(1.1)';
    });

    verifyButton.addEventListener('mouseleave', () => {
      tooltip.style.opacity = '0';
      verifyButton.style.transform = 'scale(1)';
    });
    
    // Add visual feedback on click
    verifyButton.addEventListener('mousedown', () => {
      verifyButton.style.transform = 'scale(0.95)';
    });
    
    verifyButton.addEventListener('mouseup', () => {
      verifyButton.style.transform = 'scale(1.1)';
    });
    
    // Handle click to analyze content - extract the text at click time
    verifyButton.addEventListener('click', () => {
      // Extract the post content at the time of the click
      const postTextElement = postElement.querySelector('span._ap3a._aaco._aacu._aacx._aad7._aade, .post-text');
      
      if (postTextElement) {
        const postText = postTextElement.textContent;
        const postId = 'instagram-' + hashString(postText);
        
        const contentInfo = {
          site: 'instagram',
          post_id: postId,
          text: postText
        };
        
        verifyContent(contentInfo);
      } else {
        alert('Could not extract post content for verification.');
      }
    });
    
    // Add after the like button
    container.appendChild(verifyButton);
  }

  function verifyContent(contentInfo) {
  console.log("Truthy: Verifying Instagram content", contentInfo);
    
    // Create modal
    const modal = document.createElement('div');
    modal.className = 'truthy-modal';
    modal.style = MODAL_STYLES;
    
    const modalContent = document.createElement('div');
    modalContent.className = 'truthy-modal-content';
    modalContent.style = MODAL_CONTENT_STYLES;
    
    // Header
    const header = document.createElement('div');
    header.style = 'display: flex; justify-content: space-between; align-items: center; margin-bottom: 15px;';
    
    const title = document.createElement('h3');
  title.textContent = 'Truthy Verification';
    title.style = 'margin: 0; color: #262626; font-size: 16px;';
    
    const closeButton = document.createElement('button');
    closeButton.innerHTML = '&times;';
    closeButton.style = 'background: none; border: none; font-size: 24px; cursor: pointer; padding: 0;';
    closeButton.addEventListener('click', () => {
      modal.style.opacity = '0';
      setTimeout(() => {
        modal.style.visibility = 'hidden';
      }, 300);
    });
    
    header.appendChild(title);
    header.appendChild(closeButton);
    modalContent.appendChild(header);
    
    // Loading state
    const loadingEl = document.createElement('div');
    loadingEl.style = 'text-align: center; padding: 20px;';
    loadingEl.innerHTML = `
      <div style="display: inline-block; width: 30px; height: 30px; border: 3px solid rgba(0,0,0,0.1); border-radius: 50%; border-top-color: #4285f4; animation: truthy-spin 1s linear infinite;"></div>
  <p style="margin-top: 10px;">Analyzing content...</p>
      <style>
        @keyframes truthy-spin {
          to { transform: rotate(360deg); }
        }
      </style>
    `;
    modalContent.appendChild(loadingEl);
    
    // Results container (initially empty)
    const resultsContainer = document.createElement('div');
    resultsContainer.style = 'display: none;';
    modalContent.appendChild(resultsContainer);
    
    modal.appendChild(modalContent);
    document.body.appendChild(modal);
    
    // Show modal
    setTimeout(() => {
      modal.style.visibility = 'visible';
      modal.style.opacity = '1';
    }, 10);
    
    // Send content for analysis
    chrome.runtime.sendMessage({
      action: 'analyzeContent',
      data: contentInfo
    }, response => {
      loadingEl.style.display = 'none';
      resultsContainer.style.display = 'block';
      
      if (chrome.runtime.lastError) {
  showErrorInModal(resultsContainer, chrome.runtime.lastError.message);
        return;
      }
      
      if (response && response.success) {
        const analysisData = response.data.evaluation || response.data;
  showResultsInModal(resultsContainer, analysisData);
      } else {
  showErrorInModal(resultsContainer, response ? response.error : 'Failed to analyze content');
      }
    });
  }
  
  function showResultsInModal(container, analysisData) {
    // Get status and set appropriate styles
    let status = (analysisData.status || '').toLowerCase();
    if (!['approved', 'disputed', 'unverifiable', 'ai-generated'].includes(status)) {
      status = 'unverifiable';
    }
    
    // Get data from analysis
    const claim = analysisData.claim || 'No claim identified';
    const reason = analysisData.reason || 'No reason provided';
    
    // Format confidence
    let confidence = analysisData.confidence;
    if (confidence !== undefined) {
      if (typeof confidence === 'number') {
        confidence = (confidence <= 1) ? 
          (confidence * 100).toFixed(1) + '%' : 
          confidence.toFixed(1) + '%';
      }
    } else {
      confidence = 'Unknown';
    }
    
    // Create result container
    const resultEl = document.createElement('div');
    resultEl.style = RESULT_STYLES.base + RESULT_STYLES[status];
    
    // Status badge
    const badgeText = {
      'approved': 'Approved ✅',
      'disputed': 'Disputed ❌',
      'unverifiable': 'Unverifiable ❓',
      'ai-generated': 'AI-generated ⚡'
    }[status];
    
    resultEl.innerHTML = `
      <div style="margin-bottom: 10px; font-weight: bold; font-size: 14px; color: #000;">${badgeText}</div>
      <div style="margin-bottom: 15px; font-weight: bold; color: #000;">${claim}</div>
      <div style="margin-bottom: 8px; color: #000;"><strong>Reason:</strong> ${reason}</div>
      <div style="color: #000;"><strong>Confidence:</strong> ${confidence}</div>
    `;
    
    container.appendChild(resultEl);
  }
  
  function showErrorInModal(container, errorMessage) {
    const errorEl = document.createElement('div');
    errorEl.style = 'color: #ea4335; margin: 20px 0; text-align: center;';
    errorEl.textContent = `Error: ${errorMessage || 'Unknown error occurred'}`;
    container.appendChild(errorEl);
  }

  function extractContent(site) {
    switch (site) {
      case 'youtube':
        return extractYouTubeContent();
      case 'reddit':
        return extractRedditContent();
      case 'linkedin':
        return extractLinkedInContent();
      default:
        return null;
    }
  }

  function extractYouTubeContent() {
    // Get video ID from URL
    const urlParams = new URLSearchParams(window.location.search);
    const videoId = urlParams.get('v');
    
    if (!videoId) return null;
    
    // Get title
    const titleElement = document.querySelector('h1.title.style-scope.ytd-video-primary-info-renderer');
    const title = titleElement ? titleElement.textContent.trim() : '';
    
    // Get description
    const descriptionElement = document.querySelector('div#description');
    const description = descriptionElement ? descriptionElement.textContent.trim() : '';
    
    // Find the element to attach our badge to
    const targetElement = document.querySelector('div#above-the-fold');
    
    if (!targetElement) return null;
    
    return {
      site: 'youtube',
      post_id: videoId,
      text: `${title}\n${description}`,
      targetElement: targetElement,
      position: 'afterbegin'
    };
  }

  function extractRedditContent() {
    // Extract post ID from URL
    const urlParts = window.location.pathname.split('/');
    const postIdIndex = urlParts.indexOf('comments') + 1;
    
    if (postIdIndex >= urlParts.length) return null;
    
    const postId = urlParts[postIdIndex];
    
    // Get post title
    const titleElement = document.querySelector('h1[data-testid="post-title"], h1.Post__title');
    const title = titleElement ? titleElement.textContent.trim() : '';
    
    // Get post body
    const bodyElement = document.querySelector('div[data-testid="post-content"], div.Post__content');
    const body = bodyElement ? bodyElement.textContent.trim() : '';
    
    // Find element to attach our badge to
    const targetElement = titleElement ? titleElement.parentElement : null;
    
    if (!targetElement) return null;
    
    return {
      site: 'reddit',
      post_id: postId,
      text: `${title}\n${body}`,
      targetElement: targetElement,
      position: 'afterend'
    };
  }

  function extractLinkedInContent() {
    // For LinkedIn, find the first post in feed or main article
    const postElement = document.querySelector('.feed-shared-update-v2, .article-content');
    
    if (!postElement) return null;
    
    // Extract text content
    const textElement = postElement.querySelector('.feed-shared-text, .article-body');
    const text = textElement ? textElement.textContent.trim() : '';
    
    if (!text) return null;
    
    // For LinkedIn, we don't have an easy post ID, so we use a hash of the content
    const postId = 'linkedin-' + hashString(text);
    
    return {
      site: 'linkedin',
      post_id: postId,
      text: text,
      targetElement: textElement,
      position: 'afterend'
    };
  }

  function hashString(str) {
    let hash = 0;
    if (str.length === 0) return hash;
    
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    
    return Math.abs(hash).toString(16);
  }

  function sendToBackend(contentInfo) {
  console.log("Truthy: Sending content to backend for analysis");
    
    chrome.runtime.sendMessage({
      action: 'analyzeContent',
      data: {
        site: contentInfo.site,
        post_id: contentInfo.post_id,
        text: contentInfo.text
      }
    }, response => {
      if (chrome.runtime.lastError) {
        console.error("Truthy: Runtime error", chrome.runtime.lastError);
        return;
      }
      
      if (response && response.success) {
  console.log("Truthy: Analysis received", response.data);
        
        // Check if the response has the expected structure
        const analysisData = response.data.evaluation || response.data;
        
        if (analysisData) {
          injectBadge(contentInfo.targetElement, contentInfo.position, analysisData);
        } else {
          console.error("Truthy: Unexpected response format", response.data);
        }
      } else {
  console.error('Truthy: Failed to analyze content:', 
          response ? response.error : 'Unknown error');
      }
    });
  }

  function injectBadge(element, position, analysisData) {
    // Create badge
    const badge = document.createElement('div');
    badge.className = 'truthy-badge';
    
    // Set status and text based on analysis
    let status = (analysisData.status || '').toLowerCase();
    let badgeText = '';
    
    switch (status) {
      case 'approved':
        badgeText = 'Approved ✅';
        break;
      case 'disputed':
        badgeText = 'Disputed ❌';
        break;
      case 'unverifiable':
        badgeText = 'Unverifiable ❓';
        break;
      case 'ai-generated':
        badgeText = 'AI-generated ⚡';
        break;
      default:
        status = 'unverifiable';
        badgeText = 'Unverifiable ❓';
    }
    
    badge.textContent = badgeText;
    badge.style = BADGE_STYLES.base + BADGE_STYLES[status];
    
    // Create tooltip
    const tooltip = document.createElement('div');
    tooltip.className = 'truthy-tooltip';
    tooltip.style = TOOLTIP_STYLES;
    
    // Get claim and reason from response
    const claim = analysisData.claim || 'No claim identified';
    const reason = analysisData.reason || 'No reason provided';
    
    // Format confidence correctly
    let confidence = analysisData.confidence;
    if (confidence !== undefined) {
      if (typeof confidence === 'number') {
        if (confidence <= 1) {
          // Convert from decimal to percentage
          confidence = (confidence * 100).toFixed(1) + '%';
        } else {
          // Already a percentage value
          confidence = confidence.toFixed(1) + '%';
        }
      }
    } else {
      confidence = 'Unknown';
    }
    
    tooltip.innerHTML = `
      <div style="font-weight:bold;margin-bottom:5px">${claim}</div>
      <div style="margin-bottom:5px"><strong>Reason:</strong> ${reason}</div>
      <div><strong>Confidence:</strong> ${confidence}</div>
    `;
    
    // Add tooltip show/hide functionality
    badge.addEventListener('mouseenter', () => {
      tooltip.style.opacity = '1';
      
      // Position tooltip relative to badge
      const badgeRect = badge.getBoundingClientRect();
      tooltip.style.left = `${badgeRect.left}px`;
      tooltip.style.top = `${badgeRect.bottom + 5}px`;
    });
    
    badge.addEventListener('mouseleave', () => {
      tooltip.style.opacity = '0';
    });
    
    // Insert badge and tooltip into the DOM
  console.log("Truthy: Injecting badge", {element, position});
    element.insertAdjacentElement(position, badge);
    document.body.appendChild(tooltip);
  }
})();
