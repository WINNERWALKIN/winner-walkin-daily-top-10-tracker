
import { getUncachableResendClient } from './resendClient';
import { DatabaseStorage } from './storage';
import { format } from 'date-fns';
import { db } from './db';
import { users } from '@shared/schema';
import { eq } from 'drizzle-orm';

const storage = new DatabaseStorage();

export async function sendDailyReminders() {
  const today = format(new Date(), 'yyyy-MM-dd');
  const subscribers = await storage.getActiveSubscribers();
  
  if (subscribers.length === 0) return;

  const { client, fromEmail } = await getUncachableResendClient();

  for (const sub of subscribers) {
    try {
      const [user] = await db.select().from(users).where(eq(users.id, sub.id));
      if (!user?.email) continue;

      const todos = await storage.getTodos(user.id, today);
      if (todos.length === 0) continue;

      const todoListHtml = todos
        .map(t => `<li>${t.completed ? '<s>' : ''}${t.content}${t.completed ? '</s>' : ''}</li>`)
        .join('');

      await client.emails.send({
        from: fromEmail,
        to: user.email,
        subject: `Winner Walkin: Your Top 10 for Today - ${today}`,
        html: `
          <h1 style="color: #D10000; font-family: sans-serif;">Success Is Found In Your Daily Routines</h1>
          <p>Here are your priorities for today:</p>
          <ul style="list-style-type: none; padding-left: 0;">${todoListHtml}</ul>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p><a href="https://winner-walkin.replit.app" style="background-color: #D10000; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">BACK TO WINNER WALKIN</a></p>
          <p style="font-size: 12px; color: #D10000; font-weight: bold;">"Win The Day"</p>
        `,
      });
    } catch (err) {
      console.error(`Failed to send email to user ${sub.id}:`, err);
    }
  }
}
