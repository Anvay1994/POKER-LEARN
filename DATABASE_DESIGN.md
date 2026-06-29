# The Poker Sensei - Database Schema Design (Cloud SQL / PostgreSQL)

Since you want to use Google Cloud (Cloud SQL / PostgreSQL) and focus on a subscription access model rather than chip purchases, here is the design for the database schema. This schema supports the core gameplay, the subscription model, and the data needed for your admin dashboard.

## 1. Players Table (`players`)
Stores all information about the users of the application.
- **id**: UUID (Primary Key)
- **email**: String (Unique, for login/contact)
- **name**: String
- **subscription_status**: Enum (`'active'`, `'inactive'`, `'trial'`)
- **subscription_ends_at**: Timestamp (When their access expires)
- **created_at**: Timestamp (When they joined)
- **last_login_at**: Timestamp (To track active vs inactive players)
- **total_hands_played**: Integer (Usage metrics)
- **skill_level**: Integer (Player's current progress/level in the app)

## 2. Hands Played Table (`hands_history`)
Tracks every hand played by players for cost-tracking (LLM API calls) and player statistics.
- **id**: UUID (Primary Key)
- **player_id**: UUID (Foreign Key to `players`)
- **started_at**: Timestamp
- **ended_at**: Timestamp
- **llm_calls_made**: Integer (Tracks how many times we called the Gemini API this hand, to track our costs)
- **result**: Enum (`'won'`, `'lost'`, `'split'`, `'folded'`)
- **coach_feedback**: Text (The final feedback given to the user)

## 3. Subscriptions & Revenue Table (`payments`)
Tracks the revenue generated from users purchasing access.
- **id**: UUID (Primary Key)
- **player_id**: UUID (Foreign Key to `players`)
- **amount_paid**: Decimal (e.g., $9.99)
- **currency**: String (e.g., 'USD')
- **payment_status**: Enum (`'completed'`, `'failed'`, `'refunded'`)
- **created_at**: Timestamp

## 4. Admin Analytics View (Virtual / Query based)
For your Admin Panel, we don't need a separate table to track totals. We will query the above tables to calculate:
- **Total Revenue**: Sum of `amount_paid` from `payments` where status is 'completed'.
- **Total Cost**: Sum of `llm_calls_made` from `hands_history` multiplied by the estimated cost per Gemini API call.
- **Active Players**: Count of `players` where `subscription_status` is 'active'.
- **Engagement**: Average `total_hands_played` per player.

## Next Steps
Once you approve this schema:
1. We will provision a **Google Cloud SQL (PostgreSQL)** database.
2. We will set up the tables using this exact schema.
3. We will build the backend APIs to connect the game and the Admin Panel to this database.
