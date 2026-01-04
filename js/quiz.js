export default class Quiz {
  constructor(category, difficulty, numberOfQuestions, playerName) {
    this.category = category;
    this.difficulty = difficulty;
    this.numberOfQuestions = numberOfQuestions;
    this.playerName = playerName;
    this.score = 0;
    this.questions = [];
    this.currentQuestionIndex = 0;
  }

  async getQuestions() {
    const url = this.buildApiUrl();
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network response was not ok');

      const data = await response.json();
      if (data.response_code === 0) {
        this.questions = data.results;
        return this.questions;
      } else {
        throw new Error('Failed to load questions from API');
      }
    } catch (error) {
      throw error;
    }
  }

  buildApiUrl() {
    const baseUrl = 'https://opentdb.com/api.php';
    const params = new URLSearchParams({
      amount: this.numberOfQuestions,
      difficulty: this.difficulty,
    });

    if (this.category) {
      params.append('category', this.category);
    }

    return `${baseUrl}?${params.toString()}`;
  }

  incrementScore() {
    this.score++;
  }

  getCurrentQuestion() {
    if (this.currentQuestionIndex < this.questions.length) {
      return this.questions[this.currentQuestionIndex];
    }
    return null;
  }

  nextQuestion() {
    this.currentQuestionIndex++;
    return this.currentQuestionIndex < this.questions.length;
  }

  isComplete() {
    return this.currentQuestionIndex >= this.questions.length;
  }

  getScorePercentage() {
    return Math.round((this.score / this.numberOfQuestions) * 100);
  }

  saveHighScore() {
    const scores = this.getHighScores();
    const newScore = {
      name: this.playerName || 'Player',
      score: this.score,
      total: this.numberOfQuestions,
      percentage: this.getScorePercentage(),
      difficulty: this.difficulty,
      date: new Date().toLocaleDateString()
    };

    scores.push(newScore);
    scores.sort((a, b) => b.percentage - a.percentage);
    const topScores = scores.slice(0, 10); // Keep top 10

    localStorage.setItem('quizHighScores', JSON.stringify(topScores));
  }

  getHighScores() {
    try {
      const scores = localStorage.getItem('quizHighScores');
      return scores ? JSON.parse(scores) : [];
    } catch (e) {
      return [];
    }
  }

  isHighScore() {
    const scores = this.getHighScores();
    if (scores.length < 10) return true;

    const currentPercentage = this.getScorePercentage();
    const lowestTopScore = scores[scores.length - 1].percentage;

    return currentPercentage > lowestTopScore;
  }

  endQuiz() {
    const percentage = this.getScorePercentage();
    const isHigh = this.isHighScore();

    if (isHigh) {
      this.saveHighScore();
    }

    // Get fresh scores after saving
    const highScores = this.getHighScores();

    const leaderboardHtml = highScores.map((s, i) => {
      let rankClass = '';
      if (i === 0) rankClass = 'gold';
      if (i === 1) rankClass = 'silver';
      if (i === 2) rankClass = 'bronze';

      return `
        <li class="leaderboard-item ${rankClass}">
          <span class="leaderboard-rank">#${i + 1}</span>
          <span class="leaderboard-name">${s.name} (${s.difficulty})</span>
          <span class="leaderboard-score">${s.percentage}%</span>
        </li>
      `;
    }).join('');

    return `
      <div class="game-card results-card">
        <h2 class="results-title">Quiz Complete!</h2>
        <p class="results-score-display">${this.score}/${this.numberOfQuestions}</p>
        <p class="results-percentage">${percentage}% Accuracy</p>
        
        ${isHigh ? `
        <div class="new-record-badge">
          <i class="fa-solid fa-star"></i> New High Score!
        </div>
        ` : ''}
        
        <div class="leaderboard">
          <h4 class="leaderboard-title">
            <i class="fa-solid fa-trophy"></i> Leaderboard
          </h4>
          <ul class="leaderboard-list">
            ${leaderboardHtml}
          </ul>
        </div>
        
        <div class="action-buttons">
          <button class="btn-restart">
            <i class="fa-solid fa-rotate-right"></i> Play Again
          </button>
        </div>
      </div>
    `;
  }
}
