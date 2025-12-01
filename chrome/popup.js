document.addEventListener("DOMContentLoaded", () => {
    const imageMessageEl = document.getElementById("image-message");
    const textMessageEl = document.getElementById("text-message");
    const extremistImagesEl = document.getElementById("extremist-images");
    const extremistTextsEl = document.getElementById("extremist-texts");

    function updatePopup(data) {
        const imageCount = data.extremistImageCount || 0;
        const textCount = data.extremistTextCount || 0;
        const extremistImageURLs = data.extremistImageURLs || [];
        const extremistTexts = data.extremistTexts || [];
        // Update messages
        imageMessageEl.innerHTML = imageCount > 0
            ? `<b style="color: yellow;">WARNING:</b> ${imageCount} potentially extremist image(s) detected.`
            : `<span style="color: white;">No potentially extremist images detected.</span>`;

        textMessageEl.innerHTML = textCount > 0
            ? `<b style="color: yellow;">WARNING:</b> ${textCount} potentially extremist text(s) detected.`
            : `<span style="color: white;">No potentially extremist text detected.</span>`;

        // Clear existing entries
        extremistImagesEl.innerHTML = "";
        extremistTextsEl.innerHTML = "";

        // Display flagged images
        extremistImageURLs.forEach((url) => {
            const link = document.createElement("a");
            link.href = url;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
        
            const img = document.createElement("img");
            img.src = url;
            img.style.width = "80px";
            img.style.height = "80px";
            img.style.objectFit = "cover";
            img.style.margin = "5px";
            img.style.borderRadius = "5px";
            img.style.cursor = "pointer";
        
            link.appendChild(img);
            extremistImagesEl.appendChild(link);
        });
        

        // Display flagged texts
        extremistTexts.forEach((text) => {
            const p = document.createElement("p");
            const isTruncated = text.length > 100;
            const shortText = isTruncated ? text.substring(0, 100) + "..." : text;
        
            p.textContent = shortText;
            p.style.background = "#303c75";
            p.style.padding = "5px";
            p.style.margin = "5px";
            p.style.borderRadius = "5px";
            p.style.fontSize = "12px";
            p.style.color = "white";
            p.style.cursor = "pointer";
        
            let expanded = false;
        
            p.addEventListener("click", () => {
                expanded = !expanded;
                p.textContent = expanded ? text : shortText;
            });
        
            extremistTextsEl.appendChild(p);
        });
        
    }

    // Initial load
    chrome.storage.local.get(["extremistImageCount", "extremistTextCount", "extremistImageURLs", "extremistTexts"], updatePopup);

    // Live update listener
    chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== "local") return;

        chrome.storage.local.get(["extremistImageCount", "extremistTextCount", "extremistImageURLs", "extremistTexts"], updatePopup);
    });
});
