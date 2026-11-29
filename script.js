const URL = "https://teachablemachine.withgoogle.com/models/9TyHSIjbx/";

let model, webcam, labelContainer, maxPredictions;
let currentMode = "camera"; 
let isModelLoaded = false;
const CONFIDENCE_THRESHOLD = 0.75; 

// Automatically load the AI model when the web page finishes loading
window.onload = async function() {
    const statusDiv = document.getElementById("label-container");
    const resultBox = document.getElementById("result-box");
    
    try {
        model = await tmImage.load(URL + "model.json", URL + "metadata.json");
        maxPredictions = model.getTotalClasses();
        isModelLoaded = true;
        
        statusDiv.innerHTML = "<div style='color: #27ae60; font-weight: bold;'>AI System is ready to use!</div>";
        resultBox.innerHTML = "<span style='font-size: 18px; color: #7f8c8d;'>Ready</span>";
        
        labelContainer = document.getElementById("label-container");
        for (let i = 0; i < maxPredictions; i++) {
            const div = document.createElement("div");
            div.className = "prediction-item";
            labelContainer.appendChild(div);
        }
    } catch (error) {
        statusDiv.innerHTML = "<div style='color: #c0392b;'>Error loading AI model. Please check your internet or URL link.</div>";
        console.error(error);
    }
}

// Function to handle switching tabs between Camera and Upload
function switchMode(selectedMode) {
    currentMode = selectedMode;
    
    const tabCamera = document.getElementById("tab-camera");
    const tabUpload = document.getElementById("tab-upload");
    const webcamBox = document.getElementById("webcam-container");
    const uploadBox = document.getElementById("upload-container");
    const btnStart = document.getElementById("btn-start");
    const btnSnap = document.getElementById("btn-snap");
    
    document.getElementById("result-box").innerHTML = "-";

    if (selectedMode === "camera") {
        tabCamera.classList.add("active");
        tabUpload.classList.remove("active");
        webcamBox.style.display = "flex";
        uploadBox.style.display = "none";
        
        if (webcam && webcam.canvas) {
            btnStart.style.display = "none";
            btnSnap.style.display = "inline-block";
        } else {
            btnStart.style.display = "inline-block";
            btnSnap.style.display = "none";
        }
    } else {
        tabCamera.classList.remove("active");
        tabUpload.classList.add("active");
        
        webcamBox.style.display = "none";
        uploadBox.style.display = "flex";
        
        btnStart.style.display = "none";
        btnSnap.style.display = "none";
        
        // Stop the webcam feed if switching mode to save resources
        if (webcam) {
            webcam.stop();
            webcam = null;
            document.getElementById("webcam-container").innerHTML = `
                <div id="flash-effect"></div>
                <div id="camera-placeholder" style="color: #7f8c8d; font-size: 13px; font-weight: 500;">Camera is closed</div>
            `;
        }
    }
}

// ================= LIVE CAMERA MODE =================

async function initCamera() {
    if (!isModelLoaded) return alert("Please wait until the AI model is fully loaded!");
    const btnStart = document.getElementById("btn-start");
    const btnSnap = document.getElementById("btn-snap");
    const placeholder = document.getElementById("camera-placeholder");
    
    try {
        btnStart.disabled = true;
        btnStart.innerText = "Opening...";
        
        webcam = new tmImage.Webcam(200, 200, true); 
        await webcam.setup(); 
        await webcam.play();
        
        if (placeholder) placeholder.style.display = "none";
        
        document.getElementById("webcam-container").appendChild(webcam.canvas);
        window.requestAnimationFrame(loop);
        
        btnStart.style.display = "none";
        btnSnap.style.display = "inline-block";
        btnStart.disabled = false;
        btnStart.innerText = "Open Camera";
    } catch (e) {
        alert("Failed to access the camera. Please make sure camera permissions are granted.");
        btnStart.disabled = false;
        btnStart.innerText = "Open Camera";
        console.error(e);
    }
}

async function loop() {
    if (webcam && webcam.canvas) {
        webcam.update(); 
        window.requestAnimationFrame(loop);
    }
}

async function snapCamera() {
    const flash = document.getElementById("flash-effect");
    const resultBox = document.getElementById("result-box");
    
    if (flash) flash.style.opacity = "0.9";
    resultBox.innerHTML = "<span style='font-size: 18px; color: #2980b9;'>Scanning...</span>";
    
    setTimeout(async () => {
        if (flash) flash.style.opacity = "0";
        if (webcam) await predict(webcam.canvas);
    }, 50); 
}

// ================= IMAGE UPLOAD MODE =================

function processImageUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    if (!isModelLoaded) return alert("AI model is not ready yet!");

    const reader = new FileReader();
    const preview = document.getElementById("preview-img");
    const placeholder = document.getElementById("placeholder-text");
    const resultBox = document.getElementById("result-box");

    resultBox.innerHTML = "<span style='font-size: 18px; color: #2980b9;'>Analyzing...</span>";

    reader.onload = function(e) {
        preview.src = e.target.result;
        preview.style.display = "block";
        placeholder.style.display = "none";

        preview.onload = async function() {
            await predict(preview);
        }
    }
    reader.readAsDataURL(file);
}

// ================= AI TRANSLATION LOGIC =================

async function predict(inputElement) {
    const prediction = await model.predict(inputElement);
    let highestPrediction = { className: "", probability: 0 };

    for (let i = 0; i < maxPredictions; i++) {
        if (prediction[i].probability > highestPrediction.probability) {
            highestPrediction = { className: prediction[i].className, probability: prediction[i].probability };
        }
    }

    const resultBox = document.getElementById("result-box");
    const classNameLower = highestPrediction.className.toLowerCase();
    
    if (classNameLower === "background" || classNameLower === "nothing" || classNameLower === "tiada tangan") {
        resultBox.innerHTML = "<span style='font-size: 18px; color: #7f8c8d; font-style: italic;'>No hand detected</span>";
    } else if (highestPrediction.probability >= CONFIDENCE_THRESHOLD) {
        resultBox.innerHTML = `<span style="color: #007bff;">${highestPrediction.className.toUpperCase()}</span>`;
    } else {
        resultBox.innerHTML = "<span style='color: #f39c12;'>?</span>";
    }
}