# FirstMove — Multi-Agent Decision Intelligence 🎯

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Contributor Covenant](https://img.shields.io/badge/Contributor%20Covenant-2.1-4baaaa.svg)](CODE_OF_CONDUCT.md)
[![Vercel Deployment](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel)](https://firstmove-five.vercel.app)
[![React](https://img.shields.io/badge/React-18.x-61dafb?logo=react)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-5.x-646cff?logo=vite)](https://vitejs.dev)

> **Which part of your startup idea should you test first?**

I built FirstMove to look at an idea from three angles. One agent looks for a market, another checks what could go wrong, and a third questions whether people need the product at all.

🌐 **Live Demo:** [firstmove-five.vercel.app](https://firstmove-five.vercel.app)

---

## 🚀 Key Features

*   **⚡ Debate**: The three agents review the same idea in parallel.
*   **📊 DVF scores**: See how the idea scores on desirability, viability and feasibility.
*   **🤝 Trade-offs**: Read where the agents disagree and decide for yourself.
*   **🗺️ Next steps**: Start with a test for the riskiest assumption.
*   **🔮 Scenarios**: Compare best, average and worst cases under the same assumptions.

---

## 🛠️ How It Works

Here’s how the three responses come together in the workspace.

```mermaid
graph TD
    User["💡 Startup Idea Input"] --> Orchestrator["🤖 Multi-Agent Orchestrator"]
    
    subgraph Agents ["Parallel Socratic Debate"]
        Orchestrator --> Agent1["🔍 Strategist (Opportunity Space)"]
        Orchestrator --> Agent2["⚠️ Risk Analyst (Critical Threats)"]
        Orchestrator --> Agent3["🔥 Devil's Advocate (Core Premises)"]
    end
    
    Agent1 --> Synthesis["📊 Output Synthesis Engine"]
    Agent2 --> Synthesis
    Agent3 --> Synthesis
    
    Synthesis --> Workspace["🖥️ Decision Intelligence Dashboard (DVF, Roadmap, Assumptions, Scenarios)"]
```

### The Debating Agents:
1.  **The Strategist** 🔍: Who would buy this, and how big is that market?
2.  **The Risk Analyst** ⚠️: What could get in the way of building, funding or legally operating it?
3.  **The Devil's Advocate** 🔥: What do people use today, and why would they switch?

---

## 📁 Repository Structure

```text
firstmove/
├── public/                # Static assets (compressed background videos, icons)
├── src/
│   ├── components/        # Reusable UI components (Navbar, Loader, etc.)
│   ├── screens/           # Main screen flows
│   │   ├── LandingPage.jsx        # Premium scrolling marketing landing page
│   │   ├── Screen1_Idea.jsx       # Startup idea intake screen
│   │   ├── Screen2_Questions.jsx  # Context-gathering questionnaire
│   │   └── Screen3_Workspace.jsx  # Interactive synthesized debate dashboard
│   ├── App.jsx            # Application viewport boundaries and screen state
│   ├── index.css          # Tailwind directives, animations & custom styles
│   └── main.jsx           # App entry point
├── LICENSE                # Apache 2.0 License file
├── CODE_OF_CONDUCT.md     # Contributor Code of Conduct rules
├── CONTRIBUTING.md        # Guidelines for joining the project
├── SECURITY.md            # Security vulnerability reporting instructions
├── vite.config.js         # Build configuration
└── package.json           # Project dependencies
```

---

## 💻 Local Setup & Installation

Follow these steps to run the client application locally.

### Prerequisites
- **Node.js** (v18 or higher recommended)
- **npm** or **yarn**

### Installation
1.  Clone the repository:
    ```bash
    git clone https://github.com/akshayjadhav237237-cmd/FirstMove.git
    cd FirstMove
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Launch the development server:
    ```bash
    npm run dev
    ```
4.  Open `http://localhost:5173` in your browser.

---

## 🚀 Deployment

I’ve included the settings for deploying to **Vercel**.

```bash
# Install Vercel CLI globally
npm install -g vercel

# Deploy to production
vercel --prod
```

---

## 🤝 Contributing

We welcome contributions to FirstMove! Please check out our [Contributing Guidelines](CONTRIBUTING.md) to get started.

## 📄 License

FirstMove is distributed under the terms of the **Apache License 2.0**. See the [LICENSE](LICENSE) file for details.
