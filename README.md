# ibnsina attend (Hodor) — حاضر! من السرير أو المكتب

الموظف يدخل بـ username/password (الأدمن بيعملهم)، ويختار شغال من البيت ولا من المكتب، ويشوف التيم كله فين النهاردة.

- React + Vite، مستضاف على Vercel
- Supabase: نفس مشروع Digital Tasks Tracker (نفس الحسابات وجدول `profiles`) وبيانات منفصلة في `hodor_status` و `hodor_editors`
- الأدمن = `profiles.is_admin`. الأدمن يقدر يدي أي حد صلاحية تعديل أماكن التيم.

```bash
npm i && npm run dev
```

## النشر
أي push على `main` بيتنشر تلقائيًا على https://ibnsina-attend.vercel.app
