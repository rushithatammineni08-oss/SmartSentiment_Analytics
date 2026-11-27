# SmartSentiment Analytics
### AI-Powered Customer Review Sentiment Analysis System

## 1. Introduction

SmartSentiment Analytics is a web-based sentiment analysis application developed to analyse customer reviews and identify the emotions expressed in written feedback.

The application uses Natural Language Processing (NLP) techniques to analyse text and classify customer reviews into three sentiment categories:

- **Positive:** Reviews that express satisfaction, happiness or appreciation.
- **Negative:** Reviews that express dissatisfaction, complaints or disappointment.
- **Neutral:** Reviews that contain objective or neither strongly positive nor negative opinions.

The system provides an interactive dashboard, individual text analysis, bulk review analysis, analysis history, model evaluation, voice input and downloadable reports.

The main purpose of this project is to make customer feedback analysis easier, faster and more organised.

## 2. Problem Statement

Businesses and organisations receive large amounts of customer feedback through online reviews, feedback forms and other digital platforms.

Manually reading and analysing every review requires time and effort. It can also become difficult to identify overall customer satisfaction when the number of reviews increases.

Therefore, a system is required that can automatically analyse customer feedback, identify sentiment and present the results in an understandable format.

SmartSentiment Analytics addresses this problem by providing an automated sentiment analysis platform.

## 3. Objectives

The main objectives of this project are:

1. To develop a web-based sentiment analysis application.
2. To analyse customer reviews using Natural Language Processing.
3. To classify text into Positive, Negative and Neutral categories.
4. To provide individual text analysis.
5. To support bulk analysis of multiple reviews through CSV uploads.
6. To store analysis results in a MongoDB database.
7. To display analysis statistics through an interactive dashboard.
8. To maintain analysis history.
9. To evaluate model performance using manually verified records.
10. To generate downloadable CSV and PDF reports.
11. To provide voice input using browser-based speech recognition.

## 4. Technologies Used

### Frontend Technologies

**React.js**

React is used to develop the user interface. It helps create reusable components and interactive application screens.

**Vite**

Vite provides the frontend development environment and helps run the React application.

**JavaScript**

JavaScript handles application functionality, user interactions and communication with the backend.

**CSS**

CSS is used to design the application layout, colours, styling and responsive interface.

**Axios**

Axios is used to send HTTP requests from the frontend to the Flask backend.

### Backend Technologies

**Python**

Python is used to implement the backend functionality and sentiment analysis operations.

**Flask**

Flask is used to develop the backend API and handle requests received from the frontend.

**VADER Sentiment Analysis**

VADER is a lexicon and rule-based sentiment analysis tool designed to analyse sentiment expressed in text.

It calculates positive, negative, neutral and compound sentiment scores.

### Database

**MongoDB**

MongoDB is used to store application data, including sentiment analysis records, history, batch analysis information and evaluation records.

### Other Technologies

- HTML – Structures web content.
- Web Speech API – Supports browser-based speech-to-text input.
- CSV – Supports bulk data upload and report export.
- PDF – Supports downloadable analysis reports.
- Visual Studio Code – Used for project development and testing.

## 5. System Architecture

The application follows a frontend, backend and database architecture.

### Main Components

**1. Frontend Layer**

The frontend is developed using React and Vite. Users interact with the application through its dashboard and analysis modules.

**2. Backend Layer**

The backend is developed using Python and Flask. It receives requests from the frontend, processes the input and performs sentiment analysis.

**3. Sentiment Analysis Layer**

The VADER sentiment analysis engine calculates sentiment scores and determines the sentiment category.

**4. Database Layer**

MongoDB stores the analysis results and other application records.

### System Workflow

1. The user enters text or uploads a CSV file.
2. The React frontend sends the data to the Flask backend.
3. The backend processes the input.
4. The VADER sentiment analysis engine calculates sentiment scores.
5. The system classifies the text as Positive, Negative or Neutral.
6. The results are stored in MongoDB where applicable.
7. The frontend displays the analysis results.
8. Users can view history and download reports.

## 6. Working Methodology

### VADER Sentiment Analysis

VADER stands for Valence Aware Dictionary and sEntiment Reasoner.

It is a rule-based sentiment analysis tool that uses a predefined sentiment lexicon and linguistic rules to identify the sentiment expressed in text.

VADER produces four important scores:

- **Positive Score:** Measures the proportion of positive sentiment.
- **Negative Score:** Measures the proportion of negative sentiment.
- **Neutral Score:** Measures the proportion of neutral sentiment.
- **Compound Score:** Provides an overall normalised sentiment score between -1 and +1.

### Sentiment Classification

The application uses the compound score to determine the final sentiment category.

| Compound Score | Sentiment |
|---|---|
| Greater than or equal to +0.05 | Positive |
| Less than or equal to -0.05 | Negative |
| Between -0.05 and +0.05 | Neutral |

For example:

- "The product is excellent and amazing." – Positive
- "The product is very disappointing." – Negative
- "The product was delivered yesterday." – Neutral

**Important:** VADER is a rule-based sentiment analysis approach. Its compound score is not the same as model confidence or classification accuracy.

## 7. Main Application Modules

### 7.1 Dashboard

The dashboard provides an overview of the sentiment analysis activities.

It displays important statistics and visual summaries of analysed customer feedback.

### 7.2 Single Text Analysis

This module allows users to enter an individual customer review.

The application analyses the entered text and displays its sentiment category and corresponding VADER scores.

### 7.3 Batch Analysis

This module allows users to upload a CSV file containing multiple customer reviews.

The system processes the uploaded reviews and generates sentiment classifications for the records.

This feature is useful when analysing a large collection of customer feedback.

### 7.4 Analysis History

This module stores and displays previously analysed records.

Users can review earlier sentiment analysis results without manually entering the same text again.

### 7.5 Model Evaluation

This module provides an evaluation interface for checking predictions against manually verified sentiment labels.

Users can verify records by selecting their actual sentiment.

The evaluation metrics are calculated using the verified records.

### 7.6 Confusion Matrix

A confusion matrix is used to compare actual sentiment labels with predicted sentiment labels.

It helps identify correct predictions and classification errors across the three sentiment categories.

### 7.7 Performance Metrics

The application displays evaluation metrics such as:

- Accuracy
- Precision
- Recall
- F1-score

These metrics are based on manually verified evaluation records.

The number of verified records should be considered when interpreting the evaluation results.

### 7.8 Voice Input

The voice input feature uses the browser's Web Speech API.

Users can speak into a supported microphone. The browser converts their speech into text, and the generated transcript is submitted for sentiment analysis.

This feature analyses the transcribed words, not the speaker's vocal tone or acoustic emotions.

### 7.9 CSV Export

Users can download batch analysis results in CSV format for further examination and record keeping.

### 7.10 PDF Export

The application supports downloading batch analysis reports in PDF format.

This makes it easier to maintain and share analysis results.

## 8. Database Management

MongoDB is used as the application's database.

The database name is:

`smart_sentiment_analytics`

The database connection uses:

`mongodb://127.0.0.1:27017/`

The application uses MongoDB to maintain relevant information, including:

- Individual sentiment analysis records.
- Analysis history.
- Batch analysis records.
- Model evaluation records.
- Manually verified sentiment information.

Database storage allows the application to retrieve previously stored analysis results.

## 9. Backend API Endpoints

The Flask backend provides REST API endpoints for frontend communication.

| Method | API Endpoint | Purpose |
|---|---|---|
| GET | `/api/dashboard/stats` | Retrieves dashboard statistics |
| GET | `/api/history?limit=50` | Retrieves analysis history |
| POST | `/api/analyze` | Analyses individual text |
| POST | `/api/batch-analyze` | Performs batch analysis |
| GET | `/api/batch-history` | Retrieves batch history |
| GET | `/api/batch-export/<batch_id>` | Downloads batch CSV |
| GET | `/api/batch-pdf/<batch_id>` | Downloads batch PDF |
| GET | `/api/evaluation/records?limit=100` | Retrieves evaluation records |
| PATCH | `/api/evaluation/verify/<record_id>` | Updates a verified sentiment |
| GET | `/api/evaluation/metrics` | Retrieves evaluation metrics |

## 10. Project Structure

The project is organised into frontend and backend sections.

- `frontend/` – Contains the React application.
  - `src/` – Contains frontend source code.
  - `App.jsx` – Main application component.
  - `App.css` – Application styling.
  - `services/api.js` – Handles backend API communication.
- `backend/` – Contains Python Flask backend code.
  - `app.py` – Backend application entry point.
- `.gitignore` – Specifies files and folders Git should ignore.
- `README.md` – Contains project documentation.

## 11. Installation and Execution

### Prerequisites

Install the following software before running the application:

- Python 3.12
- Node.js and npm
- MongoDB
- Visual Studio Code
- Git

### Step 1: Clone the Repository

```bash
git clone [SmartSentiment Analytics – GitHub Repository](https://github.com/rushithatammineni08-oss/SmartSentiment_Analytics).git
```

### Step 2: Open the Project

```bash
cd SmartSentiment_Analytics
```

### Step 3: Start the Backend

Open a terminal and execute:

```powershell
.\backend\.venv\Scripts\Activate.ps1
python -m backend.app
```

The backend runs at:

`http://127.0.0.1:5000`

### Step 4: Start the Frontend

Open another terminal:

```powershell
cd frontend
npm run dev
```

Open the frontend URL shown by Vite in your browser. The usual local address is:

`http://localhost:5174/`

### Step 5: Use the Application

After starting both frontend and backend:

1. Open the application in your browser.
2. Enter a customer review.
3. Click the analysis option.
4. View the predicted sentiment.
5. Explore the dashboard and history.
6. Upload a CSV file for batch analysis.
7. Verify evaluation records.
8. Download reports when required.

**Note:** The commands above use the existing development environment. For a fresh installation, install the dependencies listed in the project's backend and frontend dependency files and configure MongoDB before starting the application.

## 12. Advantages

- Reduces manual effort in analysing customer reviews.
- Provides fast sentiment classification.
- Supports individual and bulk text analysis.
- Stores previous analysis results.
- Provides dashboard-based visualisation.
- Supports manual evaluation of predictions.
- Allows CSV and PDF report downloads.
- Includes voice-based text input.
- Uses a simple web-based interface.

## 13. Limitations

- VADER may not correctly understand complex sentences.
- Sarcasm and irony can affect sentiment classification.
- Domain-specific expressions may produce incorrect results.
- The system analyses text rather than vocal tone.
- Evaluation metrics depend on the availability and quality of manually verified labels.
- The application currently classifies sentiment into only three categories.

## 14. Future Enhancements

The project can be improved with additional features in the future:

1. Integrate machine learning and deep learning sentiment classification models.
2. Support multilingual sentiment analysis.
3. Add real-time customer review monitoring.
4. Integrate social media and e-commerce review platforms.
5. Improve sarcasm and context detection.
6. Add advanced visual analytics.
7. Introduce user authentication and role-based access.
8. Support cloud deployment.
9. Explore aspect-based sentiment analysis.
10. Improve evaluation using larger manually labelled datasets.

## 15. Real-World Applications

SmartSentiment Analytics can be useful in different domains:

- **E-commerce:** Analysing product reviews and customer satisfaction.
- **Hospitality:** Understanding hotel and restaurant feedback.
- **Education:** Analysing student feedback.
- **Healthcare Services:** Understanding patient service reviews.
- **Customer Support:** Identifying negative feedback and complaints.
- **Business Analytics:** Understanding overall customer opinions.

## 16. Conclusion

SmartSentiment Analytics demonstrates how Natural Language Processing can be used to automate customer review analysis.

The application combines React, Flask, MongoDB and VADER to provide an integrated platform for sentiment classification, batch processing, evaluation, history management and report generation.

It helps users organise and understand customer feedback through an interactive web application.

The project also provides a foundation for future improvements using advanced machine learning and deep learning techniques.

## 17. Author

**Project Name:** SmartSentiment Analytics

**Category:** Artificial Intelligence and Natural Language Processing

**Technologies:** React, Python, Flask, MongoDB and VADER

**GitHub Repository:**

[SmartSentiment Analytics – GitHub Repository](https://github.com/rushithatammineni08-oss/SmartSentiment_Analytics)

---
