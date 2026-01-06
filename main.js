const imageInput = document.getElementById("image-input");
const viewport = document.getElementById("editor-viewport");
const displayCanvas = document.getElementById("display-canvas");
const ctx = displayCanvas.getContext("2d");
const cropOverlay = document.getElementById("crop-overlay");
const downloadBtn = document.getElementById("download-btn");
const resetBtn = document.getElementById("reset-btn");
const cropWText = document.getElementById("crop-w");
const cropHText = document.getElementById("crop-h");
const emptyState = document.getElementById("empty-state");

let originalImg = null;
let scale = 1;
let crop = { x: 50, y: 50, w: 200, h: 200 };
let activeHandle = null;
let isDragging = false;
let dragStart = { x: 0, y: 0 };
let currentRatio = "free";

// Initialize listeners
imageInput.addEventListener("change", handleUpload);
resetBtn.addEventListener("click", resetCrop);
downloadBtn.addEventListener("click", performCrop);

document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
        document
            .querySelectorAll(".preset-btn")
            .forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentRatio = btn.dataset.ratio;
        applyRatio();
    });
});

function handleUpload(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
            originalImg = img;
            initEditor();
        };
        img.src = event.target.result;
    };
    reader.readAsDataURL(file);
}

function initEditor() {
    const containerW = viewport.parentElement.clientWidth * 0.85;
    const containerH = viewport.parentElement.clientHeight * 0.85;

    scale = Math.min(
        containerW / originalImg.width,
        containerH / originalImg.height
    );

    displayCanvas.width = originalImg.width * scale;
    displayCanvas.height = originalImg.height * scale;
    ctx.drawImage(originalImg, 0, 0, displayCanvas.width, displayCanvas.height);

    viewport.style.opacity = "1";
    emptyState.style.display = "none";
    cropOverlay.style.display = "block";
    downloadBtn.classList.remove("opacity-50", "cursor-not-allowed");

    document.getElementById(
        "orig-size"
    ).textContent = `${originalImg.width} x ${originalImg.height} px`;
    document.getElementById("status").textContent = "Editing";

    resetCrop();
}

function resetCrop() {
    if (!originalImg) return;
    const size = Math.min(displayCanvas.width, displayCanvas.height) * 0.8;
    crop = {
        x: (displayCanvas.width - size) / 2,
        y: (displayCanvas.height - size) / 2,
        w: size,
        h: size,
    };
    updateOverlayUI();
}

function applyRatio() {
    if (currentRatio === "free") return;
    const [rw, rh] = currentRatio.split(":").map(Number);
    const targetRatio = rw / rh;

    if (crop.w / crop.h > targetRatio) {
        crop.w = crop.h * targetRatio;
    } else {
        crop.h = crop.w / targetRatio;
    }
    updateOverlayUI();
}

// Overlay Interaction Logic
cropOverlay.addEventListener("mousedown", (e) => {
    if (e.target.classList.contains("handle")) {
        activeHandle = e.target.dataset.handle;
    } else {
        isDragging = true;
        dragStart = { x: e.clientX - crop.x, y: e.clientY - crop.y };
    }
});

window.addEventListener("mousemove", (e) => {
    if (!originalImg) return;

    if (isDragging) {
        crop.x = e.clientX - dragStart.x;
        crop.y = e.clientY - dragStart.y;
        // Constraints
        crop.x = Math.max(0, Math.min(crop.x, displayCanvas.width - crop.w));
        crop.y = Math.max(0, Math.min(crop.y, displayCanvas.height - crop.h));
    } else if (activeHandle) {
        const rect = displayCanvas.getBoundingClientRect();
        const mouseX = Math.max(
            0,
            Math.min(e.clientX - rect.left, displayCanvas.width)
        );
        const mouseY = Math.max(
            0,
            Math.min(e.clientY - rect.top, displayCanvas.height)
        );

        if (activeHandle === "br") {
            crop.w = mouseX - crop.x;
            crop.h = mouseY - crop.y;
        } else if (activeHandle === "tl") {
            const dx = crop.x - mouseX;
            const dy = crop.y - mouseY;
            crop.x = mouseX;
            crop.y = mouseY;
            crop.w += dx;
            crop.h += dy;
        } else if (activeHandle === "tr") {
            const dy = crop.y - mouseY;
            crop.y = mouseY;
            crop.w = mouseX - crop.x;
            crop.h += dy;
        } else if (activeHandle === "bl") {
            const dx = crop.x - mouseX;
            crop.x = mouseX;
            crop.w += dx;
            crop.h = mouseY - crop.y;
        }

        // Minimum size
        crop.w = Math.max(20, crop.w);
        crop.h = Math.max(20, crop.h);

        // Force aspect ratio
        if (currentRatio !== "free") {
            const [rw, rh] = currentRatio.split(":").map(Number);
            const ratio = rw / rh;
            if (activeHandle === "br" || activeHandle === "bl") {
                crop.h = crop.w / ratio;
            } else {
                crop.w = crop.h * ratio;
            }
        }
    }
    updateOverlayUI();
});

window.addEventListener("mouseup", () => {
    isDragging = false;
    activeHandle = null;
});

function updateOverlayUI() {
    cropOverlay.style.left = `${crop.x}px`;
    cropOverlay.style.top = `${crop.y}px`;
    cropOverlay.style.width = `${crop.w}px`;
    cropOverlay.style.height = `${crop.h}px`;

    const realW = Math.round(crop.w / scale);
    const realH = Math.round(crop.h / scale);
    cropWText.textContent = `${realW} px`;
    cropHText.textContent = `${realH} px`;
}

function performCrop() {
    if (!originalImg) return;

    const finalCanvas = document.createElement("canvas");
    const fCtx = finalCanvas.getContext("2d");

    const sourceX = crop.x / scale;
    const sourceY = crop.y / scale;
    const sourceW = crop.w / scale;
    const sourceH = crop.h / scale;

    finalCanvas.width = sourceW;
    finalCanvas.height = sourceH;

    fCtx.drawImage(
        originalImg,
        sourceX,
        sourceY,
        sourceW,
        sourceH,
        0,
        0,
        sourceW,
        sourceH
    );

    const link = document.createElement("a");
    link.download = "cropped-image.png";
    link.href = finalCanvas.toDataURL("image/png");
    link.click();
}
