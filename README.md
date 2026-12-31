💰 Monthly Salary & Personal Finance Manager

A full-stack Spring Boot + SQL Server web application for multi-user monthly salary budgeting, daily expense tracking, multi-account fund management, and interactive visual analytics.

✨ Key Features


🔐 Multi-User Authentication & Profile Management

• Registration & Session Login: Secure user accounts with SHA-256 password hashing and session-isolated data.
• Custom Profile Settings (profile.html): Edit display name, username, password, upload/resize a custom profile photo, or permanently delete your account and all associated records.

📊 Monthly & Cumulative Savings Dashboard (index.html)

• 6 Live Summary Cards: Tracks Monthly Salary, Daily Spending Budget, Daily Expenses Entered, Available Balance (clamped at ₹0 to prevent negative balances), Savings This Month, and Overall Savings across all saved months.
• Animated Number Counters & Visual Charts: Native HTML5 Canvas charts with smooth cubic-bezier animations—including Category-Wise Spending (Doughnut), Monthly Salary Allocation (Bar), and All-Time Earnings vs. Expenditure vs. Savings (Doughnut).
• Smart Filtering & CSV Export: Filter expenses by Date, Category, or Payment Mode with a live Filtered Total badge and one-click Excel-safe CSV Export.

⚙️ Dedicated Budget & Expense Modules

• Monthly Budget Editor (budget.html): Configure monthly fixed allocations (Salary, Rent, Home, Savings Target) and view, edit, or delete previously saved months.
• Daily Expense Tracker (expense.html): Add or edit daily expenses and assign each transaction to a specific payment source.

🏦 Multi-Account Balances & Transfers (accounts.html)

• Custom Bank Names: Track balances across Cash and three customizable bank/UPI accounts (defaulting to Bank 1 (BOB), Bank 2 (SBI), and Bank 3 (Airtel UPI)).
• Automatic Deductions & Refunds: Adding, editing, or deleting an expense automatically deducts or refunds the corresponding account balance.
• Account-to-Account Transfers: Transfer funds between Cash and bank accounts while keeping total funds balanced.

🛠️ Tech Stack

• Backend: Java 17+, Spring Boot (Spring Web, Spring Data JPA, Jakarta Validation)
• Database: Microsoft SQL Server
• Frontend: Vanilla HTML5, CSS3 (Custom Keyframe Animations), JavaScript (ES6+, HTML5 Canvas)

📁 Project Structure

![alt text](diagram.svg)

🚀 Getting Started


Prerequisites

• Java Development Kit (JDK) 17 or higher
• Microsoft SQL Server running locally
• Maven (optional—can also be run directly via VS Code Java Extension Pack)

1. Database Configuration

Create a database in SQL Server (e.g., salary_manager) and verify your connection settings in src/main/resources/application.properties:
properties
spring.datasource.url=jdbc:sqlserver://localhost:1433;databaseName=salary_manager;encrypt=true;trustServerCertificate=true
spring.datasource.username=YOUR_SQL_USERNAME
spring.datasource.password=YOUR_SQL_PASSWORD
spring.jpa.hibernate.ddl-auto=update
Use code with caution.
(Hibernate automatically creates and updates all required tables on startup).

2. Run the Application

• Using Maven:bash
mvn spring-boot:run
Use code with caution.
• Using VS Code:
Open SalaryManagerApplication.java and click Run above the main method.

3. Open in Browser

Navigate to http://localhost:8080/, create a new user account on the Register tab, and start tracking your monthly salary and expenses.