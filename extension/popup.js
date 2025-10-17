document.addEventListener('DOMContentLoaded', function() {
  // DOM elements
  const authContainer = document.getElementById('auth-container');
  const contentContainer = document.getElementById('content-container');
  const resultContainer = document.getElementById('result-container');
  // Truthy branding
  try {
    document.getElementById('title').textContent = 'Truthy';
    document.getElementById('header').textContent = 'Welcome to Truthy!';
    document.getElementById('description').textContent = 'Truthy helps you verify the authenticity of online claims.';
  } catch (e) {
    // Elements may not exist if popup.html structure changes
  }
  
  const loginTab = document.getElementById('login-tab');
  const registerTab = document.getElementById('register-tab');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  
  const usernameSpan = document.getElementById('username');
  const urlInput = document.getElementById('url-input');
  const analyzeBtn = document.getElementById('analyze-btn');
  const logoutBtn = document.getElementById('logout-btn');
  const backBtn = document.getElementById('back-btn');
  
  const statusBadge = document.getElementById('status-badge');
  const claimText = document.getElementById('claim-text');
  const reasonText = document.getElementById('reason-text');
  const confidenceText = document.getElementById('confidence-text');
  
  // Tab switching
  loginTab.addEventListener('click', () => {
    loginTab.classList.add('active');
    registerTab.classList.remove('active');
    loginForm.style.display = 'block';
    registerForm.style.display = 'none';
  });
  
  registerTab.addEventListener('click', () => {
    registerTab.classList.add('active');
    loginTab.classList.remove('active');
    registerForm.style.display = 'block';
    loginForm.style.display = 'none';
  });
  
  // Check if user is already logged in
  checkAuthStatus();
  
  // Login form submission
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    
    try {
      const response = await fetch('http://127.0.0.1:5000/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
        credentials: 'include'
      });
      
      const data = await response.json();
      
      if (response.ok) {
        showContentView(username);
      } else {
        alert(`Login failed: ${data.error || 'Please check your credentials'}`);
      }
    } catch (error) {
      alert('Error connecting to the server. Please try again later.');
      console.error('Login error:', error);
    }
  });
  
  // Register form submission
  registerForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('register-username').value;
    const password = document.getElementById('register-password').value;
    const confirm = document.getElementById('register-confirm').value;
    
    if (password !== confirm) {
      alert('Passwords do not match');
      return;
    }
    
    try {
      const response = await fetch('http://127.0.0.1:5000/api/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
        credentials: 'include'
      });
      
      const data = await response.json();
      
      if (response.ok) {
        showContentView(username);
      } else {
        alert(`Registration failed: ${data.error || 'Please try a different username'}`);
      }
    } catch (error) {
      alert('Error connecting to the server. Please try again later.');
      console.error('Register error:', error);
    }
  });
  
  // Analyze button click
  analyzeBtn.addEventListener('click', async () => {
    const url = urlInput.value.trim();
    
    if (!url) {
      alert('Please enter a URL or content to analyze');
      return;
    }
    
    try {
      // Show loading state
      analyzeBtn.textContent = "Analyzing...";
      analyzeBtn.disabled = true;
      
      // For MVP, we're just sending the URL as text
      const response = await fetch('http://127.0.0.1:5000/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          site: 'manual',
          post_id: 'manual-' + Date.now(),
          text: url
        }),
        credentials: 'include'
      });
      
      // Reset button state
      analyzeBtn.textContent = "Analyze Content";
      analyzeBtn.disabled = false;
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Analysis failed');
      }
      
      const data = await response.json();
      console.log("Analysis response:", data);
      
      // Check if the response has the expected structure
      if (data && data.evaluation) {
        displayResults(data.evaluation);
      } else if (data && (data.status || data.claim)) {
        // Direct response format
        displayResults(data);
      } else {
        console.error("Unexpected response format:", data);
        alert('Received unexpected data format from Truthy server');
      }
    } catch (error) {
      analyzeBtn.textContent = "Analyze Content";
      analyzeBtn.disabled = false;
      alert(`Error: ${error.message || 'Failed to analyze content with Truthy.'}`);
      console.error('Analysis error:', error);
    }
  });
  
  // Logout button click
  logoutBtn.addEventListener('click', async () => {
    try {
      await fetch('http://127.0.0.1:5000/api/logout', {
        method: 'POST',
        credentials: 'include'
      });
      
      showAuthView();
    } catch (error) {
      console.error('Logout error:', error);
      alert('Logout failed. Please try again.');
    }
  });
  
  // Back button click
  backBtn.addEventListener('click', () => {
    resultContainer.classList.remove('active');
    contentContainer.classList.add('active');
    urlInput.value = '';
  });
  
  // Helper functions
  async function checkAuthStatus() {
    try {
      const response = await fetch('http://127.0.0.1:5000/api/me', {
        credentials: 'include'
      });
      
      if (response.ok) {
        const data = await response.json();
        showContentView(data.username);
      } else {
        showAuthView();
      }
    } catch (error) {
      console.error('Auth check error:', error);
      showAuthView();
    }
  }
  
  function showAuthView() {
    authContainer.classList.add('active');
    contentContainer.classList.remove('active');
    resultContainer.classList.remove('active');
    
    // Clear forms
    loginForm.reset();
    registerForm.reset();
  }
  
  function showContentView(username) {
    authContainer.classList.remove('active');
    contentContainer.classList.add('active');
    resultContainer.classList.remove('active');
    
    usernameSpan.textContent = username || 'User';
  }
  
  function displayResults(data) {
    contentContainer.classList.remove('active');
    resultContainer.classList.add('active');
    
    console.log("Displaying results:", data);
    
    // Update badge style based on status
    statusBadge.className = 'status-badge';
    
    // Handle either direct status or nested status
    const status = (data.status || '').toLowerCase();
    
    switch (status) {
      case 'approved':
        statusBadge.classList.add('approved');
        statusBadge.textContent = 'Approved ✅';
        break;
      case 'disputed':
        statusBadge.classList.add('disputed');
        statusBadge.textContent = 'Disputed ❌';
        break;
      case 'unverifiable':
        statusBadge.classList.add('unverifiable');
        statusBadge.textContent = 'Unverifiable ❓';
        break;
      case 'ai-generated':
        statusBadge.classList.add('ai-generated');
        statusBadge.textContent = 'AI-generated ⚡';
        break;
      default:
        statusBadge.classList.add('unverifiable');
        statusBadge.textContent = 'Unknown';
    }
    
    // Set claim text
    claimText.textContent = data.claim || 'No claim identified';
    
    // Set reason text
    reasonText.textContent = data.reason || 'No reason provided';
    
    // Set confidence text - handle both decimal (0.95) and percentage format (95%)
    let confidence = data.confidence;
    if (confidence !== undefined) {
      // Check if confidence is already a string with % or a number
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
    
    confidenceText.textContent = confidence;
  }
});
