document.addEventListener('DOMContentLoaded', () => {
    const speedInput = document.getElementById('defaultSpeed');
    const toggleWidget = document.getElementById('toggleWidget');
    const saveButton = document.getElementById('saveSettings');

    // Load saved settings
    chrome.storage.sync.get(['scrollbudSpeed', 'scrollbudVisible'], (result) => {
        if (result.scrollbudSpeed) {
            speedInput.value = result.scrollbudSpeed;
        }
        // Default to true if undefined
        toggleWidget.checked = result.scrollbudVisible !== false;
    });

    // Save settings
    saveButton.addEventListener('click', () => {
        const speed = parseFloat(speedInput.value);
        const visible = toggleWidget.checked;

        chrome.storage.sync.set({
            scrollbudSpeed: speed,
            scrollbudVisible: visible
        }, () => {
            saveButton.textContent = 'Saved!';
            setTimeout(() => {
                saveButton.textContent = 'Save Settings';
            }, 1500);

            // Notify active tab to update
            chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
                if (tabs[0] && tabs[0].id) {
                    chrome.tabs.sendMessage(tabs[0].id, {
                        type: 'UPDATE_SETTINGS',
                        speed: speed,
                        visible: visible
                    }).catch(err => {
                        console.log('Scrollbud: Content script not ready');
                    });
                }
            });
        });
    });
});
