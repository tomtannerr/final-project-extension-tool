let totalDetections = 0;

chrome.runtime.onMessage.addListener((msg) => {
    // Receives message from content.js when a detection is found and increments alert
    if (msg.type === "incDetection") {
        totalDetections++;
        chrome.action.setBadgeText({ text: totalDetections.toString() });
        chrome.action.setBadgeBackgroundColor({ color: "#FF0000" });
    }

    // Another message from content.js when a new scan is about to start
    if (msg.type === "resetCount") {
        totalDetections = 0;
        chrome.action.setBadgeText({ text: "" });
    }
});