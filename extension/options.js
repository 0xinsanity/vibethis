const keyInput = document.getElementById('api-key');
const saveBtn = document.getElementById('save-btn');
const clearBtn = document.getElementById('clear-btn');
const toggleBtn = document.getElementById('toggle-visibility');
const statusMsg = document.getElementById('status-msg');

function showStatus(type, text) {
  statusMsg.className = `status ${type}`;
  statusMsg.textContent = text;
  if (type === 'success') {
    setTimeout(() => statusMsg.classList.add('hidden'), 3000);
  }
}

// Load saved key on open
chrome.storage.sync.get('apiKey', ({ apiKey }) => {
  if (apiKey) {
    keyInput.value = apiKey;
  }
});

toggleBtn.addEventListener('click', () => {
  const isPassword = keyInput.type === 'password';
  keyInput.type = isPassword ? 'text' : 'password';
  toggleBtn.textContent = isPassword ? '🙈' : '👁';
});

saveBtn.addEventListener('click', () => {
  const key = keyInput.value.trim();
  if (!key) {
    showStatus('error', 'Please enter an API key.');
    return;
  }
  if (!key.startsWith('sk-ant-')) {
    showStatus('error', 'That doesn\'t look like an Anthropic key (should start with sk-ant-)');
    return;
  }
  chrome.storage.sync.set({ apiKey: key }, () => {
    showStatus('success', '✓ API key saved successfully');
  });
});

clearBtn.addEventListener('click', () => {
  if (!confirm('Clear your saved API key?')) return;
  chrome.storage.sync.remove('apiKey', () => {
    keyInput.value = '';
    showStatus('success', 'API key cleared');
  });
});

keyInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') saveBtn.click();
});
