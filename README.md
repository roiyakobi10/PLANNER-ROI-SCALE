# מיקוד יומי — Multi-tenant

אפליקציית ניהול משימות ומיקוד יומי, סטנד-אלון (בלי AI), עם התחברות Google
לכל משתמש ותיזמון משימות שנכתב חד-כיוונית ל-Google Calendar שלו.

## סטאק
Next.js 14 (App Router) · NextAuth.js (Google OAuth) · Supabase (Postgres) · Tailwind

## הקמה

### 1. Supabase
1. פרויקט חדש ב-[supabase.com](https://supabase.com)
2. הרץ את `supabase/schema.sql` ב-SQL editor
3. שמור מ-Project Settings → API: `Project URL` ו-`service_role key`

### 2. Google Cloud
1. פרויקט חדש ב-[Google Cloud Console](https://console.cloud.google.com)
2. **APIs & Services → Library** → הפעל את **Google Calendar API**
3. **APIs & Services → Credentials** → צור **OAuth client ID** (Web application)
   - Authorized redirect URI (לוקאלי): `http://localhost:3000/api/auth/callback/google`
   - Authorized redirect URI (פרודקשן): `https://<your-vercel-domain>/api/auth/callback/google`
4. אם האפליקציה עדיין ב-Testing mode ב-OAuth consent screen — הוסף את המשתמשים שיתחברו כ-Test users, אחרת רק אתה תוכל להתחבר

### 3. משתני סביבה
העתק `.env.example` ל-`.env.local` ומלא את הערכים.
`NEXTAUTH_SECRET` נוצר עם `openssl rand -base64 32`.

### 4. הרצה מקומית
```bash
npm install
npm run dev
```

### 5. פריסה ל-Vercel
1. `vercel` או חיבור הריפו ב-[vercel.com](https://vercel.com)
2. הוסף את כל משתני הסביבה מ-`.env.example` בהגדרות הפרויקט ב-Vercel
   (עדכן `NEXTAUTH_URL` לדומיין האמיתי)
3. עדכן את ה-redirect URI ב-Google Cloud לדומיין הפרודקשן

## איך זה עובד
- **חד-כיווני**: האפליקציה כותבת/מעדכנת אירועים ביומן; לא קוראת שינויים בחזרה משם.
- **בלי דאטה מדומה**: כל משתמש חדש מתחיל עם רשימה ריקה.
- **בלי realtime**: אחרי כל שינוי (סטטוס, הוספה, תיזמון) האפליקציה עושה `refetch` פשוט.
- כל קריאה ל-Google Calendar API קורית אך ורק ב-server (`app/api/**/route.ts`) — הטוקנים אף פעם לא מגיעים לדפדפן.

## הרשאות: אכיפה אמיתית ב-DB, לא רק בקוד
`tasks` ו-`projects` מוגנים ב-**RLS policies אמיתיות** (`auth.uid() = user_id`), לא רק בסינון `.eq()` בכל route.
מכיוון שהאותנטיקציה היא NextAuth+Google ולא Supabase Auth, אין session חתום של Supabase — אז `lib/supabase.ts`
מייצר per-request JWT קצר-טווח (5 דקות) חתום עם `SUPABASE_JWT_SECRET`, עם `sub: userId`. Postgres קורא את זה
כ-`auth.uid()`, כך שגם אם route עתידי ישכח `.eq("user_id", ...)`, ה-DB עצמו יחסום גישה חוצת-משתמשים.

`users` ו-`invite_tokens` **אין** להם policies בכלל — נגישים רק דרך `supabaseAdmin` (service_role), בכוונה.

## הזמנות (Invite System)
- טבלת `invite_tokens` (token/email/is_used/expires_at) ב-`supabase/schema.sql`
- `/invite?token=XYZ` מאמת ומציג כפתור המשך; `/api/invite/consume` שם קוקי HttpOnly ל-15 דקות
- ב-`signIn` callback: משתמש קיים תמיד נכנס; משתמש חדש חייב טוקן תקף שתואם בדיוק את המייל שלו, שמסומן כ-`is_used` רק אם ההרשמה הצליחה בפועל
- אין כרגע UI ליצירת הזמנות — יש דוגמת `insert` בהערה ב-`schema.sql`

