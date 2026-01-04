export default class Question {
  constructor(quiz, container, onQuizEnd) {
    this.quiz = quiz;
    this.container = container;
    this.onQuizEnd = onQuizEnd;
    this.questionData = quiz.getCurrentQuestion();
    this.index = quiz.currentQuestionIndex;

    this.question = this.decodeHtml(this.questionData.question);
    this.correctAnswer = this.decodeHtml(this.questionData.correct_answer);
    this.category = this.decodeHtml(this.questionData.category);
    this.wrongAnswers = this.questionData.incorrect_answers.map(ans => this.decodeHtml(ans));
    this.allAnswers = this.shuffleAnswers();

    this.answered = false;
    this.timerInterval = null;
    this.timeRemaining = 15;

    this.correctSound = new Audio('./sounds/correct.mp3');
    this.wrongSound = new Audio('./sounds/wrong.mp3');
  }

  decodeHtml(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    return doc.documentElement.textContent;
  }

  shuffleAnswers() {
    const answers = [...this.wrongAnswers, this.correctAnswer];
    for (let i = answers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [answers[i], answers[j]] = [answers[j], answers[i]];
    }
    return answers;
  }

  getProgress() {
    return Math.round(((this.index + 1) / this.quiz.numberOfQuestions) * 100);
  }

  displayQuestion() {
    const progress = this.getProgress();
    const difficultyIcon = {
      easy: 'fa-face-smile',
      medium: 'fa-face-meh',
      hard: 'fa-skull'
    }[this.quiz.difficulty] || 'fa-face-smile';

    const answersHtml = this.allAnswers.map((answer, i) => `
      <button class="answer-btn" data-answer="${answer}">
        <span class="answer-key">${i + 1}</span>
        <span class="answer-text">${answer}</span>
      </button>
    `).join('');

    const html = `
      <div class="game-card question-card">
        <div class="xp-bar-container">
          <div class="xp-bar-header">
            <span class="xp-label"><i class="fa-solid fa-bolt"></i> Progress</span>
            <span class="xp-value">Question ${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
          <div class="xp-bar">
            <div class="xp-bar-fill" style="width: ${progress}%"></div>
          </div>
        </div>

        <div class="stats-row">
          <div class="stat-badge category">
            <i class="fa-solid fa-bookmark"></i>
            <span>${this.category}</span>
          </div>
          <div class="stat-badge difficulty ${this.quiz.difficulty}">
            <i class="fa-solid ${difficultyIcon}"></i>
            <span>${this.quiz.difficulty}</span>
          </div>
          <div class="stat-badge timer" id="timerDisplay">
            <i class="fa-solid fa-stopwatch"></i>
            <span class="timer-value">15</span>s
          </div>
          <div class="stat-badge counter">
            <i class="fa-solid fa-gamepad"></i>
            <span>${this.index + 1}/${this.quiz.numberOfQuestions}</span>
          </div>
        </div>

        <h2 class="question-text">${this.question}</h2>

        <div class="answers-grid">
          ${answersHtml}
        </div>

        <p class="keyboard-hint">
          <i class="fa-regular fa-keyboard"></i> Press 1-4 to select
        </p>

        <div class="score-panel">
          <div class="score-item">
            <div class="score-item-label">Score</div>
            <div class="score-item-value">${this.quiz.score}</div>
          </div>
        </div>
      </div>
    `;

    this.container.innerHTML = html;
    this.addEventListeners();
    this.startTimer();
  }

  addEventListeners() {
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach(btn => {
      btn.addEventListener('click', () => this.checkAnswer(btn));
    });

    this.handleKeyboard = (e) => {
      if (this.answered) return;
      const key = e.key;
      const index = parseInt(key) - 1;
      if (index >= 0 && index < 4 && index < buttons.length) {
        this.checkAnswer(buttons[index]);
      }
    };

    document.addEventListener('keydown', this.handleKeyboard);
  }

  removeEventListeners() {
    document.removeEventListener('keydown', this.handleKeyboard);
  }

  startTimer() {
    const timerDisplay = document.querySelector('.timer');
    const timerValue = timerDisplay.querySelector('.timer-value');

    this.timerInterval = setInterval(() => {
      this.timeRemaining--;
      timerValue.textContent = this.timeRemaining;

      if (this.timeRemaining <= 10) {
        timerDisplay.classList.add('warning');
      }

      if (this.timeRemaining <= 0) {
        this.stopTimer();
        this.handleTimeUp();
      }
    }, 1000);
  }

  stopTimer() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
    }
  }

  handleTimeUp() {
    if (this.answered) return;
    this.answered = true;
    this.removeEventListeners();

    // Show correct answer
    this.highlightCorrectAnswer();

    // Show Time's Up message
    const messageHTML = `
      <div class="time-up-message">
        <i class="fa-solid fa-clock"></i> TIME'S UP!
      </div>
    `;
    // Insert after answers grid
    this.container.querySelector('.answers-grid').insertAdjacentHTML('afterend', messageHTML);

    this.animateQuestion(2000);
  }

  checkAnswer(choiceElement) {
    if (this.answered) return;
    this.answered = true;
    this.stopTimer();
    this.removeEventListeners();

    const selectedAnswer = choiceElement.dataset.answer;
    const isCorrect = selectedAnswer === this.correctAnswer;

    if (isCorrect) {
      choiceElement.classList.add('correct');
      // Play correct sound
      this.correctSound.play().catch(e => console.warn('Audio play failed:', e));
      this.quiz.incrementScore();
    } else {
      choiceElement.classList.add('wrong');
      // Play wrong sound
      this.wrongSound.play().catch(e => console.warn('Audio play failed:', e));
      this.highlightCorrectAnswer();
    }

    // Disable all other buttons
    this.container.querySelectorAll('.answer-btn').forEach(btn => {
      if (btn !== choiceElement) {
        btn.classList.add('disabled');
      }
    });

    this.animateQuestion(1500);
  }

  highlightCorrectAnswer() {
    const buttons = this.container.querySelectorAll('.answer-btn');
    buttons.forEach(btn => {
      if (btn.dataset.answer === this.correctAnswer) {
        btn.classList.add('correct-reveal');
        btn.classList.remove('disabled');
      }
    });
  }

  getNextQuestion() {
    const hasNext = this.quiz.nextQuestion();
    if (hasNext) {
      const nextQ = new Question(this.quiz, this.container, this.onQuizEnd);
      nextQ.displayQuestion();
    } else {
      this.container.innerHTML = this.quiz.endQuiz();

      // Re-attach listener for Play Again button
      const restartBtn = this.container.querySelector('.btn-restart');
      if (restartBtn) {
        restartBtn.addEventListener('click', () => {
          // We need to trigger the reset in index.js. 
          // Since we can't easily access index.js functions here, user will reload or we can emit event
          // But looking at requirements, index.js should handle reset.
          // Let's reload page for simplicity or better, call a callback if we had one for reset.
          window.location.reload();
        });
      }
    }
  }

  animateQuestion(duration) {
    setTimeout(() => {
      const card = this.container.querySelector('.question-card');
      if (card) card.classList.add('exit');

      setTimeout(() => {
        this.getNextQuestion();
      }, 500); // Wait for exit animation
    }, duration);
  }
}
