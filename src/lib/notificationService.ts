import { Notification, MatchResult } from '@/types';
import { saveNotification, generateId } from './storage';

interface EmailPayload {
  to: string;
  subject: string;
  body: string;
}

interface SmsPayload {
  to: string;
  message: string;
}

class NotificationService {
  private sendgridApiKey: string | null = null;
  private twilioAccountSid: string | null = null;
  private twilioAuthToken: string | null = null;
  private twilioPhoneNumber: string | null = null;

  configureSendGrid(apiKey: string): void {
    this.sendgridApiKey = apiKey;
    console.log('[NotificationService] SendGrid configured');
  }

  configureTwilio(accountSid: string, authToken: string, phoneNumber: string): void {
    this.twilioAccountSid = accountSid;
    this.twilioAuthToken = authToken;
    this.twilioPhoneNumber = phoneNumber;
    console.log('[NotificationService] Twilio configured');
  }

  async sendEmail(payload: EmailPayload): Promise<boolean> {
    if (this.sendgridApiKey) {
      try {
        const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.sendgridApiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            personalizations: [{ to: [{ email: payload.to }] }],
            from: { email: 'notifications@theatrematch.com', name: 'TheatreMatch' },
            subject: payload.subject,
            content: [{ type: 'text/html', value: payload.body }],
          }),
        });

        if (response.ok) {
          console.log('[NotificationService] Email sent via SendGrid');
          return true;
        }
        console.warn('[NotificationService] SendGrid send failed:', response.status);
        return false;
      } catch (error) {
        console.error('[NotificationService] SendGrid error:', error);
        return false;
      }
    }

    console.log('[NotificationService] MOCK EMAIL SENT:');
    console.log('  To:', payload.to);
    console.log('  Subject:', payload.subject);
    console.log('  Body:', payload.body.substring(0, 150) + '...');
    return true;
  }

  async sendSms(payload: SmsPayload): Promise<boolean> {
    if (this.twilioAccountSid && this.twilioAuthToken) {
      try {
        const response = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${this.twilioAccountSid}/Messages.json`,
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${btoa(`${this.twilioAccountSid}:${this.twilioAuthToken}`)}`,
              'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
              To: payload.to,
              From: this.twilioPhoneNumber || '',
              Body: payload.message,
            }),
          }
        );

        if (response.ok) {
          console.log('[NotificationService] SMS sent via Twilio');
          return true;
        }
        console.warn('[NotificationService] Twilio send failed:', response.status);
        return false;
      } catch (error) {
        console.error('[NotificationService] Twilio error:', error);
        return false;
      }
    }

    console.log('[NotificationService] MOCK SMS SENT:');
    console.log('  To:', payload.to);
    console.log('  Message:', payload.message);
    return true;
  }

  async notifyHighMatch(
    userId: string,
    userEmail: string,
    userPhone: string | null,
    match: MatchResult
  ): Promise<Notification[]> {
    const notifications: Notification[] = [];
    const baseId = generateId();

    const emailNotif: Notification = {
      id: baseId + '-email',
      userId,
      programId: match.program.id,
      programName: match.program.name,
      theaterName: match.program.theater,
      matchScore: match.score,
      type: 'email',
      status: 'pending',
      createdAt: new Date().toISOString(),
      sentAt: null,
    };

    const emailSent = await this.sendEmail({
      to: userEmail,
      subject: `🎭 High Match Alert: ${match.program.name} (${match.score}%)`,
      body: `
        <div style="font-family: Georgia, serif; max-width: 600px; margin: 0 auto; background: #fdf8f0; border: 2px solid #8b1a1a; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #8b1a1a, #c4a23a); padding: 30px; text-align: center;">
            <h1 style="color: #fdf8f0; margin: 0; font-size: 24px;">🎭 High Match Alert</h1>
            <p style="color: #fdf8f0; margin: 8px 0 0; opacity: 0.9;">TheatreMatch found a great opportunity for you</p>
          </div>
          <div style="padding: 30px;">
            <h2 style="color: #8b1a1a; margin: 0 0 8px;">${match.program.name}</h2>
            <p style="color: #5a4a3a; margin: 0 0 16px; font-size: 16px;">${match.program.theater} — ${match.program.location}</p>
            <div style="background: #f0e8d8; border-radius: 8px; padding: 16px; margin-bottom: 20px;">
              <p style="margin: 0; color: #3d2e1e; font-size: 14px; line-height: 1.6;">${match.program.description.substring(0, 200)}...</p>
            </div>
            <div style="text-align: center; margin-bottom: 20px;">
              <span style="display: inline-block; background: #8b1a1a; color: #fdf8f0; padding: 8px 24px; border-radius: 24px; font-size: 20px; font-weight: bold;">${match.score}% Match</span>
            </div>
            <div style="border-top: 1px solid #d4c4a8; padding-top: 16px;">
              <p style="color: #5a4a3a; font-size: 13px; margin: 0 0 4px;"><strong>Deadline:</strong> ${match.program.deadline}</p>
              <p style="color: #5a4a3a; font-size: 13px; margin: 0 0 4px;"><strong>Duration:</strong> ${match.program.duration}</p>
              ${match.program.stipend ? `<p style="color: #5a4a3a; font-size: 13px; margin: 0 0 4px;"><strong>Stipend:</strong> ${match.program.stipend}</p>` : ''}
              ${match.program.isScholarship ? '<p style="color: #2d7a2d; font-size: 13px; margin: 0;">🎓 Scholarship Available</p>' : ''}
            </div>
          </div>
        </div>
      `,
    });

    emailNotif.status = emailSent ? 'sent' : 'failed';
    emailNotif.sentAt = emailSent ? new Date().toISOString() : null;
    saveNotification(emailNotif);
    notifications.push(emailNotif);

    if (userPhone) {
      const smsNotif: Notification = {
        id: baseId + '-sms',
        userId,
        programId: match.program.id,
        programName: match.program.name,
        theaterName: match.program.theater,
        matchScore: match.score,
        type: 'sms',
        status: 'pending',
        createdAt: new Date().toISOString(),
        sentAt: null,
      };

      const smsSent = await this.sendSms({
        to: userPhone,
        message: `🎭 TheatreMatch: ${match.program.name} at ${match.program.theater} is a ${match.score}% match! Deadline: ${match.program.deadline}. ${match.program.isScholarship ? 'Scholarship available!' : ''}`,
      });

      smsNotif.status = smsSent ? 'sent' : 'failed';
      smsNotif.sentAt = smsSent ? new Date().toISOString() : null;
      saveNotification(smsNotif);
      notifications.push(smsNotif);
    }

    return notifications;
  }
}

export const notificationService = new NotificationService();
