const IMAGE_API = "http://127.0.0.1:5000/classify-image";
const TEXT_API = "http://127.0.0.1:5000/classify-text";

// Clears storage from previous scans and starts new one
chrome.storage.local.clear().then(() => {
    console.log("Storage cleared. Starting new scan");
    chrome.runtime.sendMessage({ type: "resetCount" });
    main(); 
});

async function scanImages() {
    const images = document.querySelectorAll("img");

    for (let img of images) {
        try {
            // Skips images that either don't load or are very small
            if (img.naturalWidth < 50 || img.naturalHeight < 50 || !img.src) {
                continue;
            }

            // Downloads image as a BLOB and coverts to a base64 string for JSON
            const response = await fetch(img.src);
            if (!response.ok) {
                throw new Error("Image fetch failed");
            }
            const blob = await response.blob();
            const base64 = await toBase64(blob);

            // Sends image to Flask API and gets prediction
            const res = await fetch(IMAGE_API, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ image: base64 })
            });
            const result = await res.json();

            console.log(`Image Scan ${img.src}`);
            console.log(`Prediction: ${result.prediction} (${result.confidence})`);

            // If models predict Extremist image, saves URL and increments counter
            if (result.prediction === "Extremist") {
                chrome.runtime.sendMessage({ type: "incDetection" });

                chrome.storage.local.get(["extremistImageURLs"], (data) => {
                    const existing = data.extremistImageURLs || [];
                    const updated = [...existing, img.src];
                    chrome.storage.local.set({
                        extremistImageCount: updated.length,
                        extremistImageURLs: updated
                    });
                });
            }

        } catch (err) {
            console.error("Error scanning image:", img.src, err);
        }
    }
}

async function scanText() {
    const texts = document.querySelectorAll("p, h1, h2");
    const scannedTexts = new Set();

    for (let txt of texts) {
        try {
            const text = txt.innerText.trim();
            // Skips short or duplicate texts
            if (text.length < 10 || scannedTexts.has(text))  {
            continue;
            }

            scannedTexts.add(text);

            // Sends text to Flask API and gets prediction
            const response = await fetch(TEXT_API, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({text: text})
            });
            const result = await response.json();

            console.log(`Text Scan "${text}"`);
            console.log(`Prediction: ${result.prediction} (${result.confidence})`);

            // If model predicts Extremist text, save text 
            if (result.prediction === "Extremist") {
                chrome.runtime.sendMessage({ type: "incDetection" });

                chrome.storage.local.get(["extremistTexts"], (data) => {
                    const existing = new Set(data.extremistTexts || []);
                    existing.add(text);
                    chrome.storage.local.set({
                        extremistTextCount: existing.size,
                        extremistTexts: Array.from(existing)
                    })
                })
            }

        } catch (err) {
            console.error("Error scanning text:", text, err);
        }
    }
}

// Converts a BLOB image to base64 string
function toBase64(blob) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
            const base64Data = reader.result.split(',')[1];
            resolve(base64Data);
        };
        reader.readAsDataURL(blob);
    });
}

async function main() {
    await scanImages();
    await scanText();
}