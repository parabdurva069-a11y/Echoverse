# EchoVerse: Installation & Usage

Welcome to EchoVerse! This guide explains how to set up the project locally and how to use the application.

## Installation

Follow these steps to get the project running on your local machine.

1.  **Install Dependencies**
    Open your terminal, navigate to the project directory, and run the following command to install the necessary packages:
    ```bash
    npm install
    ```

2.  **Run the Development Server**
    Once the installation is complete, start the local development server with this command:
    ```bash
    npm run dev
    ```
    This will launch the application, and you can access it in your web browser at the URL provided in the terminal (usually `http://localhost:5173`).

    **Note:** The API key is provided by the development environment. You do not need to create a `.env` file or set up an API key manually.

---

## How to Use

1.  **Allow Microphone Access**:
    *   When you first open the application, your browser will prompt you for microphone access. You must click **"Allow"**.

2.  **Start Recording**:
    *   Click the large microphone icon on the "Recorder" page. The button will turn red, and a timer will start.

3.  **View Live Transcript**:
    *   As you speak, your words will appear in the text area in real-time.

4.  **Stop Recording**:
    *   Click the red square icon to stop.

5.  **Save or Copy**:
    *   After stopping, you can **"Save to History"** to store the transcript in your browser for later, or **"Copy Transcript"** to copy it to your clipboard.

6.  **View History**:
    *   Click the **"History"** link in the header to see all your saved transcripts. You can view, copy, or delete them from this page.
