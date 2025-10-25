console.log("Email Writer Extension - Content Script Loaded");

// Create dropdown + button container
function createAIButton() {
  const container = document.createElement('div');
  container.className = 'ai-reply-container';

  // Main AI button
  const button = document.createElement('div');
  button.className = 'T-I J-J5-Ji aoO v7 T-I-atl L3 ai-reply-button';
  button.innerHTML = 'AI Reply ▼';
  button.setAttribute('role', 'button');
  button.setAttribute('data-tooltip', 'Generate AI Reply');

  // Dropdown menu
  const dropdown = document.createElement('div');
  dropdown.className = 'ai-dropdown hidden';
  const tones = ['Professional', 'Friendly', 'Formal', 'Casual', 'Apologetic'];

  tones.forEach(tone => {
    const option = document.createElement('div');
    option.className = 'ai-dropdown-option';
    option.textContent = tone;
    option.addEventListener('click', () => handleToneSelect(tone, button));
    dropdown.appendChild(option);
  });

  // Toggle dropdown
  button.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('hidden');
  });

  // Hide dropdown on outside click
  document.addEventListener('click', () => dropdown.classList.add('hidden'));

  container.appendChild(button);
  container.appendChild(dropdown);
  return container;
}

// Handle tone selection and API call
async function handleToneSelect(tone, button) {
  try {
    button.innerHTML = `Generating (${tone})...`;
    button.disabled = true;

    const emailContent = getEmailContent();
    const response = await fetch('http://localhost:8080/api/email/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        emailContent: emailContent,
        tone: tone.toLowerCase()
      })
    });

    if (!response.ok) throw new Error('API Request Failed');

    const generatedReply = await response.text();
    const composeBox = document.querySelector('[role="textbox"][g_editable="true"]');
    if (composeBox) {
      composeBox.focus();
      document.execCommand('insertText', false, generatedReply);
    } else {
      console.error('Compose box not found');
    }
  } catch (error) {
    console.error(error);
    alert('Failed to generate reply');
  } finally {
    button.innerHTML = 'AI Reply ▼';
    button.disabled = false;
  }
}

// Extract email content
function getEmailContent() {
  const selectors = ['.h7', '.a3s.aiL', '.gmail_quote', '[role="presentation"]'];
  for (const selector of selectors) {
    const content = document.querySelector(selector);
    if (content) return content.innerText.trim();
  }
  return '';
}

// Find Gmail compose toolbar
function findComposeToolbar() {
  const selectors = ['.btC', '.aDh', '[role="toolbar"]', '.gU.Up'];
  for (const selector of selectors) {
    const toolbar = document.querySelector(selector);
    if (toolbar) return toolbar;
  }
  return null;
}

// Inject AI button
function injectButton() {
  const existingContainer = document.querySelector('.ai-reply-container');
  if (existingContainer) existingContainer.remove();

  const toolbar = findComposeToolbar();
  if (!toolbar) {
    console.log("Toolbar not found");
    return;
  }

  console.log("Toolbar found, injecting AI Reply dropdown");
  const container = createAIButton();
  toolbar.insertBefore(container, toolbar.firstChild);
}

// Observe Gmail DOM changes
const observer = new MutationObserver((mutations) => {
  for (const mutation of mutations) {
    const addedNodes = Array.from(mutation.addedNodes);
    const hasComposeElements = addedNodes.some(node =>
      node.nodeType === Node.ELEMENT_NODE &&
      (node.matches('.aDh, .btC, [role="dialog"]') || node.querySelector('.aDh, .btC, [role="dialog"]'))
    );

    if (hasComposeElements) {
      console.log("Compose Window Detected");
      setTimeout(injectButton, 500);
    }
  }
});

observer.observe(document.body, { childList: true, subtree: true });
