// --- 1. CONFIGURATION & STATE ---
const API_KEY1 = "AIzaSyCB-9";
const API_KEY2 = "PGWdD410gN5LUmqMCQMT2a9w7T3wQ";

const API_KEY = API_KEY1 + API_KEY2;

let quizData = [];
let currentQuestionIndex = 0;
let score = 0;
let timerInterval;
let timeRemaining = 0;

// --- 2. DOM ELEMENTS ---
const setupContainer = document.getElementById('setup-container');
const quizContainer = document.getElementById('quiz-container');
const historyContainer = document.getElementById('history-container');
const explanationBox = document.getElementById('explanation-box');
const explanationText = document.getElementById('explanation-text');

// Setup Elements
const topicInput = document.getElementById('topic');
const numQuestionsInput = document.getElementById('numQuestions');
const difficultyInput = document.getElementById('difficulty');
const timeLimitInput = document.getElementById('timeLimit');
const generateBtn = document.getElementById('generateBtn');
const originalBtnText = generateBtn.innerText;

// Quiz Elements
const questionText = document.getElementById('question-text');
const optionsContainer = document.getElementById('options-container');
const nextBtn = document.getElementById('next-btn');
const timeLeftDisplay = document.getElementById('time-left');
const scoreContainer = document.getElementById('score-container');

// History Elements
const viewHistoryBtn = document.getElementById('viewHistoryBtn');
const historyList = document.getElementById('history-list');
const closeHistoryBtn = document.getElementById('close-history-btn');


// --- 3. GENERATE QUIZ (API CALL) ---
generateBtn.addEventListener('click', async () => {
    const topic = topicInput.value.trim();
    const numQ = numQuestionsInput.value;
    const diff = difficultyInput.value;
    const timeLimitValue = timeLimitInput.value;

    if (topic === "") {
        alert("Please enter a topic first!");
        return;
    }

    generateBtn.innerText = " AI is thinking... Please wait!";
    generateBtn.disabled = true;

    const promptText = `
        You are an expert quiz master. Generate a multiple-choice quiz about "${topic}".
        - Number of questions: ${numQ}
        - Difficulty level: ${diff}
        
        Strictly return the output in pure JSON format only. Do not include markdown formatting like \`\`\`json.
        The JSON must be an array of objects, where each object has:
        1. "question" (string)
        2. "options" (array of exactly 4 strings)
        3. "correctAnswer" (string, must exactly match one of the options)
        4. "explanation" (string, short explanation of the answer)
    `;

    try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ contents: [{ parts: [{ text: promptText }] }] })
        });

        if (!response.ok) throw new Error("Failed to fetch data from API");

        const data = await response.json();
        let aiResponseText = data.candidates[0].content.parts[0].text;
        aiResponseText = aiResponseText.replace(/```json/g, '').replace(/```/g, '').trim();
        
        const generatedQuizData = JSON.parse(aiResponseText);
        console.log("Success! Quiz Data:", generatedQuizData);

        // Start the game immediately
        startQuiz(generatedQuizData, timeLimitValue);

    } catch (error) {
        console.error("API Error:", error);
        generateBtn.innerText = "Failed. Try Again!";
        
        setTimeout(() => {
            generateBtn.innerText = originalBtnText;
            generateBtn.disabled = false;
        }, 3000);
    } 
});


// --- 4. GAMEPLAY LOGIC ---
function startQuiz(fetchedData, requestedTimeLimit) {
    quizData = fetchedData;
    currentQuestionIndex = 0;
    score = 0;
    timeRemaining = requestedTimeLimit * 60; 

    setupContainer.classList.add('hide');
    quizContainer.classList.remove('hide');

    startTimer();
    loadQuestion();
}

function startTimer() {
    timerInterval = setInterval(() => {
        timeRemaining--;
        
        let m = Math.floor(timeRemaining / 60);
        let s = timeRemaining % 60;
        
        if (m < 10) m = "0" + m;
        if (s < 10) s = "0" + s;
        
        timeLeftDisplay.innerText = `${m}:${s}`;

        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            finishQuiz();
        }
    }, 1000);
}

function loadQuestion() {
    const currentQ = quizData[currentQuestionIndex];
    questionText.innerText = `Q${currentQuestionIndex + 1}: ${currentQ.question}`;
    
    optionsContainer.innerHTML = ""; 
    nextBtn.classList.add('hide'); 
    explanationBox.classList.add('hide');

    currentQ.options.forEach(option => {
        const btn = document.createElement('button');
        btn.innerText = option;
        btn.classList.add('option-btn');
        
        btn.addEventListener('click', () => {
            handleAnswerSelection(btn, option, currentQ.correctAnswer);
        });
        
        optionsContainer.appendChild(btn);
    });
}

function handleAnswerSelection(selectedBtn, selectedText, correctText) {
    const allButtons = optionsContainer.querySelectorAll('.option-btn');
    
    allButtons.forEach(btn => {
        btn.disabled = true;
        btn.style.cursor = "not-allowed";
        if (btn.innerText === correctText) btn.classList.add('correct');
    });

    if (selectedText === correctText) {
        score++;
    } else {
        selectedBtn.classList.add('wrong');
    }

    // Show the explanation after answering
    const currentQ = quizData[currentQuestionIndex];
    explanationText.innerText = currentQ.explanation;
    explanationBox.classList.remove('hide');
    
    nextBtn.classList.remove('hide');
}

nextBtn.addEventListener('click', () => {
    currentQuestionIndex++;
    if (currentQuestionIndex < quizData.length) {
        loadQuestion();
    } else {
        finishQuiz();
    }
});


// --- 5. FINISH QUIZ & AUTO-SAVE ---
function finishQuiz() {
    clearInterval(timerInterval);
    
    questionText.classList.add('hide');
    optionsContainer.classList.add('hide');
    nextBtn.classList.add('hide');
    timeLeftDisplay.classList.add('hide');
    
    explanationBox.classList.add('hide'); 

    scoreContainer.classList.remove('hide');
    scoreContainer.innerHTML = `
        <h2 style="color: #2ed573;">Quiz Completed! </h2>
        <p style="font-size: 20px;">Your Score: <strong>${score}</strong> out of ${quizData.length}</p>
        <button class="primary-btn" onclick="location.reload()" style="margin-top: 15px;">Create Another Quiz</button>
    `;

    const record = {
        topic: document.getElementById('topic').value || "Unknown Topic",
        score: score,
        totalQuestions: quizData.length,
        date: new Date().toLocaleString()
    };

    let pastHistory = JSON.parse(localStorage.getItem('syntaxQuizRecords')) || [];
    pastHistory.push(record);
    localStorage.setItem('syntaxQuizRecords', JSON.stringify(pastHistory));
}

// --- 6. VIEW HISTORY LOGIC ---
viewHistoryBtn.addEventListener('click', () => {
    setupContainer.classList.add('hide');
    historyContainer.classList.remove('hide');

    let pastHistory = JSON.parse(localStorage.getItem('syntaxQuizRecords')) || [];

    if (pastHistory.length === 0) {
        historyList.innerHTML = "<p style='color: #a0a0b0;'>No past records found. Go take a test first!</p>";
        return;
    }

    historyList.innerHTML = pastHistory.map((item, index) => `
        <div style="background: #3a3a55; padding: 12px; margin-bottom: 10px; border-radius: 6px; border-left: 4px solid #00d2ff;">
            <strong style="font-size: 16px;">Test ${index + 1}: ${item.topic}</strong><br>
            <span style="color: #2ed573; font-weight: bold;">Score: ${item.score} / ${item.totalQuestions}</span><br>
            <small style="color: #a0a0b0; font-size: 12px;">${item.date}</small>
        </div>
    `).reverse().join(''); 
});

closeHistoryBtn.addEventListener('click', () => {
    historyContainer.classList.add('hide');
    setupContainer.classList.remove('hide');
});