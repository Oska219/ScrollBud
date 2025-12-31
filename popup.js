document.addEventListener('DOMContentLoaded', () => {
    const speedInput = document.getElementById('defaultSpeed');
    const saveButton = document.getElementById('saveSettings');

    // Load saved settings
    chrome.storage.sync.get(['scrollbudSpeed'], (result) => {
        if (result.scrollbudSpeed) {
            speedInput.value = result.scrollbudSpeed;
        }
    });

    // Save settings
    saveButton.addEventListener('click', () => {
        const speed = parseFloat(speedInput.value);
        chrome.storage.sync.set({ scrollbudSpeed: speed }, () => {
            saveButton.textContent = 'Saved!';
            setTimeout(() => {
                saveButton.textContent = 'Save Settings';
            }, 1500);

            // Notify active tab to update if running
            chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
                if (tabs[0] && tabs[0].id) {
                    chrome.tabs.sendMessage(tabs[0].id, {
                        type: 'UPDATE_SETTINGS',
                        speed: speed
                    }).catch(err => {
                        // Ignore errors if content script isn't ready
                        console.log('Scrollbud: Content script not ready in this tab');
                    });
                }
            });
        });
    });
});
