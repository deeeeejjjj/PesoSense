#  PesoSense — Smart Budgeting System for Boarding Students

> Final Group Project | Web-Based System with API Integration

## Group Members

• Member 1: Daniel Luto
Role: Frontend & Backend Developer

• Member 2: Keanle Federnal
Role: Backend Developer

• Member 3: Jessica Niduaza
Role: Integrator

• Member 4: Andrea Calalang
Role: Documentation

---
## Project Overview

PesoSense is a full-stack, web-based budgeting system built with the everyday realities of Filipino students in mind—especially those living in boarding houses or dorms. It gives users a simple and organized way to track their daily spending, whether it’s for food, transportation, school supplies, or even small “luho” expenses. With 10 carefully chosen categories based on real student lifestyles, it helps users clearly see where their money goes each week or month. The platform also provides easy-to-read summaries and insights, making it less stressful to manage limited allowances. Designed to be both practical and student-friendly, PesoSense encourages better financial habits without feeling overwhelming. It’s like having a personal budget buddy that understands the student life.

---

## 🏠 10 Student Expense Categories

| # | Category | Type |
|---|----------|------|
| 1 | 🏠 Rent / Accommodation | **Need** |
| 2 | ⚡ Utilities (Electric, Water, WiFi) | **Need** |
| 3 | 🍽️ Food / Meals | **Need** |
| 4 | 🚶 Transportation | **Need** |
| 5 | 📚 School Expenses | **Need** |
| 6 | 🧼 Personal & Hygiene | **Need** |
| 7 | 🧺 Laundry | **Need** |
| 8 | 📱 Load / Mobile Data | **Want** |
| 9 | 🛠️ Miscellaneous | **Want** |
| 10 | 🎯 Leisure / Allowance | **Want** |

---

## FEATURES

### CRUD Operations 
- **Transactions** — Record expenses and allowance income with category
- **Budgets** — Set monthly spending limits per category with real-time progress
- **Categories** — 10 pre-seeded student expense categories

### REST API 
| Endpoint | Methods | Description |
|----------|---------|-------------|
| `api/transactions.php` | GET, POST, PUT, DELETE | Expense/income CRUD |
| `api/budgets.php` | GET, POST, PUT, DELETE | Monthly budget CRUD |
| `api/categories.php` | GET | List all 10 categories |

###  JavaScript Fetch 
- All CRUD via `async/await fetch()`
- Dynamic DOM rendering without page reload
- Graceful mock-data fallback when backend unavailable

###  Responsive Bootstrap UI 
- Sidebar navigation with active states
- 10-category visual grid with icons and color coding
- Needs vs Wants breakdown chart
- Budget progress bars with over-budget warnings
- Tip of the Day + Money Tips page

## TECHNOLOGIES USED 

• HTML, Bootstrap
• CSS 
• JavaScript (Fetch)
• PHP (PDO)
• MySQL
• GitHub


"# PesoSense" 
