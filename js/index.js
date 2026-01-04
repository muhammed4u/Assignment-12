import Quiz from './quiz.js';
import Question from './question.js';

const quizOptionsForm = document.getElementById('quizOptions');
const playerNameInput = document.getElementById('playerName');
const categoryInput = document.getElementById('categoryMenu');
const difficultyInput = document.getElementById('difficultyOptions');
const questionsNumberInput = document.getElementById('questionsNumber');
const startQuizBtn = document.getElementById('startQuiz');
const questionsContainer = document.getElementById('questionsContainer');

let currentQuiz = null;

function showLoading() {
    const loadingHTML = `
    <div class="loading-overlay">
      <div class="loading-spinner"></div>
      <p class="loading-text">Loading Questions...</p>
    </div>
  `;
    questionsContainer.innerHTML = loadingHTML;
}

function hideLoading() {
    questionsContainer.innerHTML = '';
}

function showError(message) {
    const errorHTML = `
    <div class="game-card error-card">
      <div class="error-icon">
        <i class="fa-solid fa-triangle-exclamation"></i>
      </div>
      <h3 class="error-title">Oops! Something went wrong</h3>
      <p class="error-message">${message}</p>
      <button class="btn-play retry-btn">
        <i class="fa-solid fa-rotate-right"></i> Try Again
      </button>
    </div>
  `;
    questionsContainer.innerHTML = errorHTML;

    const retryBtn = questionsContainer.querySelector('.retry-btn');
    if (retryBtn) {
        retryBtn.addEventListener('click', resetToStart);
    }
}

function showFormError(message) {
    const existingError = document.querySelector('.form-error');
    if (existingError) existingError.remove();

    const errorDiv = document.createElement('div');
    errorDiv.className = 'form-error';
    errorDiv.innerHTML = `<i class="fa-solid fa-circle-exclamation"></i> ${message}`;

    startQuizBtn.parentElement.insertBefore(errorDiv, startQuizBtn);

    setTimeout(() => {
        errorDiv.style.opacity = '0';
        setTimeout(() => errorDiv.remove(), 500);
    }, 3000);
}

function validateForm() {
    const numQuestions = parseInt(questionsNumberInput.value);

    if (isNaN(numQuestions) || numQuestions < 1 || numQuestions > 50) {
        return {
            isValid: false,
            error: 'Please enter a number of questions between 1 and 50.'
        };
    }

    return { isValid: true, error: null };
}

function resetToStart() {
    questionsContainer.innerHTML = '';
    quizOptionsForm.classList.remove('hidden');
    currentQuiz = null;
}

async function startQuiz() {
    const validation = validateForm();

    if (!validation.isValid) {
        showFormError(validation.error);
        return;
    }

    const category = categoryInput.value;
    const difficulty = difficultyInput.value;
    const numQuestions = questionsNumberInput.value;
    const playerName = playerNameInput.value.trim() || 'Player';

    currentQuiz = new Quiz(category, difficulty, numQuestions, playerName);

    quizOptionsForm.classList.add('hidden');
    showLoading();

    try {
        const questions = await currentQuiz.getQuestions();
        hideLoading();

        if (questions && questions.length > 0) {
            const firstQuestion = new Question(currentQuiz, questionsContainer, resetToStart);
            firstQuestion.displayQuestion();
        } else {
            throw new Error('No questions found for these options.');
        }

    } catch (error) {
        console.error(error);
        hideLoading();
        showError(error.message || 'Failed to start quiz. Please check your internet connection.');
    }
}

startQuizBtn.addEventListener('click', startQuiz);

questionsNumberInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        e.preventDefault();
        startQuiz();
    }
});
